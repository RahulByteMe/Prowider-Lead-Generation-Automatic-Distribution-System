import { MailWarning } from "lucide-react";
import { SERVICE_LABELS, type ProviderSection } from "./types";

export function ProviderCard({ provider }: { provider: ProviderSection }) {
  const pct =
    provider.monthlyQuota > 0
      ? Math.min(100, Math.round((provider.leadsReceived / provider.monthlyQuota) * 100))
      : 100;
  const exhausted = provider.remainingQuota === 0;

  return (
    <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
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
}
