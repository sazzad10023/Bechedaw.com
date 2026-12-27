import mongoose, { Schema } from "mongoose";
import { IUser } from "./user.interface";

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      select: false,
    },
    profileImage: String,
    phone: String,
    address: String,
    role: {
      type: String,
      enum: ["admin", "user", "seller"],
      default: "user",
    },
    sellerStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
    },
    businessName: String,
    businessDescription: String,
    isBanned: {
      type: Boolean,
      default: false,
    },
    wishlist: [
      {
        type: Schema.Types.ObjectId,
        ref: "Listing",
      },
    ],
  },
  {
    collection: "users",
    timestamps: true,
  }
);

export const User = mongoose.model<IUser>("User", userSchema);
