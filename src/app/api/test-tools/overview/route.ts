import { NextResponse } from "next/server";
import { isTestToolsAuthorized } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import {
  Lead,
  LeadAssignment,
  Provider,
  Service,
  SubscriptionPayment,
  WebhookEvent,
} from "@/lib/models";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isTestToolsAuthorized())) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized. Unlock /test-tools first." },
      { status: 401 }
    );
  }

  await ensureSeeded();

  const [
    services,
    providers,
    pendingLeads,
    failedNotifications,
    payments,
    webhookEvents,
  ] = await Promise.all([
    Service.find().sort({ code: 1 }).lean(),
    Provider.find().sort({ code: 1 }).lean(),
    Lead.find({ status: "PENDING_ALLOCATION" })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean(),
    LeadAssignment.find({ notificationStatus: "FAILED" })
      .sort({ createdAt: -1 })
      .limit(50)
      .populate("leadId")
      .lean(),
    SubscriptionPayment.find().sort({ createdAt: -1 }).limit(30).lean(),
    WebhookEvent.find().sort({ createdAt: -1 }).limit(40).lean(),
  ]);

  return NextResponse.json({
    ok: true,
    services: services.map((s) => ({
      code: s.code,
      name: s.name,
      mandatoryProviderCodes: s.mandatoryProviderCodes,
      poolProviderCodes: s.poolProviderCodes,
      poolCursor: s.poolCursor,
    })),
    providers: providers.map((p) => ({
      code: p.code,
      name: p.name,
      services: p.services,
      monthlyQuota: p.monthlyQuota,
      leadsReceived: p.leadsReceived,
      remainingQuota: Math.max(0, p.monthlyQuota - p.leadsReceived),
      isActive: p.isActive,
      subscriptionStatus: p.subscriptionStatus,
      lastQuotaResetAt: p.lastQuotaResetAt
        ? new Date(p.lastQuotaResetAt).toISOString()
        : null,
    })),
    pendingLeads: pendingLeads.map((l) => ({
      id: String(l._id),
      customerName: l.customerName,
      mobile: l.mobile,
      city: l.city,
      serviceCode: l.serviceCode,
      description: l.description,
      pendingReason: l.pendingReason,
      allocationAttempts: l.allocationAttempts,
      createdAt: new Date(l.createdAt).toISOString(),
    })),
    failedNotifications: failedNotifications.map((a) => {
      const lead = a.leadId as unknown as {
        customerName?: string;
        mobile?: string;
        serviceCode?: string;
      } | null;
      return {
        assignmentId: String(a._id),
        providerCode: a.providerCode,
        serviceCode: a.serviceCode,
        customerName: lead?.customerName ?? "Unknown",
        mobile: lead?.mobile ?? "",
        error: a.notificationError,
        attempts: a.notificationAttempts,
        lastAttemptAt: a.lastNotificationAt
          ? new Date(a.lastNotificationAt).toISOString()
          : null,
      };
    }),
    payments: payments.map((p) => ({
      paymentId: p.paymentId,
      providerCode: p.providerCode,
      amount: p.amount,
      currency: p.currency,
      status: p.status,
      failureReason: p.failureReason,
      createdAt: new Date(p.createdAt).toISOString(),
    })),
    webhookEvents: webhookEvents.map((e) => ({
      eventId: e.eventId,
      paymentId: e.paymentId,
      providerCode: e.providerCode,
      eventType: e.eventType,
      signatureValid: e.signatureValid,
      status: e.status,
      message: e.message,
      createdAt: new Date(e.createdAt).toISOString(),
    })),
  });
}
