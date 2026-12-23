import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  LayoutDashboard,
} from "lucide-react";

export interface SubmitResult {
  lead: {
    id: string;
    customerName: string;
    mobile: string;
    city: string;
    serviceCode: string;
    status: "ASSIGNED" | "PENDING_ALLOCATION";
    pendingReason: string | null;
    assignedProviderCodes: string[];
  };
}

const SERVICE_LABELS: Record<string, string> = {
  SERVICE_1: "Service 1",
  SERVICE_2: "Service 2",
  SERVICE_3: "Service 3",
};

export function RequestErrorBanner({
  error,
  isDuplicate,
}: {
  error: string;
  isDuplicate: boolean;
}) {
  return (
    <div
      className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${
        isDuplicate
          ? "border-amber-200 bg-amber-50 text-amber-900"
          : "border-red-200 bg-red-50 text-red-900"
      }`}
    >
      <AlertTriangle
        className={`mt-0.5 h-5 w-5 shrink-0 ${
          isDuplicate ? "text-amber-600" : "text-red-600"
        }`}
      />
      <div>
        <p className="font-medium">
          {isDuplicate ? "Duplicate Enquiry Blocked" : "Submission Error"}
        </p>
        <p className="mt-0.5 text-xs opacity-90">{error}</p>
        {isDuplicate && (
          <p className="mt-1 text-xs opacity-80">
            Tip: You can still submit an enquiry with this mobile number for a
            different service.
          </p>
        )}
      </div>
    </div>
  );
}

export function RequestSuccessBanner({ result }: { result: SubmitResult }) {
  const assigned = result.lead.status === "ASSIGNED";
  return (
    <div
      className={`rounded-xl border p-5 space-y-3 ${
        assigned
          ? "border-emerald-200 bg-emerald-50"
          : "border-amber-200 bg-amber-50"
      }`}
    >
      <div className="flex items-start gap-3">
        {assigned ? (
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
        ) : (
          <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
        )}
        <div className="space-y-1 text-sm">
          <p
            className={`font-semibold ${
              assigned ? "text-emerald-900" : "text-amber-900"
            }`}
          >
            {assigned
              ? "Enquiry Submitted & Distributed"
              : "Enquiry Saved — Pending Allocation"}
          </p>
          <p className="text-xs text-slate-700">
            <span className="font-medium">{result.lead.customerName}</span> (
            {result.lead.mobile}) &middot;{" "}
            {SERVICE_LABELS[result.lead.serviceCode] ?? result.lead.serviceCode}{" "}
            &middot; {result.lead.city}
          </p>
          {assigned ? (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-xs text-emerald-800">Assigned to:</span>
              {result.lead.assignedProviderCodes.map((code) => (
                <span
                  key={code}
                  className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800"
                >
                  Provider {code.replace("P", "")}
                </span>
              ))}
            </div>
          ) : (
            <p className="pt-1 text-xs text-amber-800">
              Reason: {result.lead.pendingReason}
            </p>
          )}
        </div>
      </div>
      <div className="pt-1">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-700 hover:underline"
        >
          <LayoutDashboard className="h-3.5 w-3.5" />
          View live update in Provider Dashboard
        </Link>
      </div>
    </div>
  );
}
