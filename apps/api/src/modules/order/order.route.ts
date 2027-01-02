import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { HTTP_STATUS } from "../../constants/httpStatus";
import { requireApprovedSeller, verifyAuth } from "../../middlewares/auth.middleware";
import { AppError } from "../../utils/AppError";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { Listing } from "../listing/listing.model";
import { createNotification } from "../notification/notification.service";
import { Review } from "../review/review.model";
import { Order } from "./order.model";

const router = Router();

const createOrderSchema = z.object({
  listingId: z.string().min(1, "Listing ID is required"),
  shippingAddress: z
    .string()
    .trim()
    .min(5, "Shipping address is required")
    .max(500),
});

// Buyer: Place an order. Price and seller always come from the listing
// in the database, never from the client.
router.post(
  "/",
  verifyAuth,
  catchAsync(async (req: Request, res: Response) => {
    const { listingId, shippingAddress } = createOrderSchema.parse(req.body);

    const listing = await Listing.findById(listingId);
    if (!listing || listing.isDeleted) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, "Listing not found");
    }
    if (listing.status === "sold") {
      throw new AppError(HTTP_STATUS.CONFLICT, "This item has already been sold");
    }
    if (listing.status !== "approved" && listing.status !== "active") {
      throw new AppError(
        HTTP_STATUS.BAD_REQUEST,
        "This listing is not available for purchase"
      );
    }
    if (listing.sellerId.toString() === req.user!.id) {
      throw new AppError(
        HTTP_STATUS.BAD_REQUEST,
        "You cannot order your own listing"
      );
    }

    const duplicateActiveOrder = await Order.findOne({
      buyerId: req.user!.id,
      listingId: listing._id,
      status: { $in: ["pending", "confirmed", "shipped"] },
    });
    if (duplicateActiveOrder) {
      throw new AppError(
        HTTP_STATUS.CONFLICT,
        "You already have an active order for this listing"
      );
    }

    const order = await Order.create({
      buyerId: req.user!.id,
      sellerId: listing.sellerId,
      listingId: listing._id,
      amount: listing.price,
      status: "pending",
      paymentStatus: "unpaid",
      shippingAddress,
      statusHistory: [{ status: "pending", changedAt: new Date() }],
    });

    void createNotification({
      userId: listing.sellerId,
      title: "New order received",
      message: `${req.user!.name} placed an order for "${listing.title}" (BDT ${listing.price}).`,
      type: "order",
      link: "/dashboard/seller/sales",
    });

    sendResponse(res, {
      statusCode: HTTP_STATUS.CREATED,
      message: "Order placed successfully",
      data: order,
    });
  })
);

// Buyer owner (or admin): Cancel a pending, unpaid order
router.patch(
  "/:id/cancel",
  verifyAuth,
  catchAsync(async (req: Request, res: Response) => {
    const order = await Order.findById(req.params.id);
    if (!order) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, "Order not found");
    }
    if (order.buyerId.toString() !== req.user!.id && req.user!.role !== "admin") {
      throw new AppError(
        HTTP_STATUS.FORBIDDEN,
        "You can only cancel your own orders"
      );
    }
    if (order.status !== "pending") {
      throw new AppError(
        HTTP_STATUS.BAD_REQUEST,
        `Only pending orders can be cancelled (this order is ${order.status})`
      );
    }
    if (order.paymentStatus === "paid") {
      throw new AppError(
        HTTP_STATUS.BAD_REQUEST,
        "A paid order cannot be cancelled directly. Please contact support for a refund."
      );
    }

    order.status = "cancelled";
    order.statusHistory.push({ status: "cancelled", changedAt: new Date() });
    await order.save();

    // Free the listing if it was somehow marked sold for this order and
    // no other paid/confirmed order holds it.
    const otherActiveOrder = await Order.findOne({
      listingId: order.listingId,
      _id: { $ne: order._id },
      status: { $in: ["confirmed", "shipped", "delivered"] },
      paymentStatus: "paid",
    });
    if (!otherActiveOrder) {
      await Listing.updateOne(
        { _id: order.listingId, status: "sold" },
        { status: "approved" }
      );
    }

    void createNotification({
      userId: order.sellerId,
      title: "Order cancelled",
      message: `The buyer cancelled order ${order._id.toString()} (BDT ${order.amount}).`,
      type: "order",
      link: "/dashboard/seller/sales",
    });

    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "Order cancelled successfully",
      data: order,
    });
  })
);

