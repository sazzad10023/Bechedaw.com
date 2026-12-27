import mongoose, { Schema, type Types } from "mongoose";

export interface IListing {
  title: string;
  description: string;
  images: string[];
  price: number;
  categoryId: Types.ObjectId;
  condition: "new" | "like-new" | "used" | "refurbished";
  location: string;
  sellerId: Types.ObjectId;
  status: "pending" | "approved" | "rejected" | "sold" | "active";
  isFeatured: boolean;
  isDeleted: boolean;
  views: number;
  createdAt?: Date;
  updatedAt?: Date;
}

const listingSchema = new Schema<IListing>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000,
    },
    images: {
      type: [String],
      required: true,
      validate: {
        validator: (arr: string[]) => arr.length > 0,
        message: "At least one listing image is required",
      },
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    condition: {
      type: String,
      enum: ["new", "like-new", "used", "refurbished"],
      required: true,
    },
    location: {
      type: String,
      required: true,
      trim: true,
    },
    sellerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "sold", "active"],
      default: "pending",
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
    views: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    collection: "listings",
    timestamps: true,
  }
);

listingSchema.index({ title: "text", description: "text" });
listingSchema.index({ status: 1, isFeatured: 1, createdAt: -1 });
listingSchema.index({ sellerId: 1, status: 1 });

export const Listing = mongoose.model<IListing>("Listing", listingSchema);
