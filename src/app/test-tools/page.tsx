"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { AuthGate } from "@/components/test-tools/AuthGate";
import { FailedNotificationsCard } from "@/components/test-tools/FailedNotificationsCard";
import { LeadGeneratorCard } from "@/components/test-tools/LeadGeneratorCard";
import { PendingLeadsCard } from "@/components/test-tools/PendingLeadsCard";
import { ProviderQuotasTable } from "@/components/test-tools/ProviderQuotasTable";
import { WebhookHistoryTable } from "@/components/test-tools/WebhookHistoryTable";
import { WebhookSimulatorCard } from "@/components/test-tools/WebhookSimulatorCard";
import type { OverviewData } from "@/components/test-tools/types";

export default function TestToolsPage() {
  const [authChecked, setAuthChecked] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [busy, setBusy] = useState(false);
  const [lastResult, setLastResult] = useState<{
    title: string;
    ok: boolean;
    data: unknown;
  } | null>(null);

  const loadOverview = useCallback(async () => {
    const res = await fetch("/api/test-tools/overview", { cache: "no-store" });
    if (res.status === 401) {
      setAuthorized(false);
      return;
    }
    const json = await res.json();
    if (json.ok) setOverview(json);
  }, []);

  useEffect(() => {
    fetch("/api/test-tools/auth", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        setAuthorized(Boolean(json.authorized));
        if (json.authorized) loadOverview();
      })
      .finally(() => setAuthChecked(true));
  }, [loadOverview]);

  async function handleLock() {
    await fetch("/api/test-tools/auth", { method: "DELETE" });
    setAuthorized(false);
    setOverview(null);
    setLastResult(null);
  }

  async function runAction(
    title: string,
    url: string,
    options?: RequestInit
  ) {
    setBusy(true);
    try {
      const res = await fetch(url, {
        headers: { "Content-Type": "application/json" },
        ...options,
      });
      const json = await res.json();
      setLastResult({ title, ok: res.ok && json.ok !== false, data: json });
      await loadOverview();
    } catch (err) {
      setLastResult({
        title,
        ok: false,
        data: { error: err instanceof Error ? err.message : "Network error" },
      });
    } finally {
      setBusy(false);
    }
  }

  if (!authChecked) {
    return (
      <div className="p-10 text-center text-sm text-slate-500">
        Checking access...
      </div>
    );
  }

  if (!authorized) {
    return (
      <AuthGate
        onAuthorized={async () => {
          setAuthorized(true);
          await loadOverview();
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Test Tools Panel
          </h1>
          <p className="text-sm text-slate-600">
            Simulate concurrent leads, payment webhooks, inactive providers, and notification retries without Postman.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => loadOverview()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (
                window.confirm(
                  "Reset database? This clears all leads, payments, and webhook logs and resets quotas to 10."
                )
              ) {
                runAction("Reset Database", "/api/test-tools/reset", {
                  method: "POST",
                });
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Reset DB
          </button>
          <button
            type="button"
            onClick={handleLock}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Lock className="h-3.5 w-3.5" />
            Lock
          </button>
        </div>
      </div>

      {lastResult && (
        <div
          className={`rounded-xl border p-4 space-y-2 ${
            lastResult.ok
              ? "border-emerald-200 bg-emerald-50"
              : "border-amber-200 bg-amber-50"
          }`}
        >
          <div className="flex items-center gap-2 text-sm font-semibold">
            {lastResult.ok ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-amber-600" />
            )}
            <span className={lastResult.ok ? "text-emerald-900" : "text-amber-900"}>
              {lastResult.title}
            </span>
          </div>
          <pre className="max-h-56 overflow-auto rounded-lg bg-slate-900 p-3 text-[11px] text-slate-100">
            {JSON.stringify(lastResult.data, null, 2)}
          </pre>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <LeadGeneratorCard
          services={overview?.services}
          busy={busy}
          runAction={runAction}
        />
        <WebhookSimulatorCard
          providers={overview?.providers}
          busy={busy}
          runAction={runAction}
        />
      </div>

      {overview && (
        <>
          <ProviderQuotasTable
            providers={overview.providers}
            busy={busy}
            runAction={runAction}
          />
          <div className="grid gap-4 lg:grid-cols-2">
            <PendingLeadsCard
              pendingLeads={overview.pendingLeads}
              busy={busy}
              runAction={runAction}
            />
            <FailedNotificationsCard
              failedNotifications={overview.failedNotifications}
              busy={busy}
              runAction={runAction}
            />
          </div>
          <WebhookHistoryTable webhookEvents={overview.webhookEvents} />
        </>
      )}
    </div>
  );
}
