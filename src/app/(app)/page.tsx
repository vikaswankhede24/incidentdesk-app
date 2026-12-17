import Link from "next/link";
import {
  AlertCircle,
  Clock,
  Flame,
  CheckCircle2,
  Plus,
  Search,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { dashboardStats, listIncidents } from "@/lib/incidents";
import { formatDuration, signedDurationHint } from "@/lib/format";
import { IncidentTable } from "@/components/incident-table";
import { Pagination } from "@/components/pagination";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; severity?: string; status?: string }>;
}) {
  await requireUser();
  const params = await searchParams;
  const page = Number(params.page ?? 1);
  const q = params.q ?? "";
  const severity = params.severity ?? "ALL";
  const status = params.status ?? "OPEN,INVESTIGATING";
  const [{ items, total, pages }, stats] = await Promise.all([
    listIncidents({ q, page, scope: "active", severity, status }),
    dashboardStats(),
  ]);
  const extra = [
    q ? `q=${encodeURIComponent(q)}` : "",
    severity !== "ALL" ? `severity=${severity}` : "",
    status !== "OPEN,INVESTIGATING" ? `status=${status}` : "",
  ]
    .filter(Boolean)
    .join("&");
  const avgHint = signedDurationHint(stats.avgResolutionDeltaMs);

  return (
    <div>
      <header className="mb-8 flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Overview</h1>
        <Link
          href="/incidents/new"
          className="flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm shadow-emerald-200 hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" />
          Report Incident
        </Link>
      </header>
      <div className="mb-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Open Incidents"
          value={String(stats.open).padStart(2, "0")}
          hint={`${stats.openDelta >= 0 ? "+" : ""}${stats.openDelta} since yesterday`}
          hintClass={stats.openDelta <= 0 ? "text-emerald-600" : "text-rose-500"}
          icon={<AlertCircle className="h-4 w-4" />}
          hintIcon={stats.openDelta <= 0 ? <TrendingDown className="h-3 w-3" /> : <TrendingUp className="h-3 w-3" />}
        />
        <StatCard
          label="Avg. Resolution"
          value={formatDuration(stats.avgResolutionMs)}
          hint={avgHint}
          hintClass={stats.avgResolutionDeltaMs <= 0 ? "text-emerald-600" : "text-rose-500"}
          icon={<Clock className="h-4 w-4" />}
          hintIcon={
            stats.avgResolutionDeltaMs <= 0 ? (
              <TrendingDown className="h-3 w-3" />
            ) : (
              <TrendingUp className="h-3 w-3" />
            )
          }
        />
        <StatCard
          label="Critical Status"
          value={String(stats.criticalCount).padStart(2, "0")}
          hint={stats.criticalServices.join(", ") || "None"}
          hintClass="text-slate-400"
          icon={<Flame className="h-4 w-4 text-rose-600" />}
          iconWrap="bg-rose-50 text-rose-600"
        />
        <StatCard
          label="Resolved Today"
          value={String(stats.resolvedToday).padStart(2, "0")}
          hint={
            stats.resolvedToday >= 2
              ? "Strong close rate today"
              : stats.resolvedToday === 1
                ? "1 incident closed today"
                : "No resolutions yet today"
          }
          hintClass={stats.resolvedToday > 0 ? "text-emerald-600" : "text-slate-400"}
          icon={<CheckCircle2 className="h-4 w-4 text-emerald-600" />}
          iconWrap="bg-emerald-50 text-emerald-600"
        />
      </div>
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-6 md:flex-row md:items-center">
          <h2 className="text-lg font-bold text-slate-900">Active Incidents</h2>
          <form className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                name="q"
                defaultValue={q}
                placeholder="Search incidents..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-4 pl-10 text-sm transition-all focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none md:w-64"
              />
            </div>
            <select
              name="status"
              defaultValue={status}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="OPEN,INVESTIGATING">Open + Investigating</option>
              <option value="OPEN">Open</option>
              <option value="INVESTIGATING">Investigating</option>
            </select>
            <select
              name="severity"
              defaultValue={severity}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="ALL">All Severities</option>
              <option value="CRITICAL">Critical</option>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>
            <button
              type="submit"
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Filter
            </button>
          </form>
        </div>
        <IncidentTable incidents={items} />
        <Pagination
          page={page}
          pages={pages}
          total={total}
          pageSize={4}
          extraQuery={extra}
          noun="active incidents"
        />
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  hint,
  hintClass,
  icon,
  iconWrap = "bg-slate-50 text-slate-600",
  hintIcon,
}: {
  label: string;
  value: string;
  hint: string;
  hintClass: string;
  icon: React.ReactNode;
  iconWrap?: string;
  hintIcon?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-sm font-medium text-slate-500">{label}</span>
        <div className={`rounded-lg p-2 ${iconWrap}`}>{icon}</div>
      </div>
      <div className="text-3xl font-bold text-slate-900">{value}</div>
      <div className={`mt-2 flex items-center gap-1 text-xs font-medium ${hintClass}`}>
        {hintIcon}
        {hint}
      </div>
    </div>
  );
}
