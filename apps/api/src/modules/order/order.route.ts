import { Router, type Request, type Response } from "express";
import { HTTP_STATUS } from "../../constants/httpStatus";
import { requireApprovedSeller, verifyAuth } from "../../middlewares/auth.middleware";
import { AppError } from "../../utils/AppError";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { Review } from "../review/review.model";
import { Order } from "./order.model";

const router = Router();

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

    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "Order marked as delivered",
      data: order,
    });
  })
);

export const OrderRoutes = router;
