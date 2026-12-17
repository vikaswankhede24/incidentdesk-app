import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, ExternalLink, Hash, Video } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { incidentInclude } from "@/lib/incidents";
import { StatusBadge } from "@/components/status-badge";
import { SeverityDot } from "@/components/severity-dot";
import { IncidentActions } from "@/components/incident-actions";
import { PostUpdate } from "@/components/post-update";
import { AssignOwner } from "@/components/assign-owner";
import { activityHeading, severityLabel } from "@/lib/format";
import { RelativeTime } from "@/components/relative-time";
import { LiveDuration } from "@/components/live-duration";

export default async function IncidentDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireUser();
  const { id } = await params;
  const incident = await prisma.incident.findFirst({
    where: { OR: [{ id }, { number: id }] },
    include: {
      ...incidentInclude(),
      updates: {
        include: { author: { select: { id: true, name: true, initials: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });
  if (!incident) notFound();
  const members = await prisma.user.findMany({
    select: { id: true, name: true, role: true, initials: true },
    orderBy: { name: "asc" },
  });
  const slackChannel = incident.slackChannel ?? "#incidents-alerts";
  const zoomHref = incident.zoomBridge?.startsWith("http")
    ? incident.zoomBridge
    : "https://zoom.us/j/incidentdesk";

  return (
    <div>
      <nav className="mb-4 flex items-center gap-2 text-sm text-slate-500">
        <Link href="/incidents" className="hover:text-slate-900">
          Incidents
        </Link>
        <ChevronRight className="h-3 w-3" />
        <span className="font-medium text-slate-900">{incident.number}</span>
      </nav>
      <header className="mb-8 flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {incident.title}
            </h1>
            <StatusBadge status={incident.status} />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-slate-500">
            <SeverityDot severity={incident.severity} />
            <span className="font-medium text-slate-700">
              {severityLabel(incident.severity)} Severity
            </span>
            <span className="h-1 w-1 rounded-full bg-slate-300" />
            <span>
              Reported <RelativeTime date={incident.createdAt} />
              {incident.reporter ? ` by ${incident.reporter.name}` : ""}
            </span>
            <span className="h-1 w-1 rounded-full bg-slate-300" />
            <span>{incident.number}</span>
          </div>
        </div>
        <IncidentActions id={incident.id} status={incident.status} />
      </header>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-3 text-lg font-bold text-slate-900">Incident Description</h2>
            <p className="text-sm leading-6 text-slate-600">{incident.description}</p>
            <p className="mt-4 text-sm text-slate-500">
              <span className="font-medium text-slate-700">Affected Service:</span>{" "}
              {incident.service}
            </p>
          </section>
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-bold text-slate-900">Incident Activity</h2>
            <PostUpdate id={incident.id} />
            <ol className="mt-6 space-y-5">
              {incident.updates.map((update) => (
                <li key={update.id} className="border-l-2 border-slate-100 pl-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-slate-800">
                      {activityHeading(update.type)}
                    </p>
                    <p className="text-xs text-slate-400">
                      <RelativeTime date={update.createdAt} />
                    </p>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">{update.body}</p>
                  {update.author ? (
                    <p className="mt-1 text-xs text-slate-400">{update.author.name}</p>
                  ) : null}
                </li>
              ))}
            </ol>
          </section>
        </div>
        <aside className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-bold text-slate-900">Incident Details</h2>
            <dl className="space-y-4 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-slate-500">Status</dt>
                <dd>
                  <StatusBadge status={incident.status} />
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-500">Severity</dt>
                <dd>
                  <SeverityDot severity={incident.severity} />
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-500">Total Duration</dt>
                <dd className="font-medium text-slate-800">
                  <LiveDuration startedAt={incident.createdAt} endedAt={incident.resolvedAt} />
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-500">Affected Users</dt>
                <dd className="font-medium text-slate-800">
                  {incident.affectedUsersPerMin
                    ? `~${incident.affectedUsersPerMin.toLocaleString()}/min`
                    : "—"}
                </dd>
              </div>
            </dl>
          </section>
          <AssignOwner
            incidentId={incident.id}
            owner={incident.owner}
            members={members}
          />
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="mb-4 text-sm font-bold tracking-wider text-slate-400 uppercase">
              Communications
            </h3>
            <div className="space-y-3">
              <a
                href={`https://slack.com/app_redirect?channel=${encodeURIComponent(slackChannel.replace(/^#/, ""))}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3 hover:bg-slate-100"
              >
                <Hash className="h-5 w-5 text-slate-600" />
                <div className="flex-1">
                  <p className="text-xs font-bold text-slate-900">{slackChannel}</p>
                  <p className="text-[10px] text-slate-500">Slack Channel</p>
                </div>
                <ExternalLink className="h-4 w-4 text-slate-400" />
              </a>
              <a
                href={zoomHref}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3 hover:bg-slate-100"
              >
                <Video className="h-5 w-5 text-slate-600" />
                <div className="flex-1">
                  <p className="text-xs font-bold text-slate-900">Join War Room</p>
                  <p className="text-[10px] text-slate-500">Zoom Bridge</p>
                </div>
                <ExternalLink className="h-4 w-4 text-slate-400" />
              </a>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
