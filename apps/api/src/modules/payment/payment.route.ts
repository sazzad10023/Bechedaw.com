import express, { Router, type Request, type Response } from "express";
import type Stripe from "stripe";
import { z } from "zod";
import env from "../../config/env";
import { HTTP_STATUS } from "../../constants/httpStatus";
import {
  requireApprovedSeller,
  verifyAuth,
} from "../../middlewares/auth.middleware";
import { AppError } from "../../utils/AppError";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { Listing } from "../listing/listing.model";
import { Order } from "../order/order.model";
import { Payment } from "./payment.model";
import { finalizeStripePayment } from "./payment.service";
import { getStripe, requireStripe } from "./stripe";

const checkoutSchema = z.object({
  orderId: z.string().min(1, "Order ID is required"),
});

const router = Router();

const paymentIntentId = (
  session: Stripe.Checkout.Session
): string | undefined => {
  if (!session.payment_intent) return undefined;
  return typeof session.payment_intent === "string"
    ? session.payment_intent
    : session.payment_intent.id;
};

const minimalGatewayResponse = (session: Stripe.Checkout.Session) => ({
  sessionId: session.id,
  paymentIntentId: paymentIntentId(session) ?? null,
  paymentStatus: session.payment_status,
  status: session.status,
  amountTotal: session.amount_total,
  currency: session.currency,
  customerEmail: session.customer_details?.email ?? session.customer_email,
});

// Buyer owner: create a Stripe Checkout Session for an unpaid order.
// Amount always comes from the order in the database, never the client.
router.post(
  "/checkout",
  verifyAuth,
  catchAsync(async (req: Request, res: Response) => {
    const { orderId } = checkoutSchema.parse(req.body);

    const order = await Order.findById(orderId);
    if (!order) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, "Order not found");
    }
    if (order.buyerId.toString() !== req.user!.id) {
      throw new AppError(
        HTTP_STATUS.FORBIDDEN,
        "You can only pay for your own orders"
      );
    }
    if (order.status === "cancelled" || order.status === "refunded") {
      throw new AppError(
        HTTP_STATUS.BAD_REQUEST,
        `A ${order.status} order cannot be paid`
      );
    }
    if (order.status === "shipped" || order.status === "delivered") {
      throw new AppError(
        HTTP_STATUS.BAD_REQUEST,
        "This order has already been shipped and cannot be paid again"
      );
    }
    if (order.paymentStatus === "paid") {
      throw new AppError(HTTP_STATUS.CONFLICT, "This order is already paid");
    }
    if (order.paymentStatus === "refunded") {
      throw new AppError(HTTP_STATUS.BAD_REQUEST, "This order was refunded");
    }

    const successfulPayment = await Payment.findOne({
      orderId: order._id,
      status: "paid",
    });
    if (successfulPayment) {
      throw new AppError(
        HTTP_STATUS.CONFLICT,
        "A successful payment already exists for this order"
      );
    }

    const listing = await Listing.findById(order.listingId)
      .select("title images status")
      .lean();
    if (!listing) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, "Listing not found");
    }
    if (listing.status === "sold") {
      throw new AppError(
        HTTP_STATUS.CONFLICT,
        "This item has already been sold"
      );
    }

    const stripe = requireStripe();

    let session: Stripe.Checkout.Session;
    try {
      session = await stripe.checkout.sessions.create({
        mode: "payment",
        branding_settings: { display_name: "Bechedaw.com" },
        client_reference_id: order._id.toString(),
        customer_email: req.user!.email,
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: env.STRIPE_CURRENCY,
              unit_amount: Math.round(order.amount * 100),
              product_data: {
                name: listing.title,
                ...(listing.images?.[0] ? { images: [listing.images[0]] } : {}),
              },
            },
          },
        ],
        metadata: {
          orderId: order._id.toString(),
          buyerId: order.buyerId.toString(),
          sellerId: order.sellerId.toString(),
          listingId: order.listingId.toString(),
        },
        success_url: `${env.WEB_URL}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${env.WEB_URL}/payment/fail?orderId=${order._id.toString()}`,
      });
    } catch (error) {
      throw new AppError(
        HTTP_STATUS.BAD_GATEWAY,
        error instanceof Error
          ? `Stripe checkout failed: ${error.message}`
          : "Stripe checkout failed"
      );
    }

    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "Checkout session created",
      data: {
        url: session.url,
        checkoutUrl: session.url,
        sessionId: session.id,
        orderId: order._id,
        amount: order.amount,
        currency: env.STRIPE_CURRENCY,
      },
    });
  })
);

