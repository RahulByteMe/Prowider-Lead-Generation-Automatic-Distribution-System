import { EventEmitter } from "events";
import { SystemEvent } from "./models";

export interface LiveEventPayload {
  type:
    | "LEAD_CREATED"
    | "LEAD_ASSIGNED"
    | "LEAD_PENDING"
    | "QUOTA_RESET"
    | "PROVIDER_UPDATED"
    | "NOTIFICATION_RETRIED"
    | "PAYMENT_UPDATED"
    | "DB_RESET";
  summary: string;
  timestamp: string;
  version: string;
}

declare global {

  var _prowiderEmitter: EventEmitter | undefined;
}

export const liveEmitter: EventEmitter =
  global._prowiderEmitter ?? new EventEmitter();
liveEmitter.setMaxListeners(100);
global._prowiderEmitter = liveEmitter;

export async function publishEvent(
  type: LiveEventPayload["type"],
  summary: string
): Promise<LiveEventPayload> {
  const doc = await SystemEvent.create({ type, summary });
  const payload: LiveEventPayload = {
    type,
    summary,
    timestamp: doc.createdAt.toISOString(),
    version: String(doc._id),
  };
  liveEmitter.emit("update", payload);
  return payload;
}

export async function getLatestEventVersion(): Promise<{
  version: string;
  type: string;
  summary: string;
  timestamp: string;
} | null> {
  const latest = await SystemEvent.findOne().sort({ createdAt: -1 }).lean();
  if (!latest) return null;
  return {
    version: String(latest._id),
    type: latest.type,
    summary: latest.summary,
    timestamp: new Date(latest.createdAt).toISOString(),
  };
}
