export interface LeadRow {
  assignmentId: string;
  leadId: string;
  customerName: string;
  mobile: string;
  city: string;
  serviceCode: string;
  description: string;
  isMandatory: boolean;
  notificationStatus: "PENDING" | "SENT" | "FAILED";
  notificationError: string | null;
  notificationAttempts: number;
  receivedAt: string;
}

export interface ProviderSection {
  code: string;
  name: string;
  email: string;
  services: string[];
  monthlyQuota: number;
  leadsReceived: number;
  remainingQuota: number;
  isActive: boolean;
  subscriptionStatus: "ACTIVE" | "PENDING" | "EXPIRED";
  filteredLeadCount: number;
  totalPages: number;
  leads: LeadRow[];
}

export interface DashboardResponse {
  ok: boolean;
  summary: {
    totalLeads: number;
    assignedLeads: number;
    pendingLeads: number;
    failedNotificationCount: number;
  };
  providers: ProviderSection[];
  pagination: { page: number; limit: number };
  eventVersion: string | null;
  latestEvent: {
    version: string;
    type: string;
    summary: string;
    timestamp: string;
  } | null;
}

export const SERVICE_LABELS: Record<string, string> = {
  SERVICE_1: "Service 1",
  SERVICE_2: "Service 2",
  SERVICE_3: "Service 3",
};
