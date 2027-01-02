import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { HTTP_STATUS } from "../../constants/httpStatus";
import { requireRole, verifyAuth } from "../../middlewares/auth.middleware";
import { AppError } from "../../utils/AppError";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { Category } from "../category/category.model";
import { Listing } from "../listing/listing.model";
import {
  createNotification,
  createNotifications,
} from "../notification/notification.service";
import { Order } from "../order/order.model";
import { Payment } from "../payment/payment.model";
import { getStripe } from "../payment/stripe";
import { Review } from "../review/review.model";
import { User } from "../user/user.model";

const router = Router();

router.use(verifyAuth, requireRole("admin"));

// --- Manage Users ---
router.get(
  "/users",
  catchAsync(async (req: Request, res: Response) => {
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const filter: Record<string, unknown> = { role: "user" };
    if (q) {
      filter.$or = [
        { name: { $regex: q, $options: "i" } },
        { email: { $regex: q, $options: "i" } },
      ];
    }
    const users = await User.find(filter).sort({ createdAt: -1 }).lean();
    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "Users fetched successfully",
      data: users,
    });
  })
);

router.get(
  "/users/:id/details",
  catchAsync(async (req: Request, res: Response) => {
    const [user, orders] = await Promise.all([
      User.findById(req.params.id).lean(),
      Order.find({ buyerId: req.params.id })
        .populate("listingId", "title price")
        .sort({ createdAt: -1 })
        .lean(),
    ]);
    if (!user) throw new AppError(HTTP_STATUS.NOT_FOUND, "User not found");
    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "User details fetched",
      data: { user, orders },
    });
  })
);

router.patch(
  "/users/:id/ban",
  catchAsync(async (req: Request, res: Response) => {
    const user = await User.findById(req.params.id);
    if (!user) throw new AppError(HTTP_STATUS.NOT_FOUND, "User not found");
    if (user.role === "admin") {
      throw new AppError(HTTP_STATUS.FORBIDDEN, "Cannot ban an admin account");
    }
    user.isBanned = !user.isBanned;
    await user.save();
    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: user.isBanned ? "User banned" : "User unbanned",
      data: user,
    });
  })
);

router.patch(
  "/users/:id/promote",
  catchAsync(async (req: Request, res: Response) => {
    const user = await User.findById(req.params.id);
    if (!user) throw new AppError(HTTP_STATUS.NOT_FOUND, "User not found");
    user.role = "seller";
    user.sellerStatus = "approved";
    await user.save();
    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "User promoted to approved seller",
      data: user,
    });
  })
);

// --- Manage Sellers ---
router.get(
  "/sellers",
  catchAsync(async (req: Request, res: Response) => {
    const sellerStatus =
      typeof req.query.sellerStatus === "string" ? req.query.sellerStatus : "";
    const filter: Record<string, unknown> = { role: "seller" };
    if (sellerStatus && ["pending", "approved", "rejected"].includes(sellerStatus)) {
      filter.sellerStatus = sellerStatus;
    }
    const sellers = await User.find(filter).sort({ createdAt: -1 }).lean();
    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "Sellers fetched successfully",
      data: sellers,
    });
  })
);

// Approve or reject a seller who registered directly as a seller
// (pending sellerStatus, no seller-application record).
router.patch(
  "/sellers/:id/status",
  catchAsync(async (req: Request, res: Response) => {
    const { sellerStatus } = z
      .object({ sellerStatus: z.enum(["approved", "rejected"]) })
      .parse(req.body);
    const seller = await User.findById(req.params.id);
    if (!seller || seller.role !== "seller") {
      throw new AppError(HTTP_STATUS.NOT_FOUND, "Seller not found");
    }
    seller.sellerStatus = sellerStatus;
    await seller.save();
    void createNotification({
      userId: seller._id,
      title:
        sellerStatus === "approved"
          ? "Seller account approved"
          : "Seller account rejected",
      message:
        sellerStatus === "approved"
          ? "Your seller account has been approved. You can now create listings."
          : "Your seller account was not approved by the admin.",
      type: "seller_application",
    });
    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: `Seller ${sellerStatus} successfully`,
      data: seller,
    });
  })
);

router.patch(
  "/sellers/:id/suspend",
  catchAsync(async (req: Request, res: Response) => {
    const seller = await User.findById(req.params.id);
    if (!seller || seller.role !== "seller") {
      throw new AppError(HTTP_STATUS.NOT_FOUND, "Seller not found");
    }
    seller.isBanned = !seller.isBanned;
    await seller.save();
    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: seller.isBanned ? "Seller suspended" : "Seller reinstated",
      data: seller,
    });
  })
);

