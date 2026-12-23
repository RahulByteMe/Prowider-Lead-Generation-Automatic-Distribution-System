import Link from "next/link";
import {
  Send,
  LayoutDashboard,
  Wrench,
  ShieldCheck,
  RefreshCw,
  Database,
  Webhook,
  ArrowRight,
} from "lucide-react";

const RULES = [
  {
    service: "Service 1",
    mandatory: "Provider 1",
    pool: "Providers 2, 3, 4 (pick 2)",
    total: "3 providers",
  },
  {
    service: "Service 2",
    mandatory: "Provider 5",
    pool: "Providers 6, 7, 8 (pick 2)",
    total: "3 providers",
  },
  {
    service: "Service 3",
    mandatory: "Providers 1 & 4",
    pool: "Providers 2, 3, 5, 6, 7, 8 (pick 1)",
    total: "3 providers",
  },
];

export default function HomePage() {
  return (
    <div className="space-y-8">
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            Atomic Distribution &amp; Real-Time Updates
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Prowider Lead Generation &amp; Automatic Distribution
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Customer enquiries are validated, persisted in MongoDB with database-level
            uniqueness constraints, and automatically distributed to exactly three eligible
            providers using mandatory rules and a persistent round-robin cursor.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/request-service"
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 transition-colors"
            >
              <Send className="h-4 w-4" />
              Submit Enquiry
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <LayoutDashboard className="h-4 w-4" />
              Open Provider Dashboard
            </Link>
            <Link
              href="/test-tools"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <Wrench className="h-4 w-4" />
              Test Tools
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            icon: Database,
            title: "Concurrency-Safe DB",
            desc: "Unique compound indexes prevent duplicate enquiries and duplicate assignments under parallel load.",
          },
          {
            icon: RefreshCw,
            title: "Persistent Rotation",
            desc: "Round-robin cursor stored in MongoDB ensures fair distribution even after server restarts.",
          },
          {
            icon: LayoutDashboard,
            title: "Live Dashboard",
            desc: "Server-Sent Events with polling fallback push new leads and quota counts without refreshing.",
          },
          {
            icon: Webhook,
            title: "Signed Webhooks",
            desc: "HMAC-SHA256 verification and unique event IDs block invalid or replayed payment callbacks.",
          },
        ].map(({ icon: Icon, title, desc }) => (
          <div
            key={title}
            className="rounded-xl border border-slate-200 bg-white p-5 space-y-2"
          >
            <Icon className="h-5 w-5 text-indigo-600" />
            <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
            <p className="text-xs text-slate-600 leading-relaxed">{desc}</p>
          </div>
        ))}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Allocation Rules (Monthly Quota: 10 leads / provider)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              If a mandatory provider is inactive or out of quota, the lead is marked{" "}
              <code className="rounded bg-slate-100 px-1 py-0.5 text-slate-700">
                PENDING_ALLOCATION
              </code>{" "}
              with the reason recorded.
            </p>
          </div>
          <Link
            href="/dashboard"
            className="hidden sm:inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
          >
            View live quotas
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-medium uppercase text-slate-500">
              <tr>
                <th className="px-6 py-3">Service</th>
                <th className="px-6 py-3">Mandatory Provider(s)</th>
                <th className="px-6 py-3">Fair Rotation Pool</th>
                <th className="px-6 py-3">Total Assigned</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {RULES.map((rule) => (
                <tr key={rule.service} className="hover:bg-slate-50">
                  <td className="px-6 py-3 font-medium text-slate-900">
                    {rule.service}
                  </td>
                  <td className="px-6 py-3 text-slate-700">{rule.mandatory}</td>
                  <td className="px-6 py-3 text-slate-600">{rule.pool}</td>
                  <td className="px-6 py-3">
                    <span className="inline-flex rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                      {rule.total}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
