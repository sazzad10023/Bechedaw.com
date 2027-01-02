import { Router, type Request, type Response } from "express";
import mongoose from "mongoose";
import { HTTP_STATUS } from "../../constants/httpStatus";
import {
  requireApprovedSeller,
  requireRole,
  verifyAuth,
} from "../../middlewares/auth.middleware";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { Listing } from "../listing/listing.model";
import { Order } from "../order/order.model";
import { Review } from "../review/review.model";
import { SellerApplication } from "../sellerApplication/sellerApplication.model";
import { User } from "../user/user.model";

const router = Router();

// User (Buyer) Dashboard Overview Aggregation
router.get(
  "/user",
  verifyAuth,
  catchAsync(async (req: Request, res: Response) => {
    const buyerObjectId = new mongoose.Types.ObjectId(req.user!.id);

    const [orderStats, userDoc, recentOrders, recentReviews] = await Promise.all([
      Order.aggregate([
        { $match: { buyerId: buyerObjectId } },
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
            totalAmountSpent: {
              $sum: {
                $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$amount", 0],
              },
            },
          },
        },
      ]),
      User.findById(buyerObjectId).select("wishlist").lean(),
      Order.find({ buyerId: buyerObjectId })
        .populate("listingId", "title images price")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      Review.find({ reviewerId: buyerObjectId })
        .populate("listingId", "title")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
    ]);

    const stats = orderStats[0] ?? { totalOrders: 0, totalAmountSpent: 0 };

    // Count only wishlist entries whose listing still exists, so the
    // dashboard count matches the wishlist page.
    const wishlistCount = userDoc?.wishlist?.length
      ? await Listing.countDocuments({
          _id: { $in: userDoc.wishlist },
          status: { $in: ["approved", "active"] },
          isDeleted: { $ne: true },
        })
      : 0;

    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "User analytics fetched successfully",
      data: {
        totalOrders: stats.totalOrders,
        totalAmountSpent: stats.totalAmountSpent,
        wishlistCount,
        recentOrders,
        recentReviews,
      },
    });
  })
);

// Seller Dashboard Overview Aggregation
router.get(
  "/seller",
  verifyAuth,
  requireApprovedSeller,
  catchAsync(async (req: Request, res: Response) => {
    const sellerObjectId = new mongoose.Types.ObjectId(req.user!.id);

    const [listingStats, orderStats, recentOrders] = await Promise.all([
      Listing.aggregate([
        { $match: { sellerId: sellerObjectId, isDeleted: { $ne: true } } },
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
          },
        },
      ]),
      Order.aggregate([
        { $match: { sellerId: sellerObjectId } },
        {
          $group: {
            _id: null,
            totalOrdersReceived: { $sum: 1 },
            totalSalesRevenue: {
              $sum: {
                $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$amount", 0],
              },
            },
            pendingShipments: {
              $sum: {
                $cond: [{ $eq: ["$status", "confirmed"] }, 1, 0],
              },
            },
          },
        },
      ]),
      Order.find({ sellerId: sellerObjectId })
        .populate("listingId", "title price images")
        .populate("buyerId", "name email")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
    ]);

    const counts: Record<string, number> = {};
    for (const row of listingStats) {
      counts[row._id as string] = row.count as number;
    }

    const activeListings = (counts.approved ?? 0) + (counts.active ?? 0);
    const pendingListings = counts.pending ?? 0;
    const soldListings = counts.sold ?? 0;
    const rejectedListings = counts.rejected ?? 0;
    const totalListings = activeListings + pendingListings + soldListings + (counts.rejected ?? 0);

    const ordersSummary = orderStats[0] ?? {
      totalOrdersReceived: 0,
      totalSalesRevenue: 0,
      pendingShipments: 0,
    };

    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "Seller analytics fetched successfully",
      data: {
        listings: {
          total: totalListings,
          active: activeListings,
          pending: pendingListings,
          sold: soldListings,
          rejected: rejectedListings,
        },
        totalOrdersReceived: ordersSummary.totalOrdersReceived,
        totalSalesRevenue: ordersSummary.totalSalesRevenue,
        pendingShipments: ordersSummary.pendingShipments,
        recentOrders,
      },
    });
  })
);

