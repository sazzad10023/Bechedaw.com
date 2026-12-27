import mongoose, { Schema, type Types } from "mongoose";

export interface IPayment {
  orderId: Types.ObjectId;
  transactionId: string;
  amount: number;
  method: "stripe" | "sslcommerz";
  status: "pending" | "paid" | "failed" | "refunded";
  gatewayResponse?: unknown;
  createdAt?: Date;
}

const paymentSchema = new Schema<IPayment>(
  {
    orderId: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },
    transactionId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    method: {
      type: String,
      enum: ["stripe", "sslcommerz"],
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending",
    },
    gatewayResponse: {
      type: Schema.Types.Mixed,
    },
  },
  {
    collection: "payments",
    timestamps: { createdAt: true, updatedAt: false },
  }
);

paymentSchema.index({ orderId: 1 });
paymentSchema.index({ createdAt: -1 });

export const Payment = mongoose.model<IPayment>("Payment", paymentSchema);
