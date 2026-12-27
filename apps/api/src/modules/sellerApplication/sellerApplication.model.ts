import mongoose, { Schema, type Types } from "mongoose";

export interface ISellerApplication {
  userId: Types.ObjectId;
  businessName: string;
  businessDescription: string;
  nidOrDocument: string;
  status: "pending" | "approved" | "rejected";
  rejectionReason?: string;
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  createdAt?: Date;
}

const sellerApplicationSchema = new Schema<ISellerApplication>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    businessName: {
      type: String,
      required: true,
      trim: true,
    },
    businessDescription: {
      type: String,
      required: true,
      trim: true,
    },
    nidOrDocument: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    rejectionReason: {
      type: String,
      trim: true,
    },
    reviewedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    reviewedAt: Date,
  },
  {
    collection: "sellerApplications",
    timestamps: { createdAt: true, updatedAt: false },
  }
);

sellerApplicationSchema.index({ userId: 1, status: 1 });

export const SellerApplication = mongoose.model<ISellerApplication>(
  "SellerApplication",
  sellerApplicationSchema
);
