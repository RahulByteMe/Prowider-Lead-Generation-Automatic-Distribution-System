import mongoose, { Schema, type Document, type Model } from "mongoose";

export type PaymentStatus = "PENDING" | "SUCCEEDED" | "FAILED";

export interface ISubscriptionPayment extends Document {
  paymentId: string;
  providerId: mongoose.Types.ObjectId;
  providerCode: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  failureReason: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const SubscriptionPaymentSchema = new Schema<ISubscriptionPayment>(
  {
    paymentId: { type: String, required: true, unique: true, index: true },
    providerId: {
      type: Schema.Types.ObjectId,
      ref: "Provider",
      required: true,
    },
    providerCode: { type: String, required: true, index: true },
    amount: { type: Number, required: true, default: 999 },
    currency: { type: String, required: true, default: "INR" },
    status: {
      type: String,
      enum: ["PENDING", "SUCCEEDED", "FAILED"],
      required: true,
      default: "PENDING",
    },
    failureReason: { type: String, default: null },
  },
  { timestamps: true }
);

export const SubscriptionPayment: Model<ISubscriptionPayment> =
  mongoose.models.SubscriptionPayment ||
  mongoose.model<ISubscriptionPayment>(
    "SubscriptionPayment",
    SubscriptionPaymentSchema
  );
