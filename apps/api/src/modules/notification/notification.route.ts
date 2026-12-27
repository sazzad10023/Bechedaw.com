import { Router, type Request, type Response } from "express";
import { HTTP_STATUS } from "../../constants/httpStatus";
import { verifyAuth } from "../../middlewares/auth.middleware";
import { AppError } from "../../utils/AppError";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { Notification } from "./notification.model";

const router = Router();

router.use(verifyAuth);

// Own notifications (latest 50) + unread count
router.get(
  "/",
  catchAsync(async (req: Request, res: Response) => {
    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ userId: req.user!.id })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),
      Notification.countDocuments({ userId: req.user!.id, isRead: false }),
    ]);

    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "Notifications fetched successfully",
      data: { notifications, unreadCount },
    });
  })
);

// Mark all own notifications as read
router.patch(
  "/read-all",
  catchAsync(async (req: Request, res: Response) => {
    const result = await Notification.updateMany(
      { userId: req.user!.id, isRead: false },
      { isRead: true }
    );

    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "All notifications marked as read",
      data: { modifiedCount: result.modifiedCount, unreadCount: 0 },
    });
  })
);

// Mark a single own notification as read (idempotent)
router.patch(
  "/:id/read",
  catchAsync(async (req: Request, res: Response) => {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.user!.id },
      { isRead: true },
      { new: true }
    );

    if (!notification) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, "Notification not found");
    }

    const unreadCount = await Notification.countDocuments({
      userId: req.user!.id,
      isRead: false,
    });

    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: "Notification marked as read",
      data: { notification, unreadCount },
    });
  })
);

export const NotificationRoutes = router;
