import type { Types } from "mongoose";
import { Notification, type NotificationType } from "./notification.model";

export interface CreateNotificationInput {
  userId: string | Types.ObjectId;
  title: string;
  message: string;
  type?: NotificationType;
  link?: string;
}

/**
 * Fire-and-forget notification helper. Never throws: a failed
 * notification must not break the order/payment/etc. flow that
 * triggered it.
 */
export const createNotification = async (
  input: CreateNotificationInput
): Promise<void> => {
  try {
    await Notification.create({
      userId: input.userId,
      title: input.title,
      message: input.message,
      type: input.type ?? "system",
      link: input.link,
      isRead: false,
    });
  } catch (error) {
    console.error(
      "Failed to create notification:",
      error instanceof Error ? error.message : error
    );
  }
};

export const createNotifications = async (
  inputs: CreateNotificationInput[]
): Promise<void> => {
  await Promise.all(inputs.map((input) => createNotification(input)));
};
