import { useState } from "react";
import { request } from "../lib/request.js";

export function IncidentActions({ id, status, onUpdated }) {
  const [loading, setLoading] = useState(null);
  const [error, setError] = useState("");

  async function act(action) {
    setLoading(action);
    setError("");
    const result = await request(`/api/incidents/${id}`, "PATCH", { action });
    setLoading(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onUpdated?.(result.data.incident);
  }

  const open = status === "OPEN" || status === "INVESTIGATING";

  return (
    <div className="flex flex-wrap items-center gap-3">
      {error ? (
        <p role="alert" className="w-full text-sm text-rose-600">
          {error}
        </p>
      ) : null}
      {open ? (
        <button
          type="button"
          disabled={loading !== null || status === "INVESTIGATING"}
          onClick={() => act("acknowledge")}
          className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          {loading === "acknowledge" ? "…" : "Acknowledge"}
        </button>
      ) : null}
      {open ? (
        <button
          type="button"
          disabled={loading !== null}
          onClick={() => act("resolve")}
          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm shadow-emerald-200 hover:bg-emerald-700 disabled:opacity-50"
        >
          {loading === "resolve" ? "…" : "Resolve"}
        </button>
      ) : status === "RESOLVED" ? (
        <button
          type="button"
          disabled={loading !== null}
          onClick={() => act("close")}
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          Close incident
        </button>
      ) : null}
    </div>
  );
}
