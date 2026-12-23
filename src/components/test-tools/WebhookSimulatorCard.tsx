"use client";

import { useState } from "react";
import { Webhook } from "lucide-react";
import type { OverviewData, RunActionFn } from "./types";

export function WebhookSimulatorCard({
  providers,
  busy,
  runAction,
}: {
  providers?: OverviewData["providers"];
  busy: boolean;
  runAction: RunActionFn;
}) {
  const [selectedProvider, setSelectedProvider] = useState("P1");

  const buttons = [
    {
      label: "Successful Payment",
      title: `Simulate Successful Payment (${selectedProvider})`,
      body: { action: "success", providerCode: selectedProvider },
      cls: "bg-emerald-600 hover:bg-emerald-700",
    },
    {
      label: "Failed Payment",
      title: `Simulate Failed Payment (${selectedProvider})`,
      body: { action: "failed", providerCode: selectedProvider },
      cls: "bg-amber-600 hover:bg-amber-700",
    },
    {
      label: "Duplicate Webhook",
      title: "Replay Duplicate Webhook",
      body: { action: "duplicate" },
      cls: "bg-slate-700 hover:bg-slate-800",
    },
    {
      label: "Invalid Signature",
      title: "Test Invalid Webhook Signature",
      body: { action: "invalid_signature", providerCode: selectedProvider },
      cls: "bg-red-600 hover:bg-red-700",
    },
  ];

  return (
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
          {(providers ?? []).map((p) => (
            <option key={p.code} value={p.code}>
              {p.name} ({p.leadsReceived}/{p.monthlyQuota} used)
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap gap-2">
        {buttons.map((b) => (
          <button
            key={b.label}
            type="button"
            disabled={busy}
            onClick={() =>
              runAction(b.title, "/api/test-tools/webhook-sim", {
                method: "POST",
                body: JSON.stringify(b.body),
              })
            }
            className={`rounded-lg px-3 py-2 text-xs font-medium text-white disabled:opacity-50 cursor-pointer ${b.cls}`}
          >
            {b.label}
          </button>
        ))}
      </div>

      <p className="text-[11px] text-slate-500">
        Webhooks are signed server-side with HMAC-SHA256 and verified via{" "}
        <code className="rounded bg-slate-100 px-1">
          POST /api/webhook/payment-success
        </code>
        .
      </p>
    </section>
  );
}
