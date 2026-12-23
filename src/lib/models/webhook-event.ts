import mongoose, { Schema, type Document, type Model } from "mongoose";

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

export const WebhookEvent: Model<IWebhookEvent> =
  mongoose.models.WebhookEvent ||
  mongoose.model<IWebhookEvent>("WebhookEvent", WebhookEventSchema);
