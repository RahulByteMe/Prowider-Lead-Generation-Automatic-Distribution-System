"use client";

import { useState, type FormEvent } from "react";
import { Send } from "lucide-react";
import {
  RequestErrorBanner,
  RequestSuccessBanner,
  type SubmitResult,
} from "@/components/request-service/StatusBanner";

type ServiceCode = "" | "SERVICE_1" | "SERVICE_2" | "SERVICE_3";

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

      {error && <RequestErrorBanner error={error} isDuplicate={isDuplicate} />}
      {result && <RequestSuccessBanner result={result} />}

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-white p-6 space-y-5 shadow-xs"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="customerName" className="block text-sm font-medium text-slate-700">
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
            <label htmlFor="mobile" className="block text-sm font-medium text-slate-700">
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
            <label htmlFor="city" className="block text-sm font-medium text-slate-700">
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
            <label htmlFor="serviceCode" className="block text-sm font-medium text-slate-700">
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
          <label htmlFor="description" className="block text-sm font-medium text-slate-700">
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
            Duplicate enquiries for the same mobile number and service are blocked at the database level.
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
