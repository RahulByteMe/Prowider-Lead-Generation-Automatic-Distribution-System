import type { OverviewData } from "./types";

export function WebhookHistoryTable({
  webhookEvents,
}: {
  webhookEvents: OverviewData["webhookEvents"];
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      <div className="border-b border-slate-200 px-5 py-3.5">
        <h2 className="text-sm font-semibold text-slate-900">
          Webhook Event History ({webhookEvents.length})
        </h2>
      </div>
      {webhookEvents.length === 0 ? (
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
              {webhookEvents.map((e) => (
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
  );
}