// Buyer (and Seller as Buyer): Get orders placed by current user
router.get(
  "/my-orders",
  verifyAuth,
  catchAsync(async (req: Request, res: Response) => {
    const orders = await Order.find({ buyerId: req.user!.id })
      .populate("listingId", "title images price condition location")
      .populate("sellerId", "name email businessName phone")
      .sort({ createdAt: -1 })
      .lean();

    const orderIds = orders.map((o) => o._id);
    const reviews = await Review.find({ orderId: { $in: orderIds } })
      .select("orderId")
      .lean();
    const reviewedOrderIds = new Set(reviews.map((r) => r.orderId.toString()));

    const enriched = orders.map((o) => ({
      ...o,
      hasReview: reviewedOrderIds.has(o._id.toString()),
    }));

    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "Orders fetched successfully",
      data: enriched,
    });
  })
);

// Approved Seller: Get sales orders received for seller's listings
router.get(
  "/seller-sales",
  verifyAuth,
  requireApprovedSeller,
  catchAsync(async (req: Request, res: Response) => {
    const orders = await Order.find({ sellerId: req.user!.id })
      .populate("listingId", "title images price condition location")
      .populate("buyerId", "name email phone address")
      .sort({ createdAt: -1 })
      .lean();

    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "Seller sales fetched successfully",
      data: orders,
    });
  })
);

// Order Details (Buyer owner, Seller owner, or Admin)
router.get(
  "/:id",
  verifyAuth,
  catchAsync(async (req: Request, res: Response) => {
    const order = await Order.findById(req.params.id)
      .populate("listingId", "title description images price condition location")
      .populate("sellerId", "name email businessName phone")
      .populate("buyerId", "name email phone address")
      .lean();

    if (!order) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, "Order not found");
    }

    const buyerId = (order.buyerId as unknown as { _id: { toString(): string } })._id.toString();
    const sellerId = (order.sellerId as unknown as { _id: { toString(): string } })._id.toString();

    if (buyerId !== req.user!.id && sellerId !== req.user!.id && req.user!.role !== "admin") {
      throw new AppError(HTTP_STATUS.FORBIDDEN, "You cannot access this order");
    }

    const review = await Review.findOne({ orderId: order._id }).lean();

    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "Order details fetched successfully",
      data: {
        ...order,
        hasReview: Boolean(review),
        review: review ?? null,
      },
    });
  })
);

// Approved Seller: Mark confirmed order as shipped
router.patch(
  "/:id/ship",
  verifyAuth,
  requireApprovedSeller,
  catchAsync(async (req: Request, res: Response) => {
    const order = await Order.findById(req.params.id);
    if (!order) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, "Order not found");
    }
    if (order.sellerId.toString() !== req.user!.id) {
      throw new AppError(HTTP_STATUS.FORBIDDEN, "You can only ship your own sales orders");
    }
    if (order.status !== "confirmed") {
      throw new AppError(
        HTTP_STATUS.BAD_REQUEST,
        "Only confirmed orders can be marked as shipped"
      );
    }

    order.status = "shipped";
    order.statusHistory.push({ status: "shipped", changedAt: new Date() });
    await order.save();

    void createNotification({
      userId: order.buyerId,
      title: "Your order has shipped",
      message: `Order ${order._id.toString()} (BDT ${order.amount}) is on its way to you.`,
      type: "shipping",
      link: `/dashboard/user/orders/${order._id.toString()}`,
    });

    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "Order marked as shipped",
      data: order,
    });
  })
);

// Buyer or Seller: Mark shipped order as delivered
router.patch(
  "/:id/deliver",
  verifyAuth,
  catchAsync(async (req: Request, res: Response) => {
    const order = await Order.findById(req.params.id);
    if (!order) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, "Order not found");
    }

    const isBuyer = order.buyerId.toString() === req.user!.id;
    const isSeller =
      order.sellerId.toString() === req.user!.id &&
      req.user!.role === "seller" &&
      req.user!.sellerStatus === "approved";

    if (!isBuyer && !isSeller) {
      throw new AppError(HTTP_STATUS.FORBIDDEN, "You are not authorized to update this order");
    }

    if (order.status !== "shipped") {
      throw new AppError(
        HTTP_STATUS.BAD_REQUEST,
        "Only shipped orders can be marked as delivered"
      );
    }

    order.status = "delivered";
    order.statusHistory.push({ status: "delivered", changedAt: new Date() });
    await order.save();

    void createNotification({
      userId: order.sellerId,
      title: "Order delivered",
      message: `Order ${order._id.toString()} (BDT ${order.amount}) was marked as delivered.`,
      type: "delivery",
      link: "/dashboard/seller/sales",
    });

    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "Order marked as delivered",
      data: order,
    });
  })
);

export const OrderRoutes = router;
