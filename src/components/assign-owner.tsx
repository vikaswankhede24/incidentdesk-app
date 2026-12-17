"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil } from "lucide-react";
import { Avatar } from "./avatar";
import { request } from "@/lib/request";

type Member = { id: string; name: string; role: string; initials: string };

export function AssignOwner({
  incidentId,
  owner,
  members,
}: {
  incidentId: string;
  owner: Member | null;
  members: Member[];
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function assign(ownerId: string) {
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
    router.refresh();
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
          <p className="flex-1 text-sm italic text-slate-400">Unassigned</p>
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
          defaultValue={owner?.id ?? ""}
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
      {error ? <p role="alert" className="mt-3 text-sm text-rose-600">{error}</p> : null}
    </section>
  );
}
