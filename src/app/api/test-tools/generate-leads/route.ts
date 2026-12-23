import { NextResponse } from "next/server";
import { isTestToolsAuthorized } from "@/lib/auth";
import { createAndDistributeLead } from "@/lib/distribution";
import type { ServiceCode } from "@/lib/constants";

export const dynamic = "force-dynamic";

const SAMPLE_CITIES = [
  "Mumbai",
  "Delhi",
  "Bengaluru",
  "Pune",
  "Hyderabad",
  "Chennai",
  "Jaipur",
  "Ahmedabad",
];

const SAMPLE_NAMES = [
  "Aarav Sharma",
  "Priya Nair",
  "Rohan Verma",
  "Sneha Patel",
  "Vikram Singh",
  "Ananya Iyer",
  "Karan Mehta",
  "Meera Joshi",
  "Aditya Rao",
  "Neha Gupta",
];

function randomMobile(): string {
  const prefix = ["9", "8", "7"][Math.floor(Math.random() * 3)];
  let rest = "";
  for (let i = 0; i < 9; i++) {
    rest += Math.floor(Math.random() * 10).toString();
  }
  return prefix + rest;
}

export async function POST(request: Request) {
  if (!(await isTestToolsAuthorized())) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized. Unlock /test-tools first." },
      { status: 401 }
    );
  }

  let body: {
    count?: number;
    serviceCode?: ServiceCode | "MIXED";
    simulateEmailFailure?: boolean;
  } = {};
  try {
    body = await request.json();
  } catch {
  }

  const count = Math.min(25, Math.max(1, Number(body.count) || 1));
  const serviceOption = body.serviceCode || "MIXED";
  const simulateEmailFailure = Boolean(body.simulateEmailFailure);
  const serviceCycle: ServiceCode[] = ["SERVICE_1", "SERVICE_2", "SERVICE_3"];
  const batchTag = Date.now().toString(36).slice(-4);

  const tasks = Array.from({ length: count }, (_, idx) => {
    const svc: ServiceCode =
      serviceOption === "MIXED"
        ? serviceCycle[idx % serviceCycle.length]
        : serviceOption;
    const name = `${SAMPLE_NAMES[idx % SAMPLE_NAMES.length]} #${batchTag}-${idx + 1}`;
    const city = SAMPLE_CITIES[idx % SAMPLE_CITIES.length];
    const mobile = randomMobile();

    return createAndDistributeLead({
      customerName: name,
      mobile,
      city,
      serviceCode: svc,
      description: `Automated concurrency test lead (${svc}) #${idx + 1} in batch ${batchTag}.`,
      simulateEmailFailure,
    });
  });

  const startedAt = Date.now();
  const settled = await Promise.allSettled(tasks);
  const durationMs = Date.now() - startedAt;

  let assignedCount = 0;
  let pendingCount = 0;
  let duplicateCount = 0;
  let errorCount = 0;
  let failedNotifications = 0;
  const details: Array<Record<string, unknown>> = [];

  for (const r of settled) {
    if (r.status === "fulfilled") {
      const outcome = r.value;
      if (outcome.duplicate) {
        duplicateCount++;
        details.push({ status: "DUPLICATE", error: outcome.error });
      } else if (outcome.lead) {
        if (outcome.lead.status === "ASSIGNED") assignedCount++;
        else pendingCount++;
        const failed = (outcome.notifications || []).filter(
          (n) => n.status === "FAILED"
        ).length;
        failedNotifications += failed;
        details.push({
          leadId: outcome.lead.id,
          serviceCode: outcome.lead.serviceCode,
          mobile: outcome.lead.mobile,
          status: outcome.lead.status,
          assignedProviders: outcome.lead.assignedProviderCodes,
          pendingReason: outcome.lead.pendingReason,
          failedNotifications: failed,
        });
      }
    } else {
      errorCount++;
      details.push({
        status: "ERROR",
        error: r.reason instanceof Error ? r.reason.message : String(r.reason),
      });
    }
  }

  return NextResponse.json({
    ok: true,
    requested: count,
    durationMs,
    summary: {
      assignedCount,
      pendingCount,
      duplicateCount,
      errorCount,
      failedNotifications,
    },
    details,
  });
}
