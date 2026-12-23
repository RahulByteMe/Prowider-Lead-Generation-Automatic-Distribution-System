"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  Lock,
  Unlock,
  Zap,
  Webhook,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  MailWarning,
  RotateCcw,
  Trash2,
} from "lucide-react";

interface OverviewData {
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

export default function TestToolsPage() {
  const [authChecked, setAuthChecked] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [accessKey, setAccessKey] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);

  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [busy, setBusy] = useState(false);
  const [lastResult, setLastResult] = useState<{
    title: string;
    ok: boolean;
    data: unknown;
  } | null>(null);

  const [leadService, setLeadService] = useState("MIXED");
  const [simulateEmailFailure, setSimulateEmailFailure] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState("P1");

  const loadOverview = useCallback(async () => {
    const res = await fetch("/api/test-tools/overview", { cache: "no-store" });
    if (res.status === 401) {
      setAuthorized(false);
      return;
    }
    const json = await res.json();
    if (json.ok) {
      setOverview(json);
    }
  }, []);

  useEffect(() => {
    fetch("/api/test-tools/auth", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        setAuthorized(Boolean(json.authorized));
        if (json.authorized) {
          loadOverview();
        }
      })
      .finally(() => setAuthChecked(true));
  }, [loadOverview]);

  async function handleUnlock(e: FormEvent) {
    e.preventDefault();
    setAuthError(null);
    const res = await fetch("/api/test-tools/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: accessKey }),
    });
    const json = await res.json();
    if (!res.ok) {
      setAuthError(json.error || "Invalid access key.");
      return;
    }
    setAuthorized(true);
    setAccessKey("");
    await loadOverview();
  }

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
      setLastResult({
        title,
        ok: res.ok && json.ok !== false,
        data: json,
      });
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
      <div className="mx-auto max-w-md py-12">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white">
              <Lock className="h-4 w-4" />
            </span>
            <div>
              <h1 className="text-lg font-semibold text-slate-900">
                Protected Test Tools
              </h1>
              <p className="text-xs text-slate-500">
                Enter the{" "}
                <code className="rounded bg-slate-100 px-1 py-0.5">
                  TEST_TOOLS_KEY
                </code>{" "}
                to access admin &amp; webhook testing actions.
              </p>
            </div>
          </div>

          {authError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {authError}
            </div>
          )}

          <form onSubmit={handleUnlock} className="space-y-3">
            <input
              type="password"
              required
              value={accessKey}
              onChange={(e) => setAccessKey(e.target.value)}
              placeholder="Access key (see README)"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 cursor-pointer"
            >
              <Unlock className="h-4 w-4" />
              Unlock Test Tools
            </button>
          </form>
        </div>
      </div>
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
            Simulate concurrent leads, payment webhooks, inactive providers, and
            notification retries without Postman.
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
            <span
              className={
                lastResult.ok ? "text-emerald-900" : "text-amber-900"
              }
            >
              {lastResult.title}
            </span>
          </div>
          <pre className="max-h-56 overflow-auto rounded-lg bg-slate-900 p-3 text-[11px] text-slate-100">
            {JSON.stringify(lastResult.data, null, 2)}
          </pre>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-indigo-600" />
            <h2 className="text-base font-semibold text-slate-900">
              Lead Distribution &amp; Concurrency Load
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <select
              value={leadService}
              onChange={(e) => setLeadService(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="MIXED">Mixed Services (1, 2, 3)</option>
              <option value="SERVICE_1">Service 1 Only</option>
              <option value="SERVICE_2">Service 2 Only</option>
              <option value="SERVICE_3">Service 3 Only</option>
            </select>

            <label className="inline-flex items-center gap-1.5 text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={simulateEmailFailure}
                onChange={(e) => setSimulateEmailFailure(e.target.checked)}
                className="rounded border-slate-300"
              />
              Simulate Email Failure
            </label>
          </div>

          <div className="flex flex-wrap gap-2">
            {[1, 10, 20].map((count) => (
              <button
                key={count}
                type="button"
                disabled={busy}
                onClick={() =>
                  runAction(
                    `Generate ${count} Lead${count > 1 ? "s" : ""} Simultaneously`,
                    "/api/test-tools/generate-leads",
                    {
                      method: "POST",
                      body: JSON.stringify({
                        count,
                        serviceCode: leadService,
                        simulateEmailFailure,
                      }),
                    }
                  )
                }
                className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
              >
                Generate {count} Lead{count > 1 ? "s" : ""}
              </button>
            ))}
          </div>

          {overview && (
            <div className="rounded-lg bg-slate-50 px-3 py-2 text-[11px] text-slate-600 space-y-0.5">
              <p className="font-medium text-slate-700">
                Persisted Round-Robin Cursors (MongoDB):
              </p>
              <div className="flex flex-wrap gap-3">
                {overview.services.map((s) => (
                  <span key={s.code}>
                    {s.name}: <strong>{s.poolCursor}</strong>
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Webhook className="h-5 w-5 text-indigo-600" />
            <h2 className="text-base font-semibold text-slate-900">
              Subscription &amp; Webhook Simulator
            </h2>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-600">Target Provider:</span>
            <select
              value={selectedProvider}
              onChange={(e) => setSelectedProvider(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            >
              {(overview?.providers ?? []).map((p) => (
                <option key={p.code} value={p.code}>
                  {p.name} ({p.leadsReceived}/{p.monthlyQuota} used)
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                runAction(
                  `Simulate Successful Payment (${selectedProvider})`,
                  "/api/test-tools/webhook-sim",
                  {
                    method: "POST",
                    body: JSON.stringify({
                      action: "success",
                      providerCode: selectedProvider,
                    }),
                  }
                )
              }
              className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
            >
              Successful Payment
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() =>
                runAction(
                  `Simulate Failed Payment (${selectedProvider})`,
                  "/api/test-tools/webhook-sim",
                  {
                    method: "POST",
                    body: JSON.stringify({
                      action: "failed",
                      providerCode: selectedProvider,
                    }),
                  }
                )
              }
              className="rounded-lg bg-amber-600 px-3 py-2 text-xs font-medium text-white hover:bg-amber-700 disabled:opacity-50 cursor-pointer"
            >
              Failed Payment
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() =>
                runAction(
                  "Replay Duplicate Webhook",
                  "/api/test-tools/webhook-sim",
                  {
                    method: "POST",
                    body: JSON.stringify({ action: "duplicate" }),
                  }
                )
              }
              className="rounded-lg bg-slate-700 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
            >
              Duplicate Webhook
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() =>
                runAction(
                  "Test Invalid Webhook Signature",
                  "/api/test-tools/webhook-sim",
                  {
                    method: "POST",
                    body: JSON.stringify({
                      action: "invalid_signature",
                      providerCode: selectedProvider,
                    }),
                  }
                )
              }
              className="rounded-lg bg-red-600 px-3 py-2 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50 cursor-pointer"
            >
              Invalid Signature
            </button>
          </div>
          <p className="text-[11px] text-slate-500">
            Webhooks are signed server-side with HMAC-SHA256 and verified via{" "}
            <code className="rounded bg-slate-100 px-1">
              POST /api/webhook/payment-success
            </code>
            .
          </p>
        </section>
      </div>

      {overview && (
        <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-3.5">
            <h2 className="text-sm font-semibold text-slate-900">
              Provider Quotas &amp; Availability
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-2.5">Provider</th>
                  <th className="px-4 py-2.5">Services</th>
                  <th className="px-4 py-2.5">Used / Quota</th>
                  <th className="px-4 py-2.5">Remaining</th>
                  <th className="px-4 py-2.5">Subscription</th>
                  <th className="px-5 py-2.5 text-right">Status Toggle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {overview.providers.map((p) => (
                  <tr key={p.code}>
                    <td className="px-5 py-2.5 font-medium text-slate-900">
                      {p.name}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">
                      {p.services.map((s) => s.replace("SERVICE_", "S")).join(", ")}
                    </td>
                    <td className="px-4 py-2.5 font-mono">
                      {p.leadsReceived} / {p.monthlyQuota}
                    </td>
                    <td
                      className={`px-4 py-2.5 font-semibold ${
                        p.remainingQuota === 0
                          ? "text-red-600"
                          : "text-emerald-700"
                      }`}
                    >
                      {p.remainingQuota}
                    </td>
                    <td className="px-4 py-2.5">{p.subscriptionStatus}</td>
                    <td className="px-5 py-2.5 text-right">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          runAction(
                            `Toggle ${p.name} -> ${!p.isActive ? "ACTIVE" : "INACTIVE"}`,
                            `/api/test-tools/providers/${p.code}`,
                            {
                              method: "PATCH",
                              body: JSON.stringify({ isActive: !p.isActive }),
                            }
                          )
                        }
                        className={`rounded-full px-3 py-1 text-[11px] font-medium cursor-pointer ${
                          p.isActive
                            ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                            : "bg-red-100 text-red-800 hover:bg-red-200"
                        }`}
                      >
                        {p.isActive ? "Active (Deactivate)" : "Inactive (Activate)"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {overview && (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <h2 className="text-sm font-semibold text-slate-900">
                Pending Allocations ({overview.pendingLeads.length})
              </h2>
              {overview.pendingLeads.length > 0 && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    runAction(
                      "Retry All Pending Allocations",
                      "/api/test-tools/retry-allocation",
                      { method: "POST", body: JSON.stringify({}) }
                    )
                  }
                  className="inline-flex items-center gap-1 rounded bg-indigo-50 px-2.5 py-1 text-[11px] font-medium text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  Retry All
                </button>
              )}
            </div>
            {overview.pendingLeads.length === 0 ? (
              <p className="p-5 text-xs text-slate-400 text-center">
                No pending lead allocations.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 text-xs">
                {overview.pendingLeads.map((l) => (
                  <li
                    key={l.id}
                    className="flex items-start justify-between gap-3 px-5 py-3"
                  >
                    <div className="space-y-0.5">
                      <p className="font-medium text-slate-900">
                        {l.customerName} &middot; {l.serviceCode.replace("_", " ")}
                      </p>
                      <p className="text-[11px] text-amber-700">
                        {l.pendingReason}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        runAction(
                          `Retry Allocation (${l.customerName})`,
                          "/api/test-tools/retry-allocation",
                          {
                            method: "POST",
                            body: JSON.stringify({ leadId: l.id }),
                          }
                        )
                      }
                      className="shrink-0 rounded border border-slate-300 px-2 py-1 text-[11px] hover:bg-slate-50 cursor-pointer"
                    >
                      Retry
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <div className="flex items-center gap-1.5">
                <MailWarning className="h-4 w-4 text-red-500" />
                <h2 className="text-sm font-semibold text-slate-900">
                  Failed Notifications ({overview.failedNotifications.length})
                </h2>
              </div>
              {overview.failedNotifications.length > 0 && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    runAction(
                      "Retry All Failed Notifications",
                      "/api/test-tools/retry-notification",
                      { method: "POST", body: JSON.stringify({}) }
                    )
                  }
                  className="inline-flex items-center gap-1 rounded bg-red-50 px-2.5 py-1 text-[11px] font-medium text-red-700 hover:bg-red-100 cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  Retry All
                </button>
              )}
            </div>
            {overview.failedNotifications.length === 0 ? (
              <p className="p-5 text-xs text-slate-400 text-center">
                No failed email notifications.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 text-xs">
                {overview.failedNotifications.map((n) => (
                  <li
                    key={n.assignmentId}
                    className="flex items-start justify-between gap-3 px-5 py-3"
                  >
                    <div className="space-y-0.5">
                      <p className="font-medium text-slate-900">
                        {n.providerCode} &middot; {n.customerName}
                      </p>
                      <p className="text-[11px] text-red-600">{n.error}</p>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        runAction(
                          `Retry Notification (${n.providerCode})`,
                          "/api/test-tools/retry-notification",
                          {
                            method: "POST",
                            body: JSON.stringify({
                              assignmentId: n.assignmentId,
                            }),
                          }
                        )
                      }
                      className="shrink-0 rounded border border-slate-300 px-2 py-1 text-[11px] hover:bg-slate-50 cursor-pointer"
                    >
                      Retry
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {overview && (
        <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-3.5">
            <h2 className="text-sm font-semibold text-slate-900">
              Webhook Event History ({overview.webhookEvents.length})
            </h2>
          </div>
          {overview.webhookEvents.length === 0 ? (
            <p className="p-5 text-xs text-slate-400 text-center">
              No webhook events recorded yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-2.5">Event ID</th>
                    <th className="px-4 py-2.5">Type</th>
                    <th className="px-4 py-2.5">Provider</th>
                    <th className="px-4 py-2.5">Signature</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-5 py-2.5">Message</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {overview.webhookEvents.map((e) => (
                    <tr key={e.eventId}>
                      <td className="px-5 py-2.5 font-mono text-[11px] text-slate-700 whitespace-nowrap">
                        {e.eventId}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        {e.eventType}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        {e.providerCode || "—"}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                            e.signatureValid
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-red-100 text-red-800"
                          }`}
                        >
                          {e.signatureValid ? "VALID" : "INVALID"}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                            e.status === "PROCESSED"
                              ? "bg-emerald-100 text-emerald-800"
                              : e.status === "FAILED_PAYMENT"
                              ? "bg-amber-100 text-amber-800"
                              : e.status === "DUPLICATE"
                              ? "bg-slate-200 text-slate-700"
                              : "bg-red-100 text-red-800"
                          }`}
                        >
                          {e.status}
                        </span>
                      </td>
                      <td className="px-5 py-2.5 text-slate-600">{e.message}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
