import type { DashboardResponse } from "./types";

export function DashboardStats({
  summary,
}: {
  summary: DashboardResponse["summary"];
}) {
  const stats = [
    { label: "Total Leads", value: summary.totalLeads, color: "text-slate-900" },
    {
      label: "Assigned Leads",
      value: summary.assignedLeads,
      color: "text-emerald-700",
    },
    {
      label: "Pending Allocation",
      value: summary.pendingLeads,
      color: summary.pendingLeads > 0 ? "text-amber-700" : "text-slate-900",
    },
    {
      label: "Failed Notifications",
      value: summary.failedNotificationCount,
      color:
        summary.failedNotificationCount > 0 ? "text-red-700" : "text-slate-900",
    },
  ];

  return (
    <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
      {stats.map((stat) => (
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
  );
}
