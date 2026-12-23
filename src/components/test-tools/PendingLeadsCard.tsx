import { RotateCcw } from "lucide-react";
import type { OverviewData, RunActionFn } from "./types";

export function PendingLeadsCard({
  pendingLeads,
  busy,
  runAction,
}: {
  pendingLeads: OverviewData["pendingLeads"];
  busy: boolean;
  runAction: RunActionFn;
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
        <h2 className="text-sm font-semibold text-slate-900">
          Pending Allocations ({pendingLeads.length})
        </h2>
        {pendingLeads.length > 0 && (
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
      {pendingLeads.length === 0 ? (
        <p className="p-5 text-xs text-slate-400 text-center">
          No pending lead allocations.
        </p>
      ) : (
        <ul className="divide-y divide-slate-100 text-xs">
          {pendingLeads.map((l) => (
            <li
              key={l.id}
              className="flex items-start justify-between gap-3 px-5 py-3"
            >
              <div className="space-y-0.5">
                <p className="font-medium text-slate-900">
                  {l.customerName} &middot; {l.serviceCode.replace("_", " ")}
                </p>
                <p className="text-[11px] text-amber-700">{l.pendingReason}</p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  runAction(
                    `Retry Allocation (${l.customerName})`,
                    "/api/test-tools/retry-allocation",
                    { method: "POST", body: JSON.stringify({ leadId: l.id }) }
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
  );
}
