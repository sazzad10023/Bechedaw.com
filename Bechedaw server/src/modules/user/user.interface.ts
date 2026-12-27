
import { Types } from "mongoose";

export interface IUser {
  name: string;
  email: string;
  profileImage?: string;
  phone?: string;
  address?: string;

  role: "admin" | "user" | "seller";

  sellerStatus?: "pending" | "approved" | "rejected";

  businessName?: string;
  businessDescription?: string;

  isBanned: boolean;

  wishlist: Types.ObjectId[];
}