router.get(
  "/sellers/:id/activity",
  catchAsync(async (req: Request, res: Response) => {
    const [listings, sales] = await Promise.all([
      Listing.find({ sellerId: req.params.id, isDeleted: { $ne: true } })
        .sort({ createdAt: -1 })
        .lean(),
      Order.find({ sellerId: req.params.id })
        .populate("listingId", "title")
        .populate("buyerId", "name email")
        .sort({ createdAt: -1 })
        .lean(),
    ]);
    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "Seller activity fetched",
      data: { listings, sales },
    });
  })
);

// --- Manage Listings ---
router.get(
  "/listings",
  catchAsync(async (req: Request, res: Response) => {
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const status = typeof req.query.status === "string" ? req.query.status : "";
    const sortParam = typeof req.query.sort === "string" ? req.query.sort : "newest";

    const filter: Record<string, unknown> = { isDeleted: { $ne: true } };
    if (q) {
      filter.$or = [
        { title: { $regex: q, $options: "i" } },
        { location: { $regex: q, $options: "i" } },
      ];
    }
    if (status) {
      filter.status = status;
    }

    const sortMap: Record<string, Record<string, 1 | -1>> = {
      newest: { createdAt: -1 },
      price_asc: { price: 1 },
      price_desc: { price: -1 },
      views: { views: -1 },
    };

    const listings = await Listing.find(filter)
      .populate("categoryId", "name")
      .populate("sellerId", "name email businessName")
      .sort(sortMap[sortParam] ?? { createdAt: -1 })
      .lean();

    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "Platform listings fetched",
      data: listings,
    });
  })
);

router.patch(
  "/listings/:id",
  catchAsync(async (req: Request, res: Response) => {
    const schema = z.object({
      status: z.enum(["pending", "approved", "rejected", "sold", "active"]).optional(),
      isFeatured: z.boolean().optional(),
    });
    const parsed = schema.parse(req.body);
    const updated = await Listing.findByIdAndUpdate(req.params.id, parsed, { new: true });
    if (!updated) throw new AppError(HTTP_STATUS.NOT_FOUND, "Listing not found");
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
      message: "Listing updated",
      data: updated,
    });
  })
);

router.delete(
  "/listings/:id",
  catchAsync(async (req: Request, res: Response) => {
    const existingOrders = await Order.countDocuments({ listingId: req.params.id });
    if (existingOrders > 0) {
      await Listing.findByIdAndUpdate(req.params.id, { isDeleted: true });
    } else {
      await Listing.findByIdAndDelete(req.params.id);
    }
    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "Listing removed",
    });
  })
);

// --- Manage Categories ---
router.get(
  "/categories",
  catchAsync(async (_req: Request, res: Response) => {
    const categories = await Category.find().sort({ createdAt: -1 }).lean();
    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "Categories fetched",
      data: categories,
    });
  })
);

// --- Manage Orders ---
router.get(
  "/orders",
  catchAsync(async (req: Request, res: Response) => {
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const status = typeof req.query.status === "string" ? req.query.status : "";
    const paymentStatus =
      typeof req.query.paymentStatus === "string" ? req.query.paymentStatus : "";
    const date = typeof req.query.date === "string" ? req.query.date : "";

    const filter: Record<string, unknown> = {};
    if (status) filter.status = status;
    if (paymentStatus) filter.paymentStatus = paymentStatus;
    if (date) {
      const start = new Date(date);
      const end = new Date(date);
      end.setDate(end.getDate() + 1);
      if (!Number.isNaN(start.getTime())) {
        filter.createdAt = { $gte: start, $lt: end };
      }
    }

    let orders = await Order.find(filter)
      .populate("listingId", "title price")
      .populate("buyerId", "name email")
      .populate("sellerId", "name email businessName")
      .sort({ createdAt: -1 })
      .lean();

    if (q) {
      const lower = q.toLowerCase();
      orders = orders.filter((o) => {
        const buyer = o.buyerId as unknown as { name?: string; email?: string } | null;
        const seller = o.sellerId as unknown as { name?: string; email?: string } | null;
        return (
          o._id.toString().toLowerCase().includes(lower) ||
          (buyer?.name?.toLowerCase().includes(lower) ?? false) ||
          (buyer?.email?.toLowerCase().includes(lower) ?? false) ||
          (seller?.name?.toLowerCase().includes(lower) ?? false)
        );
      });
    }

    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "Platform orders fetched",
      data: orders,
    });
  })
);

