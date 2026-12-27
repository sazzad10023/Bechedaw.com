import { HTTP_STATUS } from "../../constants/httpStatus";
import { AppError } from "../../utils/AppError";
import { Listing } from "../listing/listing.model";
import { createNotifications } from "../notification/notification.service";
import { Order } from "../order/order.model";
import { Payment } from "./payment.model";

export interface FinalizePaymentInput {
  orderId: string;
  /** Unique id from Stripe: payment_intent id when available, else session id. */
  transactionId: string;
  stripeSessionId?: string;
  currency?: string;
  gatewayResponse?: Record<string, unknown>;
}

const isDuplicateKeyError = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  (error as { code?: number }).code === 11000;

/**
 * Idempotently finalize a successful Stripe payment:
 * - creates the payments record (unique transactionId, no duplicates)
 * - order: paymentStatus=paid, status pending/cancelled -> confirmed
 * - listing: status=sold
 * - notifies buyer and seller (only on first finalization)
 *
 * Safe to call from both the webhook and the verify endpoint, in any
 * order, any number of times.
 */
export const finalizeStripePayment = async (input: FinalizePaymentInput) => {
  const order = await Order.findById(input.orderId);
  if (!order) {
    throw new AppError(HTTP_STATUS.NOT_FOUND, "Order not found for payment");
  }

  let payment = await Payment.findOne({
    $or: [
      { transactionId: input.transactionId },
      ...(input.stripeSessionId
        ? [{ stripeSessionId: input.stripeSessionId }]
        : []),
      { orderId: order._id, status: "paid" },
    ],
  });

  let newlyCreated = false;

  if (!payment) {
    try {
      payment = await Payment.create({
        orderId: order._id,
        buyerId: order.buyerId,
        sellerId: order.sellerId,
        transactionId: input.transactionId,
        stripeSessionId: input.stripeSessionId,
        amount: order.amount,
        currency: input.currency ?? "bdt",
        method: "stripe",
        status: "paid",
        gatewayResponse: input.gatewayResponse ?? {},
      });
      newlyCreated = true;
    } catch (error) {
      if (!isDuplicateKeyError(error)) {
        throw error;
      }
      // A concurrent webhook/verify call created it first.
      payment = await Payment.findOne({
        $or: [
          { transactionId: input.transactionId },
          { orderId: order._id, status: "paid" },
        ],
      });
      if (!payment) {
        throw error;
      }
    }
  }

  const wasAlreadyPaid = order.paymentStatus === "paid";

  if (!wasAlreadyPaid) {
    order.paymentStatus = "paid";
    if (order.status === "pending" || order.status === "cancelled") {
      order.status = "confirmed";
      order.statusHistory.push({ status: "confirmed", changedAt: new Date() });
    }
    await order.save();
  }

  await Listing.findByIdAndUpdate(order.listingId, { status: "sold" });

  if (newlyCreated && !wasAlreadyPaid) {
    const listing = await Listing.findById(order.listingId)
      .select("title")
      .lean();
    const title = listing?.title ?? "your item";
    await createNotifications([
      {
        userId: order.buyerId,
        title: "Payment successful",
        message: `Your payment of ৳${order.amount} for "${title}" was successful. The seller will ship your order soon.`,
        type: "payment",
        link: `/dashboard/user/orders/${order._id.toString()}`,
      },
      {
        userId: order.sellerId,
        title: "You received a payment",
        message: `Payment of ৳${order.amount} received for "${title}". Please ship the order.`,
        type: "payment",
        link: "/dashboard/seller/sales",
      },
    ]);
  }

  return { order, payment, alreadyFinalized: wasAlreadyPaid && !newlyCreated };
};
