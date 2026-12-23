"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  AlertTriangle,
  Send,
  LayoutDashboard,
  Clock,
} from "lucide-react";

type ServiceCode = "" | "SERVICE_1" | "SERVICE_2" | "SERVICE_3";

interface SubmitResult {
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

const SERVICE_OPTIONS = [
  {
    value: "SERVICE_1",
    label: "Service 1",
    hint: "Mandatory: Provider 1 + 2 from Providers 2, 3, 4",
  },
  {
    value: "SERVICE_2",
    label: "Service 2",
    hint: "Mandatory: Provider 5 + 2 from Providers 6, 7, 8",
  },
  {
    value: "SERVICE_3",
    label: "Service 3",
    hint: "Mandatory: Providers 1 & 4 + 1 from Providers 2, 3, 5, 6, 7, 8",
  },
];

const SERVICE_LABELS: Record<string, string> = {
  SERVICE_1: "Service 1",
  SERVICE_2: "Service 2",
  SERVICE_3: "Service 3",
};

export default function RequestServicePage() {
  const [customerName, setCustomerName] = useState("");
  const [mobile, setMobile] = useState("");
  const [city, setCity] = useState("");
  const [serviceCode, setServiceCode] = useState<ServiceCode>("");
  const [description, setDescription] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDuplicate, setIsDuplicate] = useState(false);
  const [result, setResult] = useState<SubmitResult | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setIsDuplicate(false);
    setResult(null);

    if (!serviceCode) {
      setError("Please select a Service Type before submitting.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          mobile,
          city,
          serviceCode,
          description,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setIsDuplicate(res.status === 409 || Boolean(data.duplicate));
        setError(data.error || "Could not submit your enquiry. Please try again.");
        return;
      }

      setResult({ lead: data.lead });
      setCustomerName("");
      setMobile("");
      setCity("");
      setServiceCode("");
      setDescription("");
    } catch {
      setError("Network error while submitting enquiry. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Request a Service
        </h1>
        <p className="text-sm text-slate-600">
          Submit your requirement below. It will be validated and automatically
          distributed to three eligible service providers.
        </p>
      </div>

      {error && (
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
      )}

      {result && (
        <div
          className={`rounded-xl border p-5 space-y-3 ${
            result.lead.status === "ASSIGNED"
              ? "border-emerald-200 bg-emerald-50"
              : "border-amber-200 bg-amber-50"
          }`}
        >
          <div className="flex items-start gap-3">
            {result.lead.status === "ASSIGNED" ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            ) : (
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            )}
            <div className="space-y-1 text-sm">
              <p
                className={`font-semibold ${
                  result.lead.status === "ASSIGNED"
                    ? "text-emerald-900"
                    : "text-amber-900"
                }`}
              >
                {result.lead.status === "ASSIGNED"
                  ? "Enquiry Submitted & Distributed"
                  : "Enquiry Saved — Pending Allocation"}
              </p>
              <p className="text-xs text-slate-700">
                <span className="font-medium">{result.lead.customerName}</span> (
                {result.lead.mobile}) &middot;{" "}
                {SERVICE_LABELS[result.lead.serviceCode] ?? result.lead.serviceCode}{" "}
                &middot; {result.lead.city}
              </p>

              {result.lead.status === "ASSIGNED" ? (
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
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-white p-6 space-y-5 shadow-xs"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="customerName"
              className="block text-sm font-medium text-slate-700"
            >
              Customer Name <span className="text-red-500">*</span>
            </label>
            <input
              id="customerName"
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="e.g. Rahul Sharma"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="mobile"
              className="block text-sm font-medium text-slate-700"
            >
              Mobile Number <span className="text-red-500">*</span>
            </label>
            <input
              id="mobile"
              type="tel"
              required
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="e.g. 9876543210"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="city"
              className="block text-sm font-medium text-slate-700"
            >
              City <span className="text-red-500">*</span>
            </label>
            <input
              id="city"
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g. Mumbai"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="serviceCode"
              className="block text-sm font-medium text-slate-700"
            >
              Service Type <span className="text-red-500">*</span>
            </label>
            <select
              id="serviceCode"
              required
              value={serviceCode}
              onChange={(e) => setServiceCode(e.target.value as ServiceCode)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="">-- Select a service --</option>
              {SERVICE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            {serviceCode && (
              <p className="text-[11px] text-slate-500">
                {SERVICE_OPTIONS.find((o) => o.value === serviceCode)?.hint}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="description"
            className="block text-sm font-medium text-slate-700"
          >
            Description of the Requirement <span className="text-red-500">*</span>
          </label>
          <textarea
            id="description"
            required
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what you need help with, preferred timeline, budget, etc."
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div className="flex items-center justify-between pt-2">
          <p className="text-xs text-slate-500">
            Duplicate enquiries for the same mobile number and service are blocked at
            the database level.
          </p>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60 transition-colors cursor-pointer"
          >
            <Send className="h-4 w-4" />
            {submitting ? "Submitting..." : "Submit Enquiry"}
          </button>
        </div>
      </form>
    </div>
  );
}
