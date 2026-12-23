"use client";

import { useState } from "react";
import { Zap } from "lucide-react";
import type { OverviewData, RunActionFn } from "./types";

export function LeadGeneratorCard({
  services,
  busy,
  runAction,
}: {
  services?: OverviewData["services"];
  busy: boolean;
  runAction: RunActionFn;
}) {
  const [leadService, setLeadService] = useState("MIXED");
  const [simulateEmailFailure, setSimulateEmailFailure] = useState(false);

  return (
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

      {services && (
        <div className="rounded-lg bg-slate-50 px-3 py-2 text-[11px] text-slate-600 space-y-0.5">
          <p className="font-medium text-slate-700">
            Persisted Round-Robin Cursors (MongoDB):
          </p>
          <div className="flex flex-wrap gap-3">
            {services.map((s) => (
              <span key={s.code}>
                {s.name}: <strong>{s.poolCursor}</strong>
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
