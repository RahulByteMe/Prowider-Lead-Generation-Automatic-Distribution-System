import { MailWarning, RotateCcw } from "lucide-react";
import type { OverviewData, RunActionFn } from "./types";

export function FailedNotificationsCard({
  failedNotifications,
  busy,
  runAction,
}: {
  failedNotifications: OverviewData["failedNotifications"];
  busy: boolean;
  runAction: RunActionFn;
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
        <div className="flex items-center gap-1.5">
          <MailWarning className="h-4 w-4 text-red-500" />
          <h2 className="text-sm font-semibold text-slate-900">
            Failed Notifications ({failedNotifications.length})
          </h2>
        </div>
        {failedNotifications.length > 0 && (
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
      {failedNotifications.length === 0 ? (
        <p className="p-5 text-xs text-slate-400 text-center">
          No failed email notifications.
        </p>
      ) : (
        <ul className="divide-y divide-slate-100 text-xs">
          {failedNotifications.map((n) => (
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
                      body: JSON.stringify({ assignmentId: n.assignmentId }),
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
  );
}
