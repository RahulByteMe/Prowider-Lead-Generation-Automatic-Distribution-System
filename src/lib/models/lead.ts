import mongoose, { Schema, type Document, type Model } from "mongoose";
import type { ServiceCode } from "../constants";

export type LeadStatus = "ASSIGNED" | "PENDING_ALLOCATION";

export interface ILead extends Document {
  customerName: string;
  mobile: string;
  city: string;
  serviceCode: ServiceCode;
  description: string;
  status: LeadStatus;
  pendingReason: string | null;
  assignedProviderCodes: string[];
  allocationAttempts: number;
  createdAt: Date;
  updatedAt: Date;
}

const LeadSchema = new Schema<ILead>(
  {
    customerName: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    serviceCode: {
      type: String,
      enum: ["SERVICE_1", "SERVICE_2", "SERVICE_3"],
      required: true,
      index: true,
    },
    description: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ["ASSIGNED", "PENDING_ALLOCATION"],
      required: true,
      default: "PENDING_ALLOCATION",
      index: true,
    },
    pendingReason: { type: String, default: null },
    assignedProviderCodes: { type: [String], default: [] },
    allocationAttempts: { type: Number, default: 0 },
  },
  { timestamps: true }
);

LeadSchema.index({ mobile: 1, serviceCode: 1 }, { unique: true });

export const Lead: Model<ILead> =
  mongoose.models.Lead || mongoose.model<ILead>("Lead", LeadSchema);
