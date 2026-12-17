"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { SERVICES, SEVERITIES } from "@/lib/constants";
import { severityLabel } from "@/lib/format";
import { request } from "@/lib/request";

export function ReportForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [severity, setSeverity] = useState("");
  const [service, setService] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const result = await request<{ incident: { id: string } }>("/api/incidents", "POST", {
      title,
      description,
      severity,
      service,
    });
    if (!result.ok) {
      setError(result.error);
      setLoading(false);
      return;
    }
    router.push(`/incidents/${result.data.incident.id}`);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <label className="block">
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-sm font-medium text-slate-800">
            Incident Title <span className="text-rose-500">*</span>
          </span>
          <span className="text-xs text-slate-400">{title.length} / 100</span>
        </div>
        <input
          value={title}
          maxLength={100}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="A clear, concise summary of the problem."
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
        />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-slate-800">
          Description <span className="text-rose-500">*</span>
        </span>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={6}
          placeholder="Include as much technical detail as possible for faster investigation."
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
        />
      </label>
      <div className="grid gap-6 md:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-slate-800">
            Severity Level <span className="text-rose-500">*</span>
          </span>
          <select
            value={severity}
            onChange={(e) => setSeverity(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
          >
            <option value="">Select severity...</option>
            {SEVERITIES.map((s) => (
              <option key={s} value={s}>
                {severityLabel(s)}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-slate-800">
            Affected Service <span className="text-rose-500">*</span>
          </span>
          <select
            value={service}
            onChange={(e) => setService(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
          >
            <option value="">Select service...</option>
            {SERVICES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-4 text-sm text-slate-600">
        <p className="font-semibold text-slate-800">Team Notification</p>
        <p className="mt-1">
          Submitting this form will automatically trigger an alert to the on-call engineer
          and create a dedicated Slack channel for incident response.
        </p>
      </div>
      {error ? <p className="text-sm text-rose-600">{error}</p> : null}
      <div className="flex items-center justify-end gap-3">
        <Link
          href="/incidents"
          className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm shadow-emerald-200 hover:bg-emerald-700 disabled:opacity-60"
        >
          {loading ? "Submitting…" : "Submit Incident"}
        </button>
      </div>
    </form>
  );
}
