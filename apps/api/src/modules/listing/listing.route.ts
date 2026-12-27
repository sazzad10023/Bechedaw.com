import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { HTTP_STATUS } from "../../constants/httpStatus";
import {
  requireApprovedSeller,
  requireRole,
  verifyAuth,
} from "../../middlewares/auth.middleware";
import { AppError } from "../../utils/AppError";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { Order } from "../order/order.model";
import { Listing } from "./listing.model";

const createListingSchema = z.object({
  title: z.string().trim().min(3).max(150),
  description: z.string().trim().min(10).max(5000),
  images: z.array(z.string().url()).min(1, "At least one image URL is required"),
  price: z.number().positive("Price must be greater than 0"),
  categoryId: z.string().min(1),
  condition: z.enum(["new", "like-new", "used", "refurbished"]),
  location: z.string().trim().min(2),
});

const router = Router();

// Public: Browse approved/active listings (supports ?featured=true&limit=6 for Home Page)
router.get(
  "/",
  catchAsync(async (req: Request, res: Response) => {
    const { featured, limit = "12", page = "1" } = req.query;
    const filter: Record<string, unknown> = {
      status: { $in: ["approved", "active"] },
      isDeleted: { $ne: true },
    };

    if (featured === "true") {
      filter.isFeatured = true;
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));

    const items = await Listing.find(filter)
      .populate("categoryId", "name")
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean();

    const formatted = items.map((item) => {
      const cat = item.categoryId as unknown as { _id?: string; name?: string } | null;
      return {
        ...item,
        category: cat?.name ?? "General",
      };
    });

    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "Listings fetched successfully",
      data: formatted,
    });
  })
);

// Approved Seller: Get own listings
router.get(
  "/my/listings",
  verifyAuth,
  requireApprovedSeller,
  catchAsync(async (req: Request, res: Response) => {
    const listings = await Listing.find({
      sellerId: req.user!.id,
      isDeleted: { $ne: true },
    })
      .populate("categoryId", "name")
      .sort({ createdAt: -1 });
    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "Seller listings fetched successfully",
      data: listings,
    });
  })
);

// Approved Seller: Get single own listing (for editing)
router.get(
  "/my/listings/:id",
  verifyAuth,
  requireApprovedSeller,
  catchAsync(async (req: Request, res: Response) => {
    const listing = await Listing.findOne({
      _id: req.params.id,
      isDeleted: { $ne: true },
    });
    if (!listing) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, "Listing not found");
    }
    if (listing.sellerId.toString() !== req.user!.id) {
      throw new AppError(HTTP_STATUS.FORBIDDEN, "You can only access your own listings");
    }

    const confirmedOrderCount = await Order.countDocuments({
      listingId: listing._id,
      status: { $in: ["confirmed", "shipped", "delivered"] },
    });

    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "Listing fetched successfully",
      data: {
        listing,
        hasConfirmedOrders: confirmedOrderCount > 0,
      },
    });
  })
);

// Approved Seller: Create listing (pending sellers blocked by requireApprovedSeller)
router.post(
  "/",
  verifyAuth,
  requireApprovedSeller,
  catchAsync(async (req: Request, res: Response) => {
    const parsed = createListingSchema.parse(req.body);
    const listing = await Listing.create({
      ...parsed,
      sellerId: req.user!.id,
      status: "pending",
      isFeatured: false,
      views: 0,
    });

    sendResponse(res, {
      statusCode: HTTP_STATUS.CREATED,
      message: "Listing submitted for admin approval",
      data: listing,
    });
  })
);

// Public: Single approved listing
router.get(
  "/:id",
  catchAsync(async (req: Request, res: Response) => {
    const listing = await Listing.findByIdAndUpdate(
      req.params.id,
      { $inc: { views: 1 } },
      { new: true }
    )
      .populate("categoryId", "name")
      .populate("sellerId", "name profileImage businessName");

    if (!listing || !["approved", "active", "sold"].includes(listing.status)) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, "Listing not found");
    }

    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "Listing fetched successfully",
      data: listing,
    });
  })
);

// Approved Seller: Update own listing (ownership check + confirmed order guard)
router.patch(
  "/:id",
  verifyAuth,
  requireApprovedSeller,
  catchAsync(async (req: Request, res: Response) => {
    const existing = await Listing.findOne({
      _id: req.params.id,
      isDeleted: { $ne: true },
    });
    if (!existing) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, "Listing not found");
    }
    if (existing.sellerId.toString() !== req.user!.id) {
      throw new AppError(HTTP_STATUS.FORBIDDEN, "You can only update your own listings");
    }

    const confirmedOrderCount = await Order.countDocuments({
      listingId: existing._id,
      status: { $in: ["confirmed", "shipped", "delivered"] },
    });
    if (confirmedOrderCount > 0) {
      throw new AppError(
        HTTP_STATUS.CONFLICT,
        "Cannot modify a listing with existing confirmed orders"
      );
    }

    const parsed = createListingSchema.partial().parse(req.body);
    const updated = await Listing.findByIdAndUpdate(req.params.id, parsed, { new: true });

    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "Listing updated successfully",
      data: updated,
    });
  })
);

// Approved Seller: Delete own listing (soft-delete if orders exist so history stays intact)
router.delete(
  "/:id",
  verifyAuth,
  requireApprovedSeller,
  catchAsync(async (req: Request, res: Response) => {
    const existing = await Listing.findOne({
      _id: req.params.id,
      isDeleted: { $ne: true },
    });
    if (!existing) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, "Listing not found");
    }
    if (existing.sellerId.toString() !== req.user!.id) {
      throw new AppError(HTTP_STATUS.FORBIDDEN, "You can only delete your own listings");
    }

    const existingOrders = await Order.countDocuments({ listingId: existing._id });
    if (existingOrders > 0) {
      existing.isDeleted = true;
      await existing.save();
    } else {
      await Listing.findByIdAndDelete(existing._id);
    }

    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "Listing deleted successfully",
    });
  })
);

// Admin: Approve/Reject/Feature listing
router.patch(
  "/:id/status",
  verifyAuth,
  requireRole("admin"),
  catchAsync(async (req: Request, res: Response) => {
    const schema = z.object({
      status: z.enum(["pending", "approved", "rejected", "sold", "active"]).optional(),
      isFeatured: z.boolean().optional(),
    });
    const parsed = schema.parse(req.body);
    const updated = await Listing.findByIdAndUpdate(req.params.id, parsed, { new: true });
    if (!updated) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, "Listing not found");
    }
    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "Listing moderation updated",
      data: updated,
    });
  })
);

export const ListingRoutes = router;
