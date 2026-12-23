"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Radio, RefreshCw } from "lucide-react";
import { DashboardFilters } from "@/components/dashboard/DashboardFilters";
import { DashboardStats } from "@/components/dashboard/DashboardStats";
import { ProviderCard } from "@/components/dashboard/ProviderCard";
import type { DashboardResponse } from "@/components/dashboard/types";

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
        if (!res.ok) throw new Error(json.error || "Failed to load dashboard");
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
    const timer = setTimeout(() => fetchDashboard(), 150);
    return () => clearTimeout(timer);
  }, [fetchDashboard]);

  useEffect(() => {
    const showToast = (msg: string) => {
      setLiveToast(msg);
      setTimeout(() => setLiveToast((prev) => (prev === msg ? null : prev)), 4500);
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
      es.onerror = () => setSseConnected(false);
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

      {data && <DashboardStats summary={data.summary} />}

      <DashboardFilters
        search={search}
        serviceFilter={serviceFilter}
        page={page}
        maxTotalPages={maxTotalPages}
        limit={limit}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        onServiceChange={(val) => {
          setServiceFilter(val);
          setPage(1);
        }}
        onPageChange={setPage}
      />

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
          {data?.providers.map((provider) => (
            <ProviderCard key={provider.code} provider={provider} />
          ))}
        </div>
      )}
    </div>
  );
}
