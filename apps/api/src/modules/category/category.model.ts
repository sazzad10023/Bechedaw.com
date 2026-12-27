import mongoose, { Schema } from "mongoose";

export interface ICategory {
  name: string;
  description?: string;
  image: string;
  isActive: boolean;
  createdAt?: Date;
}

const categorySchema = new Schema<ICategory>(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    image: {
      type: String,
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    collection: "categories",
    timestamps: { createdAt: true, updatedAt: false },
  }
);

export const Category = mongoose.model<ICategory>("Category", categorySchema);