// Stripe webhook: raw body + signature verification. The raw body parser
// for this path is mounted in app.ts BEFORE express.json(); the parser
// here is a fallback for other mount setups (body-parser skips re-parsing).
router.post(
  "/webhook",
  express.raw({ type: "application/json" }),
  catchAsync(async (req: Request, res: Response) => {
    const stripe = getStripe();
    if (!stripe || !env.STRIPE_WEBHOOK_SECRET) {
      res.status(HTTP_STATUS.SERVICE_UNAVAILABLE).json({
        success: false,
        message:
          "Stripe webhook is not configured. Please set STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET.",
      });
      return;
    }

    const signature = req.headers["stripe-signature"];
    if (!signature || typeof signature !== "string") {
      throw new AppError(
        HTTP_STATUS.BAD_REQUEST,
        "Missing Stripe signature header"
      );
    }

    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(
        req.body as Buffer,
        signature,
        env.STRIPE_WEBHOOK_SECRET
      );
    } catch (error) {
      throw new AppError(
        HTTP_STATUS.BAD_REQUEST,
        error instanceof Error
          ? `Webhook signature verification failed: ${error.message}`
          : "Webhook signature verification failed"
      );
    }

    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      const orderId = session.metadata?.orderId ?? session.client_reference_id;
      if (orderId && session.payment_status === "paid") {
        // Throws on DB failure -> 500 so Stripe retries the webhook.
        await finalizeStripePayment({
          orderId,
          transactionId: paymentIntentId(session) ?? session.id,
          stripeSessionId: session.id,
          currency: session.currency ?? env.STRIPE_CURRENCY,
          gatewayResponse: minimalGatewayResponse(session),
        });
      }
    }

    res.status(HTTP_STATUS.OK).json({ received: true });
  })
);

// Buyer owner: verify a Checkout Session after returning from Stripe and
// idempotently finalize the payment (the webhook may have beaten us to it).
router.get(
  "/verify/:sessionId",
  verifyAuth,
  catchAsync(async (req: Request, res: Response) => {
    const stripe = requireStripe();
    const sessionId = req.params.sessionId as string;

    let session: Stripe.Checkout.Session;
    try {
      session = await stripe.checkout.sessions.retrieve(sessionId);
    } catch (error) {
      throw new AppError(
        HTTP_STATUS.BAD_GATEWAY,
        error instanceof Error
          ? `Could not retrieve Stripe session: ${error.message}`
          : "Could not retrieve Stripe session"
      );
    }

    const orderId = session.metadata?.orderId ?? session.client_reference_id;
    const buyerId = session.metadata?.buyerId;
    if (!orderId || !buyerId) {
      throw new AppError(
        HTTP_STATUS.BAD_REQUEST,
        "This checkout session is not linked to an order"
      );
    }
    if (buyerId !== req.user!.id) {
      throw new AppError(
        HTTP_STATUS.FORBIDDEN,
        "This payment session belongs to another user"
      );
    }

    if (session.payment_status !== "paid") {
      sendResponse(res, {
        statusCode: HTTP_STATUS.OK,
        message: "Payment is not completed yet",
        data: {
          paid: false,
          sessionId: session.id,
          status: session.status,
          paymentStatus: session.payment_status,
          orderId,
        },
      });
      return;
    }

    const order = await Order.findById(orderId).select("amount").lean();
    if (!order) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, "Order not found");
    }
    if (
      session.amount_total !== null &&
      session.amount_total !== Math.round(order.amount * 100)
    ) {
      throw new AppError(
        HTTP_STATUS.BAD_REQUEST,
        "Paid amount does not match the order amount"
      );
    }

    const result = await finalizeStripePayment({
      orderId,
      transactionId: paymentIntentId(session) ?? session.id,
      stripeSessionId: session.id,
      currency: session.currency ?? env.STRIPE_CURRENCY,
      gatewayResponse: minimalGatewayResponse(session),
    });

    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "Payment verified successfully",
      data: {
        paid: true,
        sessionId: session.id,
        order: result.order,
        payment: result.payment,
        alreadyFinalized: result.alreadyFinalized,
      },
    });
  })
);

const populatePaymentOrder = {
  path: "orderId",
  select: "amount status paymentStatus listingId buyerId sellerId createdAt",
  populate: [
    { path: "listingId", select: "title images price condition location" },
    { path: "buyerId", select: "name email" },
    { path: "sellerId", select: "name email businessName" },
  ],
};

// Buyer: own payment history (joined with order/listing basics)
router.get(
  "/my",
  verifyAuth,
  catchAsync(async (req: Request, res: Response) => {
    const ownOrderIds = await Order.find({ buyerId: req.user!.id })
      .select("_id")
      .lean();

    const payments = await Payment.find({
      $or: [
        { buyerId: req.user!.id },
        { orderId: { $in: ownOrderIds.map((o) => o._id) } },
      ],
    })
      .populate(populatePaymentOrder)
      .sort({ createdAt: -1 })
      .lean();

    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "Payments fetched successfully",
      data: payments,
    });
  })
);

// Approved seller: payments received for own sales
router.get(
  "/seller-sales",
  verifyAuth,
  requireApprovedSeller,
  catchAsync(async (req: Request, res: Response) => {
    const ownOrderIds = await Order.find({ sellerId: req.user!.id })
      .select("_id")
      .lean();

    const payments = await Payment.find({
      $or: [
        { sellerId: req.user!.id },
        { orderId: { $in: ownOrderIds.map((o) => o._id) } },
      ],
    })
      .populate(populatePaymentOrder)
      .sort({ createdAt: -1 })
      .lean();

    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "Seller payments fetched successfully",
      data: payments,
    });
  })
);

export const PaymentRoutes = router;
