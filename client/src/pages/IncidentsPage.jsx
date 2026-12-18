import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Plus } from "lucide-react";
import { request } from "../lib/request.js";
import { IncidentTable } from "../components/IncidentTable.jsx";
import { Pagination } from "../components/Pagination.jsx";

export function IncidentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Number(searchParams.get("page") ?? 1);
  const status = searchParams.get("status") ?? "OPEN,INVESTIGATING";
  const severity = searchParams.get("severity") ?? "ALL";
  const ownerId = searchParams.get("ownerId") ?? "";

  const [statusInput, setStatusInput] = useState(status);
  const [severityInput, setSeverityInput] = useState(severity);
  const [ownerInput, setOwnerInput] = useState(ownerId);
  const [listData, setListData] = useState({ items: [], total: 0, pages: 1 });
  const [owners, setOwners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setStatusInput(status);
    setSeverityInput(severity);
    setOwnerInput(ownerId);
  }, [status, severity, ownerId]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      const params = new URLSearchParams({
        page: String(page),
        status,
        severity,
      });
      if (ownerId) params.set("ownerId", ownerId);

      const [incRes, teamRes] = await Promise.all([
        request(`/api/incidents?${params.toString()}`),
        request("/api/team"),
      ]);
      if (!active) return;
      if (!incRes.ok || !teamRes.ok) {
        setError(!incRes.ok ? incRes.error : teamRes.error);
        setLoading(false);
        return;
      }
      setListData(incRes.data);
      setOwners(teamRes.data.members);
      setLoading(false);
    }
    load();
    return () => {
      active = false;
    };
  }, [page, status, severity, ownerId]);

  function applyFilters(e) {
    e.preventDefault();
    const next = new URLSearchParams();
    if (statusInput !== "OPEN,INVESTIGATING") next.set("status", statusInput);
    if (severityInput !== "ALL") next.set("severity", severityInput);
    if (ownerInput) next.set("ownerId", ownerInput);
    setSearchParams(next);
  }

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
          to="/incidents/new"
          className="flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm shadow-emerald-200 hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" />
          Report Incident
        </Link>
      </header>
      <form
        onSubmit={applyFilters}
        className="mb-6 grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:grid-cols-5"
      >
        <label className="text-sm">
          <span className="mb-1 block font-medium text-slate-600">Status</span>
          <select
            name="status"
            value={statusInput}
            onChange={(e) => setStatusInput(e.target.value)}
            className="w-full rounded-lg border border-slate-200 px-3 py-2"
          >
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
          <select
            name="severity"
            value={severityInput}
            onChange={(e) => setSeverityInput(e.target.value)}
            className="w-full rounded-lg border border-slate-200 px-3 py-2"
          >
            <option value="ALL">All Severities</option>
            <option value="CRITICAL">Critical Only</option>
            <option value="HIGH_MEDIUM">High & Medium</option>
            <option value="LOW">Low Only</option>
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block font-medium text-slate-600">Assigned Owner</span>
          <select
            name="ownerId"
            value={ownerInput}
            onChange={(e) => setOwnerInput(e.target.value)}
            className="w-full rounded-lg border border-slate-200 px-3 py-2"
          >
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
          <button
            type="submit"
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white"
          >
            Apply Filters
          </button>
          <Link
            to="/incidents"
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600"
          >
            Clear All
          </Link>
        </div>
      </form>
      <p className="mb-3 text-xs font-semibold tracking-wider text-slate-400 uppercase">
        Status: {status.replaceAll(",", ", ")} · Sort: newest first
      </p>
      {error ? (
        <p role="alert" className="rounded-lg bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </p>
      ) : loading && listData.items.length === 0 ? (
        <p className="text-sm text-slate-500">Loading incidents…</p>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <IncidentTable incidents={listData.items} dateMode="datetime" />
          <Pagination
            page={page}
            pages={listData.pages}
            total={listData.total}
            pageSize={4}
            extraQuery={extra}
            noun="incidents"
          />
        </div>
      )}
    </div>
  );
}
