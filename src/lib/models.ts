import mongoose, { Schema, type Document, type Model } from "mongoose";
import type { ServiceCode } from "./constants";

export interface IService extends Document {
  code: ServiceCode;
  name: string;
  description: string;
  mandatoryProviderCodes: string[];
  poolProviderCodes: string[];
  poolCursor: number; 
  createdAt: Date;
  updatedAt: Date;
}

const ServiceSchema = new Schema<IService>(
  {
    code: {
      type: String,
      enum: ["SERVICE_1", "SERVICE_2", "SERVICE_3"],
      required: true,
      unique: true,
    },
    name: { type: String, required: true },
    description: { type: String, required: true },
    mandatoryProviderCodes: { type: [String], required: true },
    poolProviderCodes: { type: [String], required: true },
    poolCursor: { type: Number, required: true, default: 0, min: 0 },
  },
  { timestamps: true }
);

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

export type WebhookProcessingStatus =
  | "PROCESSED"
  | "DUPLICATE"
  | "FAILED_PAYMENT"
  | "REJECTED";

export interface IWebhookEvent extends Document {
  eventId: string;
  paymentId: string | null;
  providerCode: string | null;
  eventType: string;
  signatureValid: boolean;
  status: WebhookProcessingStatus;
  message: string;
  payload: Record<string, unknown>;
  createdAt: Date;
}

const WebhookEventSchema = new Schema<IWebhookEvent>(
  {
    eventId: { type: String, required: true, unique: true, index: true },
    paymentId: { type: String, default: null },
    providerCode: { type: String, default: null },
    eventType: { type: String, required: true },
    signatureValid: { type: Boolean, required: true },
    status: {
      type: String,
      enum: ["PROCESSED", "DUPLICATE", "FAILED_PAYMENT", "REJECTED"],
      required: true,
    },
    message: { type: String, required: true },
    payload: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export interface ISystemEvent extends Document {
  type: string;
  summary: string;
  createdAt: Date;
}

const SystemEventSchema = new Schema<ISystemEvent>(
  {
    type: { type: String, required: true },
    summary: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

SystemEventSchema.index({ createdAt: -1 });

export const Service: Model<IService> =
  mongoose.models.Service || mongoose.model<IService>("Service", ServiceSchema);

export const Provider: Model<IProvider> =
  mongoose.models.Provider ||
  mongoose.model<IProvider>("Provider", ProviderSchema);

export const Lead: Model<ILead> =
  mongoose.models.Lead || mongoose.model<ILead>("Lead", LeadSchema);

export const LeadAssignment: Model<ILeadAssignment> =
  mongoose.models.LeadAssignment ||
  mongoose.model<ILeadAssignment>("LeadAssignment", LeadAssignmentSchema);

export const SubscriptionPayment: Model<ISubscriptionPayment> =
  mongoose.models.SubscriptionPayment ||
  mongoose.model<ISubscriptionPayment>(
    "SubscriptionPayment",
    SubscriptionPaymentSchema
  );

export const WebhookEvent: Model<IWebhookEvent> =
  mongoose.models.WebhookEvent ||
  mongoose.model<IWebhookEvent>("WebhookEvent", WebhookEventSchema);

export const SystemEvent: Model<ISystemEvent> =
  mongoose.models.SystemEvent ||
  mongoose.model<ISystemEvent>("SystemEvent", SystemEventSchema);
