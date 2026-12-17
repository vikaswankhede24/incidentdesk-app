import { Clock, CheckCircle2, TrendingDown, TrendingUp, Activity } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { historyStats, listIncidents } from "@/lib/incidents";
import { formatDuration, signedDurationHint } from "@/lib/format";
import { IncidentTable } from "@/components/incident-table";
import { Pagination } from "@/components/pagination";

export default async function HistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; status?: string }>;
}) {
  await requireUser();
  const params = await searchParams;
  const page = Number(params.page ?? 1);
  const status = params.status ?? "RESOLVED,CLOSED";
  const [{ items, total, pages }, stats] = await Promise.all([
    listIncidents({ page, status, scope: "history" }),
    historyStats(),
  ]);
  const extra = status !== "RESOLVED,CLOSED" ? `status=${status}` : "";
  const exportHref = `/api/incidents/export?status=${encodeURIComponent(status)}`;
  const avgHint = signedDurationHint(stats.avgDeltaMs);

  return (
    <div>
      <header className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Resolution Log</h1>
          <p className="mt-1 text-sm text-slate-500">
            Archive of all resolved and closed incidents.
          </p>
        </div>
        <a
          href={exportHref}
          className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
        >
          Export
        </a>
      </header>
      <div className="mb-8 grid gap-6 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-2 flex items-center justify-between text-sm text-slate-500">
            Avg. Resolution Time
            <Clock className="h-4 w-4" />
          </div>
          <p className="text-3xl font-bold text-slate-900">{formatDuration(stats.avgMs)}</p>
          <p
            className={`mt-2 flex items-center gap-1 text-xs font-medium ${
              stats.avgDeltaMs <= 0 ? "text-emerald-600" : "text-rose-500"
            }`}
          >
            {stats.avgDeltaMs <= 0 ? (
              <TrendingDown className="h-3 w-3" />
            ) : (
              <TrendingUp className="h-3 w-3" />
            )}
            {avgHint}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-2 flex items-center justify-between text-sm text-slate-500">
            Resolved (MTD)
            <CheckCircle2 className="h-4 w-4" />
          </div>
          <p className="text-3xl font-bold text-slate-900">{stats.resolvedMtd}</p>
          <p
            className={`mt-2 text-xs font-medium ${
              stats.volumeDeltaPct >= 0 ? "text-emerald-600" : "text-rose-500"
            }`}
          >
            {stats.volumeDeltaPct >= 0 ? "+" : ""}
            {stats.volumeDeltaPct}% vs last month
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-2 flex items-center justify-between text-sm text-slate-500">
            Efficiency Score
            <Activity className="h-4 w-4" />
          </div>
          <p className="text-3xl font-bold text-slate-900">{stats.efficiency}%</p>
          <p className="mt-2 text-xs font-medium text-slate-400">Resolved within 2 hours</p>
        </div>
      </div>
      <form className="mb-6 flex flex-wrap gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <select name="status" defaultValue={status} className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
          <option value="RESOLVED,CLOSED">Resolved & Closed</option>
          <option value="RESOLVED">Resolved</option>
          <option value="CLOSED">Closed</option>
        </select>
        <button type="submit" className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white">
          Apply
        </button>
        <a href="/history" className="rounded-lg border border-slate-200 px-4 py-2 text-sm">
          Reset
        </a>
      </form>
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <IncidentTable incidents={items} dateMode="datetime" showDuration />
        <Pagination
          page={page}
          pages={pages}
          total={total}
          pageSize={4}
          extraQuery={extra}
          noun="entries"
        />
      </div>
    </div>
  );
}
