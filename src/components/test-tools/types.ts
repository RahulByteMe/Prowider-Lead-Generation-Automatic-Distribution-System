export interface OverviewData {
  services: Array<{
    code: string;
    name: string;
    mandatoryProviderCodes: string[];
    poolProviderCodes: string[];
    poolCursor: number;
  }>;
  providers: Array<{
    code: string;
    name: string;
    services: string[];
    monthlyQuota: number;
    leadsReceived: number;
    remainingQuota: number;
    isActive: boolean;
    subscriptionStatus: string;
  }>;
  pendingLeads: Array<{
    id: string;
    customerName: string;
    mobile: string;
    city: string;
    serviceCode: string;
    pendingReason: string | null;
    allocationAttempts: number;
    createdAt: string;
  }>;
  failedNotifications: Array<{
    assignmentId: string;
    providerCode: string;
    serviceCode: string;
    customerName: string;
    mobile: string;
    error: string | null;
    attempts: number;
  }>;
  payments: Array<{
    paymentId: string;
    providerCode: string;
    amount: number;
    currency: string;
    status: string;
    failureReason: string | null;
    createdAt: string;
  }>;
  webhookEvents: Array<{
    eventId: string;
    paymentId: string | null;
    providerCode: string | null;
    eventType: string;
    signatureValid: boolean;
    status: string;
    message: string;
    createdAt: string;
  }>;
}

export type RunActionFn = (
  title: string,
  url: string,
  options?: RequestInit
) => Promise<void>;
