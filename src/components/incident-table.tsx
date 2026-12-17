import Link from "next/link";
import { MoreHorizontal } from "lucide-react";
import { StatusBadge } from "./status-badge";
import { SeverityDot } from "./severity-dot";
import { Avatar } from "./avatar";
import { formatDateTime } from "@/lib/format";
import { RelativeTime } from "./relative-time";

type IncidentRow = {
  id: string;
  number: string;
  title: string;
  description: string;
  status: string;
  severity: string;
  createdAt: Date | string;
  resolvedAt?: Date | string | null;
  owner: { name: string; initials: string } | null;
};

export function IncidentTable({
  incidents,
  dateMode = "relative",
  showDuration = false,
}: {
  incidents: IncidentRow[];
  dateMode?: "relative" | "datetime" | "short";
  showDuration?: boolean;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <thead className="bg-slate-50/50">
          <tr className="text-[13px] font-semibold tracking-wider text-slate-500 uppercase">
            <th className="px-6 py-4">Incident Title</th>
            <th className="px-6 py-4">Status</th>
            <th className="px-6 py-4">Severity</th>
            <th className="px-6 py-4">Owner</th>
            <th className="px-6 py-4">{showDuration ? "Resolution Date" : "Reported"}</th>
            {showDuration ? <th className="px-6 py-4">Duration</th> : null}
            <th className="px-6 py-4 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {incidents.map((incident) => (
            <tr
              key={incident.id}
              className="group cursor-pointer transition-colors hover:bg-slate-50/50"
            >
              <td className="px-6 py-5">
                <Link href={`/incidents/${incident.id}`} className="flex flex-col">
                  <span className="text-sm font-semibold text-slate-900">
                    {incident.title}
                  </span>
                  <span className="mt-1 text-xs text-slate-400">
                    {incident.number} • {incident.description.slice(0, 72)}
                    {incident.description.length > 72 ? "…" : ""}
                  </span>
                </Link>
              </td>
              <td className="px-6 py-5">
                <StatusBadge status={incident.status} />
              </td>
              <td className="px-6 py-5">
                <SeverityDot severity={incident.severity} />
              </td>
              <td className="px-6 py-5">
                {incident.owner ? (
                  <div className="flex items-center gap-2">
                    <Avatar initials={incident.owner.initials} />
                    <span className="text-sm text-slate-600">
                      {incident.owner.name.split(" ")[0]}{" "}
                      {incident.owner.name.split(" ")[1]?.[0]}.
                    </span>
                  </div>
                ) : (
                  <span className="text-sm text-slate-400 italic">Unassigned</span>
                )}
              </td>
              <td className="px-6 py-5">
                <span className="text-sm text-slate-500">
                  {dateMode === "relative" ? (
                    <RelativeTime date={incident.createdAt} />
                  ) : (
                    formatDateTime(
                      showDuration ? incident.resolvedAt ?? incident.createdAt : incident.createdAt,
                    )
                  )}
                </span>
              </td>
              {showDuration ? (
                <td className="px-6 py-5 text-sm text-slate-600">
                  {incident.resolvedAt
                    ? formatDurationBetween(incident.createdAt, incident.resolvedAt)
                    : "—"}
                </td>
              ) : null}
              <td className="px-6 py-5 text-right">
                <Link
                  href={`/incidents/${incident.id}`}
                  className="inline-flex p-2 text-slate-400 transition-colors hover:text-slate-900"
                >
                  <MoreHorizontal className="h-5 w-5" />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function formatDurationBetween(start: Date | string, end: Date | string) {
  const ms = new Date(end).getTime() - new Date(start).getTime();
  const totalMins = Math.round(ms / 60000);
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hours === 0) return `${mins}m`;
  return `${hours}h ${mins}m`;
}
