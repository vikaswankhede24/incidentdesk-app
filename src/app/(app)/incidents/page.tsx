import Link from "next/link";
import { Plus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { listIncidents } from "@/lib/incidents";
import { prisma } from "@/lib/prisma";
import { IncidentTable } from "@/components/incident-table";
import { Pagination } from "@/components/pagination";

export default async function IncidentsPage({
  searchParams,
}: {
  searchParams: Promise<{
    page?: string;
    status?: string;
    severity?: string;
    ownerId?: string;
  }>;
}) {
  await requireUser();
  const params = await searchParams;
  const page = Number(params.page ?? 1);
  const status = params.status ?? "OPEN,INVESTIGATING";
  const severity = params.severity ?? "ALL";
  const ownerId = params.ownerId ?? "";
  const [{ items, total, pages }, owners] = await Promise.all([
    listIncidents({ page, status, severity, ownerId: ownerId || undefined }),
    prisma.user.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);
  const extra = [
    status !== "OPEN,INVESTIGATING" ? `status=${status}` : "",
    severity !== "ALL" ? `severity=${severity}` : "",
    ownerId ? `ownerId=${ownerId}` : "",
  ]
    .filter(Boolean)
    .join("&");

  return (
    <div>
      <header className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Incidents</h1>
          <p className="mt-1 text-sm text-slate-500">Manage and track ongoing system events</p>
        </div>
        <Link
          href="/incidents/new"
          className="flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm shadow-emerald-200 hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" />
          Report Incident
        </Link>
      </header>
      <form className="mb-6 grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:grid-cols-5">
        <label className="text-sm">
          <span className="mb-1 block font-medium text-slate-600">Status</span>
          <select name="status" defaultValue={status} className="w-full rounded-lg border border-slate-200 px-3 py-2">
            <option value="OPEN,INVESTIGATING">Open + Investigating</option>
            <option value="OPEN">Open</option>
            <option value="INVESTIGATING">Investigating</option>
            <option value="RESOLVED">Resolved</option>
            <option value="CLOSED">Closed</option>
            <option value="ALL">All</option>
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block font-medium text-slate-600">Severity</span>
          <select name="severity" defaultValue={severity} className="w-full rounded-lg border border-slate-200 px-3 py-2">
            <option value="ALL">All Severities</option>
            <option value="CRITICAL">Critical Only</option>
            <option value="HIGH_MEDIUM">High & Medium</option>
            <option value="LOW">Low Only</option>
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block font-medium text-slate-600">Assigned Owner</span>
          <select name="ownerId" defaultValue={ownerId} className="w-full rounded-lg border border-slate-200 px-3 py-2">
            <option value="">Anyone</option>
            <option value="unassigned">Unassigned</option>
            {owners.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        </label>
        <div className="flex items-end gap-2 md:col-span-2">
          <button type="submit" className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white">
            Apply Filters
          </button>
          <Link href="/incidents" className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600">
            Clear All
          </Link>
        </div>
      </form>
      <p className="mb-3 text-xs font-semibold tracking-wider text-slate-400 uppercase">
        Status: {status.replaceAll(",", ", ")} · Sort: newest first
      </p>
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <IncidentTable incidents={items} dateMode="datetime" />
        <Pagination page={page} pages={pages} total={total} pageSize={4} extraQuery={extra} noun="incidents" />
      </div>
    </div>
  );
}