// Admin Dashboard Overview Aggregation
router.get(
  "/admin",
  verifyAuth,
  requireRole("admin"),
  catchAsync(async (_req: Request, res: Response) => {
    const [
      userCounts,
      listingCounts,
      orderSummary,
      monthlyListings,
      monthlyOrders,
      popularCategories,
      sellerApplicationCounts,
      sellerApprovalTrend,
    ] = await Promise.all([
      User.aggregate([
        {
          $group: {
            _id: { role: "$role", sellerStatus: "$sellerStatus" },
            count: { $sum: 1 },
          },
        },
      ]),
      Listing.aggregate([
        { $match: { isDeleted: { $ne: true } } },
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
          },
        },
      ]),
      Order.aggregate([
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
            totalRevenue: {
              $sum: {
                $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$amount", 0],
              },
            },
          },
        },
      ]),
      Listing.aggregate([
        { $match: { isDeleted: { $ne: true } } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
        { $limit: 12 },
        { $project: { _id: 0, month: "$_id", count: 1 } },
      ]),
      Order.aggregate([
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
            orders: { $sum: 1 },
            revenue: {
              $sum: {
                $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$amount", 0],
              },
            },
          },
        },
        { $sort: { _id: 1 } },
        { $limit: 12 },
        { $project: { _id: 0, month: "$_id", orders: 1, revenue: 1 } },
      ]),
      Listing.aggregate([
        { $match: { isDeleted: { $ne: true } } },
        { $group: { _id: "$categoryId", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 6 },
        {
          $lookup: {
            from: "categories",
            localField: "_id",
            foreignField: "_id",
            as: "categoryInfo",
          },
        },
        {
          $project: {
            _id: 0,
            category: {
              $ifNull: [{ $arrayElemAt: ["$categoryInfo.name", 0] }, "General"],
            },
            count: 1,
          },
        },
      ]),
      SellerApplication.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
      SellerApplication.aggregate([
        { $match: { status: "approved", reviewedAt: { $ne: null } } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m", date: "$reviewedAt" } },
            approved: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
        { $limit: 12 },
        { $project: { _id: 0, month: "$_id", approved: 1 } },
      ]),
    ]);

    let totalUsers = 0;
    let totalSellers = 0;
    for (const row of userCounts) {
      const role = row._id?.role as string | undefined;
      const sellerStatus = row._id?.sellerStatus as string | undefined;
      const count = row.count as number;
      if (role === "user") totalUsers += count;
      if (role === "seller" && (sellerStatus === "pending" || sellerStatus === "approved")) {
        totalSellers += count;
      }
    }

    const listingMap: Record<string, number> = {};
    for (const row of listingCounts) {
      listingMap[row._id as string] = row.count as number;
    }

    const activeListings = (listingMap.approved ?? 0) + (listingMap.active ?? 0);
    const pendingListings = listingMap.pending ?? 0;
    const soldListings = listingMap.sold ?? 0;
    const rejectedListings = listingMap.rejected ?? 0;
    const totalListings = activeListings + pendingListings + soldListings + (listingMap.rejected ?? 0);

    const ordersAgg = orderSummary[0] ?? { totalOrders: 0, totalRevenue: 0 };

    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "Admin analytics fetched successfully",
      data: {
        totalUsers,
        totalSellers,
        listings: {
          total: totalListings,
          active: activeListings,
          pending: pendingListings,
          sold: soldListings,
          rejected: rejectedListings,
        },
        totalOrders: ordersAgg.totalOrders,
        totalRevenue: ordersAgg.totalRevenue,
        monthlyListings,
        monthlyOrders,
        popularCategories,
        pendingSellerApplications:
          sellerApplicationCounts.find((r) => r._id === "pending")?.count ?? 0,
        sellerApplications: Object.fromEntries(
          sellerApplicationCounts.map((r) => [r._id as string, r.count as number])
        ),
        sellerApprovalTrend,
      },
    });
  })
);

export const AnalyticsRoutes = router;
