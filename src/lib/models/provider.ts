import mongoose, { Schema, type Document, type Model } from "mongoose";
import type { ServiceCode } from "../constants";

export type SubscriptionStatus = "ACTIVE" | "PENDING" | "EXPIRED";

export interface IProvider extends Document {
  code: string;
  name: string;
  email: string;
  services: ServiceCode[];
  monthlyQuota: number;
  leadsReceived: number;
  isActive: boolean;
  subscriptionStatus: SubscriptionStatus;
  currentMonth: string;
  lastQuotaResetAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const ProviderSchema = new Schema<IProvider>(
  {
    code: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    email: { type: String, required: true },
    services: {
      type: [String],
      enum: ["SERVICE_1", "SERVICE_2", "SERVICE_3"],
      required: true,
    },
    monthlyQuota: { type: Number, required: true, default: 10, min: 0 },
    leadsReceived: { type: Number, required: true, default: 0, min: 0 },
    isActive: { type: Boolean, required: true, default: true },
    subscriptionStatus: {
      type: String,
      enum: ["ACTIVE", "PENDING", "EXPIRED"],
      required: true,
      default: "ACTIVE",
    },
    currentMonth: { type: String, required: true },
    lastQuotaResetAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const Provider: Model<IProvider> =
  mongoose.models.Provider ||
  mongoose.model<IProvider>("Provider", ProviderSchema);
