import type { OverviewData, RunActionFn } from "./types";

export function ProviderQuotasTable({
  providers,
  busy,
  runAction,
}: {
  providers: OverviewData["providers"];
  busy: boolean;
  runAction: RunActionFn;
}) {
  return (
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
            {providers.map((p) => (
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
                    p.remainingQuota === 0 ? "text-red-600" : "text-emerald-700"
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
  );
}
