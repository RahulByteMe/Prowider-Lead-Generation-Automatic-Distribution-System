import mongoose, { Schema, type Document, type Model } from "mongoose";
import type { ServiceCode } from "../constants";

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

export const Service: Model<IService> =
  mongoose.models.Service || mongoose.model<IService>("Service", ServiceSchema);
