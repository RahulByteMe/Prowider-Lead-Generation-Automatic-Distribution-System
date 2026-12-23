"use client";

import { useState, type FormEvent } from "react";
import { Lock, Unlock } from "lucide-react";

export function AuthGate({ onAuthorized }: { onAuthorized: () => Promise<void> }) {
  const [accessKey, setAccessKey] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);

  async function handleUnlock(e: FormEvent) {
    e.preventDefault();
    setAuthError(null);
    const res = await fetch("/api/test-tools/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: accessKey }),
    });
    const json = await res.json();
    if (!res.ok) {
      setAuthError(json.error || "Invalid access key.");
      return;
    }
    setAccessKey("");
    await onAuthorized();
  }

  return (
    <div className="mx-auto max-w-md py-12">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white">
            <Lock className="h-4 w-4" />
          </span>
          <div>
            <h1 className="text-lg font-semibold text-slate-900">
              Protected Test Tools
            </h1>
            <p className="text-xs text-slate-500">
              Enter the{" "}
              <code className="rounded bg-slate-100 px-1 py-0.5">
                TEST_TOOLS_KEY
              </code>{" "}
              to access admin &amp; webhook testing actions.
            </p>
          </div>
        </div>

        {authError && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {authError}
          </div>
        )}

        <form onSubmit={handleUnlock} className="space-y-3">
          <input
            type="password"
            required
            value={accessKey}
            onChange={(e) => setAccessKey(e.target.value)}
            placeholder="Access key (see README)"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 cursor-pointer"
          >
            <Unlock className="h-4 w-4" />
            Unlock Test Tools
          </button>
        </form>
      </div>
    </div>
  );
}
