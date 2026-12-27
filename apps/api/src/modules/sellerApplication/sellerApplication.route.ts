import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { HTTP_STATUS } from "../../constants/httpStatus";
import { requireRole, verifyAuth } from "../../middlewares/auth.middleware";
import { AppError } from "../../utils/AppError";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import {
  createNotification,
  createNotifications,
} from "../notification/notification.service";
import { User } from "../user/user.model";
import { SellerApplication } from "./sellerApplication.model";

const applySchema = z.object({
  businessName: z.string().trim().min(2, "Business name is required").max(120),
  businessDescription: z.string().trim().min(10, "Business description must be at least 10 characters").max(1000),
  nidOrDocument: z.string().trim().min(3, "NID or document reference is required"),
});

const reviewSchema = z.object({
  status: z.enum(["approved", "rejected"]),
  rejectionReason: z.string().trim().max(500).optional(),
});

const router = Router();

// Logged-in user: Check own seller application status
router.get(
  "/me",
  verifyAuth,
  catchAsync(async (req: Request, res: Response) => {
    const application = await SellerApplication.findOne({ userId: req.user!.id }).sort({
      createdAt: -1,
    });
    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "Seller application status fetched",
      data: application,
    });
  })
);

// User (buyer): Apply to Become a Seller
router.post(
  "/",
  verifyAuth,
  requireRole("user"),
  catchAsync(async (req: Request, res: Response) => {
    const existingPending = await SellerApplication.findOne({
      userId: req.user!.id,
      status: "pending",
    });

    if (existingPending) {
      throw new AppError(
        HTTP_STATUS.CONFLICT,
        "You already have a pending seller application under review"
      );
    }

    const parsed = applySchema.parse(req.body);
    const application = await SellerApplication.create({
      ...parsed,
      userId: req.user!.id,
      status: "pending",
    });

    await User.findByIdAndUpdate(req.user!.id, { sellerStatus: "pending" });

    void (async () => {
      const admins = await User.find({ role: "admin" }).select("_id").lean();
      await createNotifications(
        admins.map((admin) => ({
          userId: admin._id,
          title: "New seller application",
          message: `${req.user!.name} applied to become a seller (${parsed.businessName}).`,
          type: "seller_application" as const,
          link: "/dashboard/admin/seller-applications",
        }))
      );
    })();

    sendResponse(res, {
      statusCode: HTTP_STATUS.CREATED,
      message: "Seller application submitted successfully",
      data: application,
    });
  })
);

// Admin: View all seller applications
router.get(
  "/",
  verifyAuth,
  requireRole("admin"),
  catchAsync(async (req: Request, res: Response) => {
    const { status } = req.query;
    const filter: Record<string, unknown> = {};
    if (status && typeof status === "string") {
      filter.status = status;
    }

    const applications = await SellerApplication.find(filter)
      .populate("userId", "name email profileImage role sellerStatus")
      .sort({ createdAt: -1 });

    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "Seller applications fetched successfully",
      data: applications,
    });
  })
);

// Admin: Approve or Reject a seller application
router.patch(
  "/:id/review",
  verifyAuth,
  requireRole("admin"),
  catchAsync(async (req: Request, res: Response) => {
    const parsed = reviewSchema.parse(req.body);
    const application = await SellerApplication.findById(req.params.id);

    if (!application) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, "Seller application not found");
    }

    if (application.status !== "pending") {
      throw new AppError(
        HTTP_STATUS.BAD_REQUEST,
        `Application has already been ${application.status}`
      );
    }

    application.status = parsed.status;
    application.reviewedBy = req.user!.id as unknown as typeof application.reviewedBy;
    application.reviewedAt = new Date();
    if (parsed.status === "rejected" && parsed.rejectionReason) {
      application.rejectionReason = parsed.rejectionReason;
    }
    await application.save();

    if (parsed.status === "approved") {
      await User.findByIdAndUpdate(application.userId, {
        role: "seller",
        sellerStatus: "approved",
        businessName: application.businessName,
        businessDescription: application.businessDescription,
      });
    } else {
      await User.findByIdAndUpdate(application.userId, {
        sellerStatus: "rejected",
      });
    }

    void createNotification({
      userId: application.userId,
      title:
        parsed.status === "approved"
          ? "Seller application approved"
          : "Seller application rejected",
      message:
        parsed.status === "approved"
          ? "Congratulations! You are now an approved seller and can post listings."
          : `Your seller application was rejected.${parsed.rejectionReason ? ` Reason: ${parsed.rejectionReason}` : ""}`,
      type: "seller_application",
      link:
        parsed.status === "approved"
          ? "/dashboard/seller"
          : "/dashboard/user/become-seller",
    });

    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message:
        parsed.status === "approved"
          ? "Seller application approved"
          : "Seller application rejected",
      data: application,
    });
  })
);

export const SellerApplicationRoutes = router;
