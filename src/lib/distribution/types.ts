import type { ServiceCode } from "../constants";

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
