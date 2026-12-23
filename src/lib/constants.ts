export type ServiceCode = "SERVICE_1" | "SERVICE_2" | "SERVICE_3";

export interface ServiceSeed {
  code: ServiceCode;
  name: string;
  description: string;
  mandatoryProviderCodes: string[];
  poolProviderCodes: string[];
}

export interface ProviderSeed {
  code: string;
  name: string;
  email: string;
  services: ServiceCode[];
  monthlyQuota: number;
}

export const MONTHLY_DEFAULT_QUOTA = 10;
export const LEADS_PER_ENQUIRY = 3;

export const INITIAL_SERVICES: ServiceSeed[] = [
  {
    code: "SERVICE_1",
    name: "Service 1",
    description: "Mandatory: Provider 1. Pool (2 selected via rotation): Providers 2, 3, 4.",
    mandatoryProviderCodes: ["P1"],
    poolProviderCodes: ["P2", "P3", "P4"],
  },
  {
    code: "SERVICE_2",
    name: "Service 2",
    description: "Mandatory: Provider 5. Pool (2 selected via rotation): Providers 6, 7, 8.",
    mandatoryProviderCodes: ["P5"],
    poolProviderCodes: ["P6", "P7", "P8"],
  },
  {
    code: "SERVICE_3",
    name: "Service 3",
    description:
      "Mandatory: Providers 1 & 4. Pool (1 selected via rotation): Providers 2, 3, 5, 6, 7, 8.",
    mandatoryProviderCodes: ["P1", "P4"],
    poolProviderCodes: ["P2", "P3", "P5", "P6", "P7", "P8"],
  },
];

export const INITIAL_PROVIDERS: ProviderSeed[] = [
  {
    code: "P1",
    name: "Provider 1",
    email: "provider1@prowider.local",
    services: ["SERVICE_1", "SERVICE_3"],
    monthlyQuota: MONTHLY_DEFAULT_QUOTA,
  },
  {
    code: "P2",
    name: "Provider 2",
    email: "provider2@prowider.local",
    services: ["SERVICE_1", "SERVICE_3"],
    monthlyQuota: MONTHLY_DEFAULT_QUOTA,
  },
  {
    code: "P3",
    name: "Provider 3",
    email: "provider3@prowider.local",
    services: ["SERVICE_1", "SERVICE_3"],
    monthlyQuota: MONTHLY_DEFAULT_QUOTA,
  },
  {
    code: "P4",
    name: "Provider 4",
    email: "provider4@prowider.local",
    services: ["SERVICE_1", "SERVICE_3"],
    monthlyQuota: MONTHLY_DEFAULT_QUOTA,
  },
  {
    code: "P5",
    name: "Provider 5",
    email: "provider5@prowider.local",
    services: ["SERVICE_2", "SERVICE_3"],
    monthlyQuota: MONTHLY_DEFAULT_QUOTA,
  },
  {
    code: "P6",
    name: "Provider 6",
    email: "provider6@prowider.local",
    services: ["SERVICE_2", "SERVICE_3"],
    monthlyQuota: MONTHLY_DEFAULT_QUOTA,
  },
  {
    code: "P7",
    name: "Provider 7",
    email: "provider7@prowider.local",
    services: ["SERVICE_2", "SERVICE_3"],
    monthlyQuota: MONTHLY_DEFAULT_QUOTA,
  },
  {
    code: "P8",
    name: "Provider 8",
    email: "provider8@prowider.local",
    services: ["SERVICE_2", "SERVICE_3"],
    monthlyQuota: MONTHLY_DEFAULT_QUOTA,
  },
];

export const SERVICE_LABEL_MAP: Record<ServiceCode, string> = {
  SERVICE_1: "Service 1",
  SERVICE_2: "Service 2",
  SERVICE_3: "Service 3",
};

export function getCurrentMonthKey(): string {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

export function normalizeMobile(input: string): string {
  return input.replace(/\D/g, "");
}
