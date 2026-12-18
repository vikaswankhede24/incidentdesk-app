import { useCallback, useEffect, useState } from "react";
import { MessageSquare, Phone, Monitor } from "lucide-react";
import { request } from "../lib/request.js";
import { Avatar } from "../components/Avatar.jsx";
import { AddMember } from "../components/AddMember.jsx";

const availabilityStyles = {
  ON_CALL: "bg-emerald-50 text-emerald-700",
  AVAILABLE: "bg-sky-50 text-sky-700",
  IN_MEETING: "bg-amber-50 text-amber-700",
  OFF_HOURS: "bg-slate-100 text-slate-500",
};

const availabilityLabel = {
  ON_CALL: "On Call",
  AVAILABLE: "Available",
  IN_MEETING: "In Meeting",
  OFF_HOURS: "Off Hours",
};

export function TeamPage() {
  const [members, setMembers] = useState([]);
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    const result = await request("/api/team");
    if (!result.ok) {
      setError(result.error);
      setLoading(false);
      return;
    }
    setMembers(result.data.members);
    setSlots(result.data.onCall);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return <p className="text-sm text-slate-500">Loading team…</p>;
  }

  if (error) {
    return (
      <p role="alert" className="rounded-lg bg-rose-50 p-4 text-sm text-rose-700">
        {error}
      </p>
    );
  }

  const onCall = members.find((m) => m.availability === "ON_CALL") ?? members[0];

  return (
    <div>
      <header className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Team Members</h1>
          <p className="mt-1 text-sm text-slate-500">
            Engineering team directory and on-call rotation
          </p>
        </div>
        <AddMember onAdded={() => load()} />
      </header>
      {onCall ? (
        <div className="mb-8 rounded-2xl border border-emerald-100 bg-emerald-50/50 p-6">
          <p className="text-xs font-semibold tracking-wider text-emerald-700 uppercase">
            Current On-Call
          </p>
          <div className="mt-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Avatar initials={onCall.initials} size="lg" />
              <div>
                <p className="font-bold text-slate-900">{onCall.name}</p>
                <p className="text-sm text-slate-500">
                  On Call — Next 4h • Handoff at 18:00 (EDT)
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <span className="rounded-lg border border-slate-200 bg-white p-2 text-slate-500">
                <MessageSquare className="h-4 w-4" />
              </span>
              <span className="rounded-lg border border-slate-200 bg-white p-2 text-slate-500">
                <Phone className="h-4 w-4" />
              </span>
              <span className="rounded-lg border border-slate-200 bg-white p-2 text-slate-500">
                <Monitor className="h-4 w-4" />
              </span>
            </div>
          </div>
        </div>
      ) : null}
      <div className="mb-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {members.map((member) => (
          <article
            key={member.id}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <Avatar initials={member.initials} size="md" />
                <div>
                  <p className="font-semibold text-slate-900">{member.name}</p>
                  <p className="text-xs text-slate-500">{member.role}</p>
                </div>
              </div>
              <span
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${availabilityStyles[member.availability]}`}
              >
                {availabilityLabel[member.availability] ?? member.availability}
              </span>
            </div>
            <dl className="mt-4 space-y-1 text-sm text-slate-500">
              <p>{member.email}</p>
              <p>{member.slackHandle}</p>
              <p>{member.timezone}</p>
            </dl>
          </article>
        ))}
      </div>
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-bold text-slate-900">On-Call Schedule</h2>
        <div className="grid grid-cols-7 gap-3">
          {slots.map((slot) => (
            <div key={slot.id} className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-center">
              <p className="text-xs font-medium text-slate-400">{slot.label}</p>
              <p className="mt-2 text-sm font-semibold text-slate-800">
                {slot.user?.name?.split(" ")[0]} {slot.user?.name?.split(" ")[1]?.[0]}.
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
