import {
  LEADS_PER_ENQUIRY,
  SERVICE_LABEL_MAP,
  type ServiceCode,
} from "./constants";
import { publishEvent } from "./events";
import {
  Lead,
  LeadAssignment,
  Provider,
  Service,
  type ILead,
  type ILeadAssignment,
  type IProvider,
} from "./models";
import { ensureSeeded } from "./seed";
import type mongoose from "mongoose";

export interface CreateLeadInput {
  customerName: string;
  mobile: string;
  city: string;
  serviceCode: ServiceCode;
  description: string;
  simulateEmailFailure?: boolean;
}

export interface NotificationResult {
  assignmentId: string;
  providerCode: string;
  status: "SENT" | "FAILED";
  error: string | null;
}

export interface AllocationResult {
  leadId: string;
  status: "ASSIGNED" | "PENDING_ALLOCATION";
  assignedProviderCodes: string[];
  pendingReason: string | null;
  notifications: NotificationResult[];
}

export interface CreateLeadOutcome {
  ok: boolean;
  duplicate?: boolean;
  error?: string;
  lead?: {
    id: string;
    customerName: string;
    mobile: string;
    city: string;
    serviceCode: ServiceCode;
    description: string;
    status: "ASSIGNED" | "PENDING_ALLOCATION";
    pendingReason: string | null;
    assignedProviderCodes: string[];
    createdAt: string;
  };
  notifications?: NotificationResult[];
}

export function isDuplicateKeyError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const code = (err as { code?: number }).code;
  return code === 11000;
}

async function reserveProviderSlot(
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

async function rollbackProviderSlots(providerIds: mongoose.Types.ObjectId[]): Promise<void> {
  if (providerIds.length === 0) return;
  await Provider.updateMany(
    { _id: { $in: providerIds }, leadsReceived: { $gt: 0 } },
    { $inc: { leadsReceived: -1 } }
  );
}

export async function deliverNotification(
  assignment: ILeadAssignment,
  options?: { simulateFailure?: boolean }
): Promise<NotificationResult> {
  const shouldFail = Boolean(options?.simulateFailure);
  const attempts = (assignment.notificationAttempts ?? 0) + 1;

  if (shouldFail) {
    const errorMsg = `Simulated SMTP delivery failure for ${assignment.providerCode} (attempt ${attempts})`;
    await LeadAssignment.updateOne(
      { _id: assignment._id },
      {
        $set: {
          notificationStatus: "FAILED",
          notificationError: errorMsg,
          notificationAttempts: attempts,
          lastNotificationAt: new Date(),
        },
      }
    );
    return {
      assignmentId: String(assignment._id),
      providerCode: assignment.providerCode,
      status: "FAILED",
      error: errorMsg,
    };
  }

  await LeadAssignment.updateOne(
    { _id: assignment._id },
    {
      $set: {
        notificationStatus: "SENT",
        notificationError: null,
        notificationAttempts: attempts,
        lastNotificationAt: new Date(),
      },
    }
  );
  return {
    assignmentId: String(assignment._id),
    providerCode: assignment.providerCode,
    status: "SENT",
    error: null,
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
    const reason = `Service configuration missing for ${lead.serviceCode}`;
    await Lead.updateOne(
      { _id: lead._id },
      {
        $set: { status: "PENDING_ALLOCATION", pendingReason: reason },
        $inc: { allocationAttempts: 1 },
      }
    );
    return {
      leadId: String(lead._id),
      status: "PENDING_ALLOCATION",
      assignedProviderCodes: [],
      pendingReason: reason,
      notifications: [],
    };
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
        const pendingReason =
          reason || `Mandatory provider ${mandatoryCode} is unavailable`;
        await Lead.updateOne(
          { _id: lead._id },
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
          `Lead for ${SERVICE_LABEL_MAP[lead.serviceCode]} pending: ${pendingReason}`
        );
        return {
          leadId: String(lead._id),
          status: "PENDING_ALLOCATION",
          assignedProviderCodes: [],
          pendingReason,
          notifications: [],
        };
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
      for (let i = 0; i < pool.length && selectedPool.length < neededFromPool; i++) {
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
        const pendingReason = `Insufficient eligible pool providers for ${SERVICE_LABEL_MAP[lead.serviceCode]} (found ${selectedPool.length} of ${neededFromPool} required; others are inactive or at quota limit)`;
        await Lead.updateOne(
          { _id: lead._id },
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
          `Lead for ${SERVICE_LABEL_MAP[lead.serviceCode]} pending: ${pendingReason}`
        );
        return {
          leadId: String(lead._id),
          status: "PENDING_ALLOCATION",
          assignedProviderCodes: [],
          pendingReason,
          notifications: [],
        };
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

      const result = await deliverNotification(createdAssignments[i], {
        simulateFailure: Boolean(options?.simulateEmailFailure && i === 0),
      });
      notifications.push(result);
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

export async function createAndDistributeLead(
  input: CreateLeadInput
): Promise<CreateLeadOutcome> {
  await ensureSeeded();

  let lead: ILead;
  try {
    lead = await Lead.create({
      customerName: input.customerName.trim(),
      mobile: input.mobile.trim(),
      city: input.city.trim(),
      serviceCode: input.serviceCode,
      description: input.description.trim(),
      status: "PENDING_ALLOCATION",
      pendingReason: "Allocation in progress",
      assignedProviderCodes: [],
      allocationAttempts: 0,
    });
  } catch (err) {
    if (isDuplicateKeyError(err)) {
      return {
        ok: false,
        duplicate: true,
        error: `An enquiry for ${SERVICE_LABEL_MAP[input.serviceCode]} has already been submitted with mobile number ${input.mobile}.`,
      };
    }
    throw err;
  }

  const allocation = await allocateLead(lead._id as mongoose.Types.ObjectId, {
    simulateEmailFailure: input.simulateEmailFailure,
  });

  const refreshed = await Lead.findById(lead._id).lean();
  return {
    ok: true,
    lead: {
      id: String(lead._id),
      customerName: refreshed?.customerName ?? lead.customerName,
      mobile: refreshed?.mobile ?? lead.mobile,
      city: refreshed?.city ?? lead.city,
      serviceCode: refreshed?.serviceCode ?? lead.serviceCode,
      description: refreshed?.description ?? lead.description,
      status: allocation.status,
      pendingReason: allocation.pendingReason,
      assignedProviderCodes: allocation.assignedProviderCodes,
      createdAt: (refreshed?.createdAt ?? lead.createdAt).toISOString(),
    },
    notifications: allocation.notifications,
  };
}

export async function retryFailedNotifications(
  assignmentId?: string
): Promise<{ retried: number; succeeded: number; results: NotificationResult[] }> {
  await ensureSeeded();

  const query = assignmentId
    ? { _id: assignmentId, notificationStatus: "FAILED" }
    : { notificationStatus: "FAILED" };

  const failedAssignments = await LeadAssignment.find(query);
  const results: NotificationResult[] = [];
  let succeeded = 0;

  for (const assignment of failedAssignments) {
    const res = await deliverNotification(assignment, { simulateFailure: false });
    results.push(res);
    if (res.status === "SENT") succeeded++;
  }

  if (failedAssignments.length > 0) {
    await publishEvent(
      "NOTIFICATION_RETRIED",
      `Retried ${failedAssignments.length} failed notification(s): ${succeeded} sent`
    );
  }

  return { retried: failedAssignments.length, succeeded, results };
}
