import { ChevronLeft, ChevronRight, Search } from "lucide-react";

interface Props {
  search: string;
  serviceFilter: string;
  page: number;
  maxTotalPages: number;
  limit: number;
  onSearchChange: (val: string) => void;
  onServiceChange: (val: string) => void;
  onPageChange: (page: number) => void;
}

export function DashboardFilters({
  search,
  serviceFilter,
  page,
  maxTotalPages,
  limit,
  onSearchChange,
  onServiceChange,
  onPageChange,
}: Props) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search name, mobile, city..."
            className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <select
          value={serviceFilter}
          onChange={(e) => onServiceChange(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        >
          <option value="">All Services</option>
          <option value="SERVICE_1">Service 1</option>
          <option value="SERVICE_2">Service 2</option>
          <option value="SERVICE_3">Service 3</option>
        </select>
      </div>

      <div className="flex items-center gap-2 text-xs text-slate-600">
        <span>
          Page <strong>{page}</strong> of <strong>{maxTotalPages}</strong> ({limit} leads/provider)
        </span>
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(Math.max(1, page - 1))}
          className="rounded border border-slate-300 p-1 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
          aria-label="Previous page"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          disabled={page >= maxTotalPages}
          onClick={() => onPageChange(Math.min(maxTotalPages, page + 1))}
          className="rounded border border-slate-300 p-1 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
          aria-label="Next page"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
