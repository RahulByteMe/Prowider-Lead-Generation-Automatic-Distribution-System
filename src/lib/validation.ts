import { z } from "zod";
import { normalizeMobile } from "./constants";

export const serviceCodeSchema = z.enum(["SERVICE_1", "SERVICE_2", "SERVICE_3"], {
  errorMap: () => ({ message: "Please select a service type." }),
});

export const createEnquirySchema = z.object({
  customerName: z
    .string()
    .trim()
    .min(2, "Customer name must be at least 2 characters.")
    .max(100, "Customer name is too long."),
  mobile: z
    .string()
    .transform((val) => normalizeMobile(val))
    .refine(
      (val) => val.length >= 10 && val.length <= 15,
      "Please enter a valid mobile number (10–15 digits)."
    ),
  city: z
    .string()
    .trim()
    .min(2, "City must be at least 2 characters.")
    .max(80, "City name is too long."),
  serviceCode: serviceCodeSchema,
  description: z
    .string()
    .trim()
    .min(5, "Please provide a brief description (at least 5 characters).")
    .max(1000, "Description must be under 1000 characters."),
});

export const subscribeSchema = z.object({
  providerCode: z.string().trim().min(1, "Provider code is required."),
  amount: z.number().positive().optional().default(999),
  currency: z.string().trim().min(3).max(5).optional().default("INR"),
});

export const webhookPayloadSchema = z.object({
  eventId: z.string().trim().min(1, "eventId is required."),
  eventType: z.enum(["payment.succeeded", "payment.failed"]),
  paymentId: z.string().trim().min(1, "paymentId is required."),
  providerCode: z.string().trim().min(1, "providerCode is required."),
  amount: z.number().optional(),
  currency: z.string().optional(),
  failureReason: z.string().optional(),
  timestamp: z.string().optional(),
});
