import type mongoose from "mongoose";
import { LEADS_PER_ENQUIRY, SERVICE_LABEL_MAP } from "../constants";
import { publishEvent } from "../events";
import {
  Lead,
  LeadAssignment,
  Service,
  type ILeadAssignment,
  type IProvider,
} from "../models";
import { ensureSeeded } from "../seed";
import { deliverNotification } from "./notifications";
import { reserveProviderSlot, rollbackProviderSlots } from "./slots";
import type { AllocationResult, NotificationResult } from "./types";

async function markPending(
  leadId: mongoose.Types.ObjectId,
  serviceCode: keyof typeof SERVICE_LABEL_MAP,
  pendingReason: string
): Promise<AllocationResult> {
  await Lead.updateOne(
    { _id: leadId },
    {
      $set: {
        status: "PENDING_ALLOCATION",
        pendingReason,
        assignedProviderCodes: [],
      },
      $inc: { allocationAttempts: 1 },
    }
  );
  await publishEvent(
    "LEAD_PENDING",
    `Lead for ${SERVICE_LABEL_MAP[serviceCode]} pending: ${pendingReason}`
  );
  return {
    leadId: String(leadId),
    status: "PENDING_ALLOCATION",
    assignedProviderCodes: [],
    pendingReason,
    notifications: [],
  };
}

export async function allocateLead(
  leadId: string | mongoose.Types.ObjectId,
  options?: { simulateEmailFailure?: boolean }
): Promise<AllocationResult> {
  await ensureSeeded();

  const lead = await Lead.findById(leadId);
  if (!lead) {
    throw new Error(`Lead ${String(leadId)} not found`);
  }

  if (lead.status === "ASSIGNED") {
    const existing = await LeadAssignment.find({ leadId: lead._id }).lean();
    if (existing.length === LEADS_PER_ENQUIRY) {
      return {
        leadId: String(lead._id),
        status: "ASSIGNED",
        assignedProviderCodes: existing.map((a) => a.providerCode),
        pendingReason: null,
        notifications: existing.map((a) => ({
          assignmentId: String(a._id),
          providerCode: a.providerCode,
          status: a.notificationStatus === "SENT" ? "SENT" : "FAILED",
          error: a.notificationError,
        })),
      };
    }
  }

  const service = await Service.findOne({ code: lead.serviceCode }).lean();
  if (!service) {
    return markPending(
      lead._id as mongoose.Types.ObjectId,
      lead.serviceCode,
      `Service configuration missing for ${lead.serviceCode}`
    );
  }

  const reservedProviders: Array<{ provider: IProvider; isMandatory: boolean }> =
    [];
  const reservedIds: mongoose.Types.ObjectId[] = [];
  const pickedCodes = new Set<string>();

  try {
    for (const mandatoryCode of service.mandatoryProviderCodes) {
      const { provider, reason } = await reserveProviderSlot(mandatoryCode);
      if (!provider) {
        await rollbackProviderSlots(reservedIds);
        return markPending(
          lead._id as mongoose.Types.ObjectId,
          lead.serviceCode,
          reason || `Mandatory provider ${mandatoryCode} is unavailable`
        );
      }
      reservedProviders.push({ provider, isMandatory: true });
      reservedIds.push(provider._id as mongoose.Types.ObjectId);
      pickedCodes.add(provider.code);
    }

    const neededFromPool = LEADS_PER_ENQUIRY - reservedProviders.length;
    const pool = service.poolProviderCodes.filter((c) => !pickedCodes.has(c));

    if (neededFromPool > 0) {
      const beforeUpdate = await Service.findOneAndUpdate(
        { code: service.code },
        { $inc: { poolCursor: neededFromPool } },
        { new: false }
      );
      const startCursor = beforeUpdate?.poolCursor ?? 0;

      const selectedPool: IProvider[] = [];
      for (
        let i = 0;
        i < pool.length && selectedPool.length < neededFromPool;
        i++
      ) {
        const idx = (startCursor + i) % pool.length;
        const candidateCode = pool[idx];
        if (pickedCodes.has(candidateCode)) continue;

        const { provider } = await reserveProviderSlot(candidateCode);
        if (provider) {
          selectedPool.push(provider);
          reservedProviders.push({ provider, isMandatory: false });
          reservedIds.push(provider._id as mongoose.Types.ObjectId);
          pickedCodes.add(provider.code);
        }
      }

      if (selectedPool.length < neededFromPool) {
        await rollbackProviderSlots(reservedIds);
        return markPending(
          lead._id as mongoose.Types.ObjectId,
          lead.serviceCode,
          `Insufficient eligible pool providers for ${SERVICE_LABEL_MAP[lead.serviceCode]} (found ${selectedPool.length} of ${neededFromPool} required; others are inactive or at quota limit)`
        );
      }
    }

    const assignmentDocs = reservedProviders.map(({ provider, isMandatory }) => ({
      leadId: lead._id,
      providerId: provider._id,
      providerCode: provider.code,
      serviceCode: lead.serviceCode,
      isMandatory,
      notificationStatus: "PENDING" as const,
      notificationError: null,
      notificationAttempts: 0,
      lastNotificationAt: null,
    }));

    let createdAssignments: ILeadAssignment[];
    try {
      createdAssignments = await LeadAssignment.insertMany(assignmentDocs, {
        ordered: true,
      });
    } catch (insertErr) {
      await LeadAssignment.deleteMany({ leadId: lead._id });
      await rollbackProviderSlots(reservedIds);
      throw insertErr;
    }

    const assignedCodes = reservedProviders.map((r) => r.provider.code);
    await Lead.updateOne(
      { _id: lead._id },
      {
        $set: {
          status: "ASSIGNED",
          pendingReason: null,
          assignedProviderCodes: assignedCodes,
        },
        $inc: { allocationAttempts: 1 },
      }
    );

    const notifications: NotificationResult[] = [];
    for (let i = 0; i < createdAssignments.length; i++) {
      notifications.push(
        await deliverNotification(createdAssignments[i], {
          simulateFailure: Boolean(options?.simulateEmailFailure && i === 0),
        })
      );
    }

    await publishEvent(
      "LEAD_ASSIGNED",
      `${SERVICE_LABEL_MAP[lead.serviceCode]} lead assigned to ${assignedCodes.join(", ")}`
    );

    return {
      leadId: String(lead._id),
      status: "ASSIGNED",
      assignedProviderCodes: assignedCodes,
      pendingReason: null,
      notifications,
    };
  } catch (err) {
    await rollbackProviderSlots(reservedIds);
    const reason =
      err instanceof Error ? err.message : "Unexpected allocation error";
    await Lead.updateOne(
      { _id: lead._id },
      {
        $set: {
          status: "PENDING_ALLOCATION",
          pendingReason: `Allocation error: ${reason}`,
        },
        $inc: { allocationAttempts: 1 },
      }
    );
    throw err;
  }
}
