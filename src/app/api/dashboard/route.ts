import { NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/seed";
import { Lead, LeadAssignment, Provider, Service } from "@/lib/models";
import { getLatestEventVersion } from "@/lib/events";
import type { ServiceCode } from "@/lib/constants";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await ensureSeeded();

    const { searchParams } = new URL(request.url);
    const search = (searchParams.get("search") || "").trim();
    const serviceFilter = (searchParams.get("service") || "").trim();
    const providerFilter = (searchParams.get("provider") || "").trim();
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(
      50,
      Math.max(1, parseInt(searchParams.get("limit") || "10", 10) || 10)
    );

    const [services, providers, totalLeads, assignedLeads, pendingLeads, latestEvent] =
      await Promise.all([
        Service.find().sort({ code: 1 }).lean(),
        Provider.find().sort({ code: 1 }).lean(),
        Lead.countDocuments(),
        Lead.countDocuments({ status: "ASSIGNED" }),
        Lead.countDocuments({ status: "PENDING_ALLOCATION" }),
        getLatestEventVersion(),
      ]);

    const leadQuery: Record<string, unknown> = {};
    if (
      serviceFilter === "SERVICE_1" ||
      serviceFilter === "SERVICE_2" ||
      serviceFilter === "SERVICE_3"
    ) {
      leadQuery.serviceCode = serviceFilter as ServiceCode;
    }
    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      leadQuery.$or = [
        { customerName: regex },
        { mobile: regex },
        { city: regex },
        { description: regex },
      ];
    }

    const matchingLeadIds =
      Object.keys(leadQuery).length > 0
        ? (await Lead.find(leadQuery).select("_id").lean()).map((l) => l._id)
        : null;

    const providerSections = await Promise.all(
      providers
        .filter((p) => !providerFilter || p.code === providerFilter)
        .map(async (provider) => {
          const assignmentQuery: Record<string, unknown> = {
            providerCode: provider.code,
          };
          if (
            serviceFilter === "SERVICE_1" ||
            serviceFilter === "SERVICE_2" ||
            serviceFilter === "SERVICE_3"
          ) {
            assignmentQuery.serviceCode = serviceFilter;
          }
          if (matchingLeadIds !== null) {
            assignmentQuery.leadId = { $in: matchingLeadIds };
          }

          const [filteredCount, assignments] = await Promise.all([
            LeadAssignment.countDocuments(assignmentQuery),
            LeadAssignment.find(assignmentQuery)
              .sort({ createdAt: -1 })
              .skip((page - 1) * limit)
              .limit(limit)
              .populate("leadId")
              .lean(),
          ]);

          const leads = assignments
            .map((a) => {
              const leadDoc = a.leadId as unknown as {
                _id: unknown;
                customerName: string;
                mobile: string;
                city: string;
                serviceCode: ServiceCode;
                description: string;
                createdAt: Date;
              } | null;
              if (!leadDoc) return null;
              return {
                assignmentId: String(a._id),
                leadId: String(leadDoc._id),
                customerName: leadDoc.customerName,
                mobile: leadDoc.mobile,
                city: leadDoc.city,
                serviceCode: leadDoc.serviceCode,
                description: leadDoc.description,
                isMandatory: a.isMandatory,
                notificationStatus: a.notificationStatus,
                notificationError: a.notificationError,
                notificationAttempts: a.notificationAttempts,
                receivedAt: new Date(a.createdAt).toISOString(),
              };
            })
            .filter(Boolean);

          return {
            code: provider.code,
            name: provider.name,
            email: provider.email,
            services: provider.services,
            monthlyQuota: provider.monthlyQuota,
            leadsReceived: provider.leadsReceived,
            remainingQuota: Math.max(0, provider.monthlyQuota - provider.leadsReceived),
            isActive: provider.isActive,
            subscriptionStatus: provider.subscriptionStatus,
            filteredLeadCount: filteredCount,
            totalPages: Math.max(1, Math.ceil(filteredCount / limit)),
            leads,
          };
        })
    );

    const failedNotificationCount = await LeadAssignment.countDocuments({
      notificationStatus: "FAILED",
    });

    return NextResponse.json({
      ok: true,
      summary: {
        totalLeads,
        assignedLeads,
        pendingLeads,
        failedNotificationCount,
      },
      services: services.map((s) => ({
        code: s.code,
        name: s.name,
        description: s.description,
        mandatoryProviderCodes: s.mandatoryProviderCodes,
        poolProviderCodes: s.poolProviderCodes,
        poolCursor: s.poolCursor,
      })),
      providers: providerSections,
      pagination: { page, limit },
      eventVersion: latestEvent?.version ?? null,
      latestEvent,
    });
  } catch (err) {
    console.error("GET /api/dashboard error:", err);
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Failed to load dashboard.",
      },
      { status: 500 }
    );
  }
}
