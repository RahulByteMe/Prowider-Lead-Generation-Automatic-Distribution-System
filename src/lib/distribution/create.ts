import type mongoose from "mongoose";
import { SERVICE_LABEL_MAP } from "../constants";
import { Lead, type ILead } from "../models";
import { ensureSeeded } from "../seed";
import { allocateLead } from "./allocate";
import { isDuplicateKeyError } from "./slots";
import type { CreateLeadInput, CreateLeadOutcome } from "./types";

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
