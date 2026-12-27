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
import { Category } from "../category/category.model";
import { createNotification } from "../notification/notification.service";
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

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const queryString = (value: unknown): string =>
  typeof value === "string" ? value.trim() : "";

// Public: Browse approved/active listings.
// Supports search, category/categoryId, minPrice, maxPrice, condition,
// location, featured, sort (newest|oldest|price_asc|price_desc|views|
// featured), page and limit. Returns pagination meta.
router.get(
  "/",
  catchAsync(async (req: Request, res: Response) => {
    const search = queryString(req.query.search) || queryString(req.query.q);
    const categoryParam =
      queryString(req.query.category) || queryString(req.query.categoryId);
    const condition = queryString(req.query.condition);
    const location = queryString(req.query.location);
    const sellerId = queryString(req.query.sellerId);
    const sortParam = queryString(req.query.sort) || "newest";
    const featured = queryString(req.query.featured);

    const filter: Record<string, unknown> = {
      status: { $in: ["approved", "active"] },
      isDeleted: { $ne: true },
    };

    if (featured === "true") {
      filter.isFeatured = true;
    }

    if (search) {
      const pattern = { $regex: escapeRegex(search), $options: "i" };
      filter.$or = [{ title: pattern }, { description: pattern }, { location: pattern }];
    }

    if (categoryParam) {
      if (/^[a-f\d]{24}$/i.test(categoryParam)) {
        filter.categoryId = categoryParam;
      } else {
        const category = await Category.findOne({
          name: { $regex: `^${escapeRegex(categoryParam)}$`, $options: "i" },
        })
          .select("_id")
          .lean();
        // Unknown category name -> no results rather than ignoring the filter.
        filter.categoryId = category?._id ?? null;
      }
    }

    const minPrice = Number(req.query.minPrice);
    const maxPrice = Number(req.query.maxPrice);
    if (
      (req.query.minPrice !== undefined && Number.isFinite(minPrice)) ||
      (req.query.maxPrice !== undefined && Number.isFinite(maxPrice))
    ) {
      filter.price = {
        ...(req.query.minPrice !== undefined && Number.isFinite(minPrice)
          ? { $gte: minPrice }
          : {}),
        ...(req.query.maxPrice !== undefined && Number.isFinite(maxPrice)
          ? { $lte: maxPrice }
          : {}),
      };
    }

    if (["new", "like-new", "used", "refurbished"].includes(condition)) {
      filter.condition = condition;
    }

    if (location) {
      filter.location = { $regex: escapeRegex(location), $options: "i" };
    }

    if (sellerId) {
      filter.sellerId = sellerId;
    }

    const sortMap: Record<string, Record<string, 1 | -1>> = {
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
      price_asc: { price: 1 },
      price_low: { price: 1 },
      "price-low": { price: 1 },
      price_desc: { price: -1 },
      price_high: { price: -1 },
      "price-high": { price: -1 },
      views: { views: -1 },
      featured: { isFeatured: -1, createdAt: -1 },
    };

    const pageNum = Math.max(1, Number(req.query.page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(req.query.limit) || 12));

    const [total, items] = await Promise.all([
      Listing.countDocuments(filter),
      Listing.find(filter)
        .populate("categoryId", "name")
        .populate("sellerId", "name profileImage businessName")
        .sort(sortMap[sortParam] ?? { createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
    ]);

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
      meta: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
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
    if (parsed.status === "approved" || parsed.status === "rejected") {
      void createNotification({
        userId: updated.sellerId,
        title:
          parsed.status === "approved"
            ? "Your listing is live"
            : "Your listing was rejected",
        message:
          parsed.status === "approved"
            ? `"${updated.title}" has been approved and is now visible to buyers.`
            : `"${updated.title}" was rejected by an admin. Please review it and try again.`,
        type: "listing",
        link: "/dashboard/seller/listings",
      });
    }
    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "Listing moderation updated",
      data: updated,
    });
  })
);

export const ListingRoutes = router;