router.patch(
  "/orders/:id/refund",
  catchAsync(async (req: Request, res: Response) => {
    const order = await Order.findById(req.params.id);
    if (!order) throw new AppError(HTTP_STATUS.NOT_FOUND, "Order not found");
    if (order.paymentStatus === "refunded") {
      throw new AppError(HTTP_STATUS.BAD_REQUEST, "Order is already refunded");
    }

    // Attempt a real Stripe refund first when we have a Stripe payment
    // id and a configured key. If Stripe rejects it, surface the error
    // and leave the DB untouched so the admin can retry. Without a key
    // or Stripe id (e.g. demo data), fall back to a DB-only refund.
    const paidPayment = await Payment.findOne({
      orderId: order._id,
      status: "paid",
    }).sort({ createdAt: -1 });

    const stripe = getStripe();
    let stripeRefundId: string | null = null;

    if (stripe && paidPayment) {
      let paymentIntentId: string | undefined;
      if (paidPayment.transactionId.startsWith("pi_")) {
        paymentIntentId = paidPayment.transactionId;
      } else if (paidPayment.stripeSessionId) {
        try {
          const session = await stripe.checkout.sessions.retrieve(
            paidPayment.stripeSessionId
          );
          paymentIntentId =
            typeof session.payment_intent === "string"
              ? session.payment_intent
              : session.payment_intent?.id;
        } catch {
          paymentIntentId = undefined;
        }
      }

      if (paymentIntentId) {
        try {
          const refund = await stripe.refunds.create({
            payment_intent: paymentIntentId,
          });
          stripeRefundId = refund.id;
        } catch (error) {
          throw new AppError(
            HTTP_STATUS.BAD_GATEWAY,
            error instanceof Error
              ? `Stripe refund failed: ${error.message}`
              : "Stripe refund failed"
          );
        }
      }
    }

    const wasDelivered = order.status === "delivered";
    order.status = "refunded";
    order.paymentStatus = "refunded";
    order.statusHistory.push({ status: "refunded", changedAt: new Date() });
    await order.save();

    await Payment.updateMany({ orderId: order._id, status: "paid" }, { status: "refunded" });

    // Relist the item unless it was already delivered to the buyer.
    if (!wasDelivered) {
      await Listing.updateOne(
        { _id: order.listingId, status: "sold" },
        { status: "approved" }
      );
    }

    void createNotifications([
      {
        userId: order.buyerId,
        title: "Refund issued",
        message: `Your order ${order._id.toString()} (BDT ${order.amount}) has been refunded.`,
        type: "refund",
        link: `/dashboard/user/orders/${order._id.toString()}`,
      },
      {
        userId: order.sellerId,
        title: "Order refunded",
        message: `Order ${order._id.toString()} (BDT ${order.amount}) was refunded by an admin.`,
        type: "refund",
        link: "/dashboard/seller/sales",
      },
    ]);

    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: stripeRefundId
        ? "Order refunded successfully via Stripe"
        : "Order refunded successfully",
      data: { ...order.toObject(), stripeRefundId },
    });
  })
);

// --- Manage Transactions ---
router.get(
  "/transactions",
  catchAsync(async (_req: Request, res: Response) => {
    const [transactions, revenueAgg] = await Promise.all([
      Payment.find()
        .populate({
          path: "orderId",
          select: "buyerId sellerId amount",
          populate: [
            { path: "buyerId", select: "name email" },
            { path: "sellerId", select: "name email businessName" },
          ],
        })
        .sort({ createdAt: -1 })
        .lean(),
      Payment.aggregate([
        { $match: { status: "paid" } },
        { $group: { _id: null, totalRevenue: { $sum: "$amount" } } },
      ]),
    ]);

    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "Transactions fetched",
      data: {
        totalRevenue: revenueAgg[0]?.totalRevenue ?? 0,
        transactions,
      },
    });
  })
);

// --- Manage Reviews ---
router.get(
  "/reviews",
  catchAsync(async (_req: Request, res: Response) => {
    const reviews = await Review.find()
      .populate("reviewerId", "name email")
      .populate("sellerId", "name businessName")
      .populate("listingId", "title")
      .sort({ createdAt: -1 })
      .lean();
    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "Platform reviews fetched",
      data: reviews,
    });
  })
);

router.delete(
  "/reviews/:id",
  catchAsync(async (req: Request, res: Response) => {
    const deleted = await Review.findByIdAndDelete(req.params.id);
    if (!deleted) throw new AppError(HTTP_STATUS.NOT_FOUND, "Review not found");
    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "Review removed",
    });
  })
);

export const AdminRoutes = router;
