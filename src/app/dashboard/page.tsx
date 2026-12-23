"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Search,
  RefreshCw,
  Radio,
  AlertCircle,
  CheckCircle2,
  MailWarning,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

interface LeadRow {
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

interface ProviderSection {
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

interface DashboardResponse {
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

const SERVICE_LABELS: Record<string, string> = {
  SERVICE_1: "Service 1",
  SERVICE_2: "Service 2",
  SERVICE_3: "Service 3",
};

export default function DashboardPage() {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [serviceFilter, setServiceFilter] = useState("");
  const [page, setPage] = useState(1);
  const limit = 5;

  const [sseConnected, setSseConnected] = useState(false);
  const [liveToast, setLiveToast] = useState<string | null>(null);
  const lastVersionRef = useRef<string | null>(null);

  const fetchDashboard = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!opts?.silent) setLoading(true);
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: String(limit),
        });
        if (search.trim()) params.set("search", search.trim());
        if (serviceFilter) params.set("service", serviceFilter);

        const res = await fetch(`/api/dashboard?${params.toString()}`, {
          cache: "no-store",
        });
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error || "Failed to load dashboard");
        }
        setData(json);
        lastVersionRef.current = json.eventVersion;
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error loading dashboard");
      } finally {
        if (!opts?.silent) setLoading(false);
      }
    },
    [page, limit, search, serviceFilter]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchDashboard();
    }, 150);
    return () => clearTimeout(timer);
  }, [fetchDashboard]);

  useEffect(() => {
    const showToast = (msg: string) => {
      setLiveToast(msg);
      setTimeout(() => {
        setLiveToast((prev) => (prev === msg ? null : prev));
      }, 4500);
    };

    let es: EventSource | null = null;
    try {
      es = new EventSource("/api/events");
      es.addEventListener("connected", () => setSseConnected(true));
      es.addEventListener("update", (event) => {
        try {
          const payload = JSON.parse((event as MessageEvent).data);
          if (payload.version && payload.version !== lastVersionRef.current) {
            lastVersionRef.current = payload.version;
            if (payload.summary) showToast(payload.summary);
            fetchDashboard({ silent: true });
          }
        } catch {
          fetchDashboard({ silent: true });
        }
      });
      es.onerror = () => {
        setSseConnected(false);
      };
    } catch {
      setSseConnected(false);
    }

    const pollInterval = setInterval(async () => {
      try {
        const res = await fetch("/api/events/version", { cache: "no-store" });
        const json = await res.json();
        if (json.ok && json.version && json.version !== lastVersionRef.current) {
          lastVersionRef.current = json.version;
          if (json.latestEvent?.summary) showToast(json.latestEvent.summary);
          fetchDashboard({ silent: true });
        }
      } catch {
      }
    }, 3000);

    return () => {
      if (es) es.close();
      clearInterval(pollInterval);
    };
  }, [fetchDashboard]);

  const maxTotalPages = Math.max(
    1,
    ...(data?.providers.map((p) => p.totalPages) ?? [1])
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Provider Dashboard
          </h1>
          <p className="text-sm text-slate-600">
            All 8 providers with live quotas, lead assignments, and automatic updates.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
              sseConnected
                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                : "bg-slate-100 text-slate-600 border border-slate-200"
            }`}
          >
            <Radio
              className={`h-3.5 w-3.5 ${
                sseConnected ? "animate-pulse text-emerald-600" : "text-slate-400"
              }`}
            />
            {sseConnected ? "Live (SSE)" : "Auto-sync (3s)"}
          </span>
          <button
            type="button"
            onClick={() => fetchDashboard()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {liveToast && (
        <div className="flex items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs font-medium text-indigo-800">
          <CheckCircle2 className="h-4 w-4 text-indigo-600 shrink-0" />
          <span>Live update: {liveToast}</span>
        </div>
      )}

      {data && (
        <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Total Leads", value: data.summary.totalLeads, color: "text-slate-900" },
            {
              label: "Assigned Leads",
              value: data.summary.assignedLeads,
              color: "text-emerald-700",
            },
            {
              label: "Pending Allocation",
              value: data.summary.pendingLeads,
              color: data.summary.pendingLeads > 0 ? "text-amber-700" : "text-slate-900",
            },
            {
              label: "Failed Notifications",
              value: data.summary.failedNotificationCount,
              color:
                data.summary.failedNotificationCount > 0
                  ? "text-red-700"
                  : "text-slate-900",
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3"
            >
              <p className="text-xs font-medium text-slate-500">{stat.label}</p>
              <p className={`text-2xl font-bold mt-0.5 ${stat.color}`}>
                {stat.value}
              </p>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, mobile, city..."
              className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <select
            value={serviceFilter}
            onChange={(e) => {
              setServiceFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="">All Services</option>
            <option value="SERVICE_1">Service 1</option>
            <option value="SERVICE_2">Service 2</option>
            <option value="SERVICE_3">Service 3</option>
          </select>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-600">
          <span>
            Page <strong>{page}</strong> of <strong>{maxTotalPages}</strong> ({limit} leads/provider)
          </span>
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded border border-slate-300 p-1 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            aria-label="Previous page"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled={page >= maxTotalPages}
            onClick={() => setPage((p) => Math.min(maxTotalPages, p + 1))}
            className="rounded border border-slate-300 p-1 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            aria-label="Next page"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <AlertCircle className="h-5 w-5 text-red-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading && !data ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading provider dashboards from database...
        </div>
      ) : (
        <div className="space-y-4">
          {data?.providers.map((provider) => {
            const pct =
              provider.monthlyQuota > 0
                ? Math.min(100, Math.round((provider.leadsReceived / provider.monthlyQuota) * 100))
                : 100;
            const exhausted = provider.remainingQuota === 0;

            return (
              <section
                key={provider.code}
                className="rounded-xl border border-slate-200 bg-white overflow-hidden"
              >
                <div className="flex flex-col gap-3 border-b border-slate-200 bg-slate-50/70 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold text-slate-900">
                        {provider.name}
                      </h2>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                          provider.isActive
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-red-100 text-red-800"
                        }`}
                      >
                        {provider.isActive ? "Active" : "Inactive"}
                      </span>
                      <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                        Sub: {provider.subscriptionStatus}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs text-slate-500">Services:</span>
                      {provider.services.map((svc) => (
                        <span
                          key={svc}
                          className="rounded bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700"
                        >
                          {SERVICE_LABELS[svc] ?? svc}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-5 text-xs">
                    <div>
                      <span className="text-slate-500">Quota</span>
                      <p className="text-sm font-semibold text-slate-900">
                        {provider.monthlyQuota}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Received</span>
                      <p className="text-sm font-semibold text-indigo-700">
                        {provider.leadsReceived}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Remaining</span>
                      <p
                        className={`text-sm font-semibold ${
                          exhausted ? "text-red-600" : "text-emerald-700"
                        }`}
                      >
                        {provider.remainingQuota}
                      </p>
                    </div>
                    <div className="w-32">
                      <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                        <span>Usage</span>
                        <span>{pct}%</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${
                            exhausted
                              ? "bg-red-500"
                              : pct >= 70
                              ? "bg-amber-500"
                              : "bg-indigo-600"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {provider.leads.length === 0 ? (
                  <div className="px-5 py-6 text-center text-xs text-slate-400">
                    No leads matching current filters.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-white text-[11px] uppercase text-slate-500 border-b border-slate-100">
                        <tr>
                          <th className="px-5 py-2.5">Customer</th>
                          <th className="px-4 py-2.5">Mobile</th>
                          <th className="px-4 py-2.5">City</th>
                          <th className="px-4 py-2.5">Service</th>
                          <th className="px-4 py-2.5">Description</th>
                          <th className="px-4 py-2.5">Notification</th>
                          <th className="px-5 py-2.5 text-right">Received</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {provider.leads.map((lead) => (
                          <tr key={lead.assignmentId} className="hover:bg-slate-50/70">
                            <td className="px-5 py-2.5 font-medium text-slate-900 whitespace-nowrap">
                              {lead.customerName}
                              {lead.isMandatory && (
                                <span
                                  title="Mandatory allocation"
                                  className="ml-1.5 rounded bg-slate-100 px-1 py-0.5 text-[10px] font-medium text-slate-600"
                                >
                                  M
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-2.5 font-mono text-slate-700 whitespace-nowrap">
                              {lead.mobile}
                            </td>
                            <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">
                              {lead.city}
                            </td>
                            <td className="px-4 py-2.5 whitespace-nowrap">
                              <span className="rounded bg-indigo-50 px-2 py-0.5 font-medium text-indigo-700">
                                {SERVICE_LABELS[lead.serviceCode] ?? lead.serviceCode}
                              </span>
                            </td>
                            <td className="px-4 py-2.5 text-slate-600 max-w-xs truncate">
                              {lead.description}
                            </td>
                            <td className="px-4 py-2.5 whitespace-nowrap">
                              {lead.notificationStatus === "SENT" ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                                  Sent
                                </span>
                              ) : lead.notificationStatus === "FAILED" ? (
                                <span
                                  title={lead.notificationError || "Email failed"}
                                  className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-medium text-red-700"
                                >
                                  <MailWarning className="h-3 w-3" />
                                  Failed ({lead.notificationAttempts})
                                </span>
                              ) : (
                                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
                                  Pending
                                </span>
                              )}
                            </td>
                            <td className="px-5 py-2.5 text-right text-slate-500 whitespace-nowrap">
                              {new Date(lead.receivedAt).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
