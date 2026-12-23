import type mongoose from "mongoose";
import { Provider, type IProvider } from "../models";

export function isDuplicateKeyError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  return (err as { code?: number }).code === 11000;
}

export async function reserveProviderSlot(
  code: string
): Promise<{ provider: IProvider | null; reason: string | null }> {
  const reserved = await Provider.findOneAndUpdate(
    {
      code,
      isActive: true,
      $expr: { $lt: ["$leadsReceived", "$monthlyQuota"] },
    },
    { $inc: { leadsReceived: 1 } },
    { new: true }
  );

  if (reserved) {
    return { provider: reserved, reason: null };
  }

  const current = await Provider.findOne({ code }).lean();
  if (!current) {
    return { provider: null, reason: `Provider ${code} does not exist` };
  }
  if (!current.isActive) {
    return {
      provider: null,
      reason: `Mandatory provider ${current.name} is inactive`,
    };
  }
  return {
    provider: null,
    reason: `Mandatory provider ${current.name} has exhausted monthly quota (${current.leadsReceived}/${current.monthlyQuota})`,
  };
}

export async function rollbackProviderSlots(
  providerIds: mongoose.Types.ObjectId[]
): Promise<void> {
  if (providerIds.length === 0) return;
  await Provider.updateMany(
    { _id: { $in: providerIds }, leadsReceived: { $gt: 0 } },
    { $inc: { leadsReceived: -1 } }
  );
}
