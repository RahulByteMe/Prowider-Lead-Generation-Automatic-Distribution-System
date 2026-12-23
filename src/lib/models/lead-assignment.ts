import mongoose, { Schema, type Document, type Model } from "mongoose";
import type { ServiceCode } from "../constants";

export type NotificationStatus = "PENDING" | "SENT" | "FAILED";

export interface ILeadAssignment extends Document {
  leadId: mongoose.Types.ObjectId;
  providerId: mongoose.Types.ObjectId;
  providerCode: string;
  serviceCode: ServiceCode;
  isMandatory: boolean;
  notificationStatus: NotificationStatus;
  notificationError: string | null;
  notificationAttempts: number;
  lastNotificationAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const LeadAssignmentSchema = new Schema<ILeadAssignment>(
  {
    leadId: {
      type: Schema.Types.ObjectId,
      ref: "Lead",
      required: true,
      index: true,
    },
    providerId: {
      type: Schema.Types.ObjectId,
      ref: "Provider",
      required: true,
      index: true,
    },
    providerCode: { type: String, required: true, index: true },
    serviceCode: {
      type: String,
      enum: ["SERVICE_1", "SERVICE_2", "SERVICE_3"],
      required: true,
      index: true,
    },
    isMandatory: { type: Boolean, required: true, default: false },
    notificationStatus: {
      type: String,
      enum: ["PENDING", "SENT", "FAILED"],
      required: true,
      default: "PENDING",
      index: true,
    },
    notificationError: { type: String, default: null },
    notificationAttempts: { type: Number, required: true, default: 0 },
    lastNotificationAt: { type: Date, default: null },
  },
  { timestamps: true }
);

LeadAssignmentSchema.index({ leadId: 1, providerId: 1 }, { unique: true });
LeadAssignmentSchema.index({ providerCode: 1, createdAt: -1 });

export const LeadAssignment: Model<ILeadAssignment> =
  mongoose.models.LeadAssignment ||
  mongoose.model<ILeadAssignment>("LeadAssignment", LeadAssignmentSchema);
