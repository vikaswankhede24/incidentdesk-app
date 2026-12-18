import { useState } from "react";
import { Pencil } from "lucide-react";
import { Avatar } from "./Avatar.jsx";
import { request } from "../lib/request.js";

export function AssignOwner({ incidentId, owner, members, onUpdated }) {
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function assign(ownerId) {
    setLoading(true);
    setError("");
    const result = await request(`/api/incidents/${incidentId}`, "PATCH", {
      ownerId: ownerId || null,
    });
    setLoading(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setEditing(false);
    onUpdated?.(result.data.incident);
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h3 className="mb-4 text-sm font-bold tracking-wider text-slate-400 uppercase">
        Assigned Owner
      </h3>
      <div className="flex items-center gap-4">
        {owner ? (
          <>
            <Avatar initials={owner.initials} size="md" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-slate-900">{owner.name}</p>
              <p className="text-xs text-slate-500">{owner.role}</p>
            </div>
          </>
        ) : (
          <p className="flex-1 text-sm text-slate-400 italic">Unassigned</p>
        )}
        <button
          type="button"
          onClick={() => setEditing((v) => !v)}
          className="rounded-lg p-2 text-slate-400 hover:text-slate-900"
          aria-label="Change owner"
        >
          <Pencil className="h-4 w-4" />
        </button>
      </div>
      {editing ? (
        <select
          disabled={loading}
          value={owner?.id ?? ""}
          onChange={(e) => assign(e.target.value)}
          className="mt-4 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
        >
          <option value="">Unassigned</option>
          {members.map((member) => (
            <option key={member.id} value={member.id}>
              {member.name}
            </option>
          ))}
        </select>
      ) : null}
      {error ? (
        <p role="alert" className="mt-3 text-sm text-rose-600">
          {error}
        </p>
      ) : null}
    </section>
  );
}
