"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Layers, Send, LayoutDashboard, Wrench } from "lucide-react";

const NAV_ITEMS = [
  { href: "/request-service", label: "Request Service", icon: Send },
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/test-tools", label: "Test Tools", icon: Wrench },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-2 font-semibold text-slate-900 hover:text-indigo-600 transition-colors"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <Layers className="h-4 w-4" />
          </span>
          <span className="tracking-tight">Prowider</span>
          <span className="hidden sm:inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
            Lead Distribution
          </span>
        </Link>

        <nav className="flex items-center gap-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
