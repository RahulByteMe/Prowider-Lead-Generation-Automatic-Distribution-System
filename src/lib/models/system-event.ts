import mongoose, { Schema, type Document, type Model } from "mongoose";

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

export const SystemEvent: Model<ISystemEvent> =
  mongoose.models.SystemEvent ||
  mongoose.model<ISystemEvent>("SystemEvent", SystemEventSchema);
