import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ChevronRight, ExternalLink, Hash, Video } from "lucide-react";
import { activityHeading, severityLabel } from "../lib/format.js";
import { request } from "../lib/request.js";
import { StatusBadge } from "../components/StatusBadge.jsx";
import { SeverityDot } from "../components/SeverityDot.jsx";
import { IncidentActions } from "../components/IncidentActions.jsx";
import { PostUpdate } from "../components/PostUpdate.jsx";
import { AssignOwner } from "../components/AssignOwner.jsx";
import { RelativeTime } from "../components/RelativeTime.jsx";
import { LiveDuration } from "../components/LiveDuration.jsx";

export function IncidentDetailsPage() {
  const { id } = useParams();
  const [incident, setIncident] = useState(null);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);

  const load = useCallback(async () => {
    setError("");
    setNotFound(false);
    const [incRes, teamRes] = await Promise.all([
      request(`/api/incidents/${id}`),
      request("/api/team"),
    ]);
    if (!incRes.ok) {
      if (incRes.status === 404) setNotFound(true);
      else setError(incRes.error);
      setLoading(false);
      return;
    }
    setIncident(incRes.data.incident);
    if (teamRes.ok) {
      setMembers(teamRes.data.members);
    }
    setLoading(false);
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return <p className="text-sm text-slate-500">Loading incident…</p>;
  }

  if (notFound) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <h1 className="text-xl font-bold text-slate-900">Incident not found</h1>
        <p className="mt-2 text-sm text-slate-500">
          The requested incident could not be located.
        </p>
        <Link
          to="/incidents"
          className="mt-4 inline-block rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white"
        >
          Back to incidents
        </Link>
      </div>
    );
  }

  if (error || !incident) {
    return (
      <p role="alert" className="rounded-lg bg-rose-50 p-4 text-sm text-rose-700">
        {error || "Unable to load incident."}
      </p>
    );
  }

  const slackChannel = incident.slackChannel ?? "#incidents-alerts";
  const zoomHref = incident.zoomBridge?.startsWith("http")
    ? incident.zoomBridge
    : "https://zoom.us/j/incidentdesk";

  return (
    <div>
      <nav className="mb-4 flex items-center gap-2 text-sm text-slate-500">
        <Link to="/incidents" className="hover:text-slate-900">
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
        <IncidentActions
          id={incident.id}
          status={incident.status}
          onUpdated={(updated) => setIncident(updated)}
        />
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
            <PostUpdate
              id={incident.id}
              onPosted={(update) =>
                setIncident((prev) =>
                  prev ? { ...prev, updates: [update, ...(prev.updates ?? [])] } : prev,
                )
              }
            />
            <ol className="mt-6 space-y-5">
              {(incident.updates ?? []).map((update) => (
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
            onUpdated={(updated) => setIncident(updated)}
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
