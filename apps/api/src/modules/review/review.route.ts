import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { HTTP_STATUS } from "../../constants/httpStatus";
import { verifyAuth } from "../../middlewares/auth.middleware";
import { AppError } from "../../utils/AppError";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { Order } from "../order/order.model";
import { Review } from "./review.model";

const createReviewSchema = z.object({
  orderId: z.string().min(1, "Order ID is required"),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(5, "Comment must be at least 5 characters").max(1000),
});

const router = Router();

// Public: Featured high-rating reviews for Home Page
router.get(
  "/featured",
  catchAsync(async (_req: Request, res: Response) => {
    const reviews = await Review.find({ rating: { $gte: 4 } })
      .populate("reviewerId", "name profileImage")
      .populate("listingId", "title")
      .sort({ createdAt: -1 })
      .limit(6)
      .lean();

    const formatted = reviews.map((r) => {
      const reviewer = r.reviewerId as unknown as { name?: string; profileImage?: string } | null;
      const listing = r.listingId as unknown as { title?: string } | null;
      return {
        _id: r._id,
        reviewerName: reviewer?.name ?? "Verified Buyer",
        reviewerImage: reviewer?.profileImage ?? null,
        rating: r.rating,
        comment: r.comment,
        listingTitle: listing?.title,
      };
    });

    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "Featured reviews fetched successfully",
      data: formatted,
    });
  })
);

// Authenticated user: Get own submitted reviews
router.get(
  "/my-reviews",
  verifyAuth,
  catchAsync(async (req: Request, res: Response) => {
    const reviews = await Review.find({ reviewerId: req.user!.id })
      .populate("listingId", "title images price")
      .populate("sellerId", "name businessName")
      .sort({ createdAt: -1 })
      .lean();

    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "Reviews fetched successfully",
      data: reviews,
    });
  })
);

// Authenticated buyer: Leave a review for a delivered order (1 per order)
router.post(
  "/",
  verifyAuth,
  catchAsync(async (req: Request, res: Response) => {
    const parsed = createReviewSchema.parse(req.body);
    const order = await Order.findById(parsed.orderId);

    if (!order) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, "Order not found");
    }

    if (order.buyerId.toString() !== req.user!.id) {
      throw new AppError(HTTP_STATUS.FORBIDDEN, "You can only review your own orders");
    }

    if (order.status !== "delivered") {
      throw new AppError(
        HTTP_STATUS.BAD_REQUEST,
        "You can only leave a review after the order is delivered"
      );
    }

    const existing = await Review.findOne({ orderId: order._id });
    if (existing) {
      throw new AppError(HTTP_STATUS.CONFLICT, "You have already reviewed this order");
    }

    const review = await Review.create({
      orderId: order._id,
      reviewerId: req.user!.id,
      sellerId: order.sellerId,
      listingId: order.listingId,
      rating: parsed.rating,
      comment: parsed.comment,
    });

    sendResponse(res, {
      statusCode: HTTP_STATUS.CREATED,
      message: "Review submitted successfully",
      data: review,
    });
  })
);

export const ReviewRoutes = router;
