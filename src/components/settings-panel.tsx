"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { request } from "@/lib/request";

type Setting = {
  emailAlerts: boolean;
  smsAlerts: boolean;
  incidentTypes: string;
  slackConnected: boolean;
  slackWorkspace: string;
  slackAuthorizedBy: string;
  slackAuthorizedAt: string;
  defaultChannel: string;
  criticalMentions: string;
  zoomDefaultUrl: string;
};

type Policy = {
  id: string;
  name: string;
  status: string;
  description: string;
  steps: string;
};

type Channel = {
  id: string;
  type: string;
  value: string;
  label: string;
  verified: boolean;
  primary: boolean;
};

export function SettingsPanel({
  setting,
  policies,
  channels,
}: {
  setting: Setting;
  policies: Policy[];
  channels: Channel[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"notifications" | "integrations" | "escalation" | "alerts">(
    "notifications",
  );
  const [form, setForm] = useState(setting);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [policyForm, setPolicyForm] = useState({
    name: "",
    description: "",
    steps: "",
    status: "ACTIVE",
  });
  const [editingPolicy, setEditingPolicy] = useState<string | null>(null);
  const [channelForm, setChannelForm] = useState({ type: "EMAIL", value: "", label: "" });
  const [editingChannel, setEditingChannel] = useState<string | null>(null);

  // Runs a request and shows its error, if any. Returns true on success.
  async function send(url: string, method: "POST" | "PUT" | "PATCH" | "DELETE", body?: unknown) {
    setError("");
    const result = await request(url, method, body);
    if (!result.ok) setError(result.error);
    return result.ok;
  }

  async function save() {
    setSaved(false);
    if (!(await send("/api/settings", "PUT", form))) return;
    setSaved(true);
    router.refresh();
    setTimeout(() => setSaved(false), 2000);
  }

  async function toggleSlack() {
    const next = { ...form, slackConnected: !form.slackConnected };
    setError("");
    const result = await request<{ setting: Setting }>("/api/settings", "PUT", next);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setForm(result.data.setting);
    router.refresh();
  }

  async function createPolicy() {
    if (!(await send("/api/settings/policies", "POST", policyForm))) return;
    setPolicyForm({ name: "", description: "", steps: "", status: "ACTIVE" });
    router.refresh();
  }

  async function savePolicy(policy: Policy, patch: Partial<Policy> & { stepsText?: string }) {
    const ok = await send(`/api/settings/policies/${policy.id}`, "PATCH", {
      name: patch.name ?? policy.name,
      description: patch.description ?? policy.description,
      status: patch.status ?? policy.status,
      steps: patch.stepsText ?? (JSON.parse(policy.steps) as string[]).join("\n"),
    });
    if (!ok) return;
    setEditingPolicy(null);
    router.refresh();
  }

  async function deletePolicy(id: string) {
    if (!(await send(`/api/settings/policies/${id}`, "DELETE"))) return;
    router.refresh();
  }

  async function createChannel() {
    if (!(await send("/api/settings/channels", "POST", channelForm))) return;
    setChannelForm({ type: "EMAIL", value: "", label: "" });
    router.refresh();
  }

  async function saveChannel(channel: Channel, patch: Partial<Channel>) {
    if (!(await send(`/api/settings/channels/${channel.id}`, "PATCH", { ...channel, ...patch }))) return;
    setEditingChannel(null);
    router.refresh();
  }

  async function deleteChannel(id: string) {
    if (!(await send(`/api/settings/channels/${id}`, "DELETE"))) return;
    router.refresh();
  }

  const tabs = [
    { id: "notifications", label: "Notifications" },
    { id: "integrations", label: "Integrations" },
    { id: "escalation", label: "Escalation Policies" },
    { id: "alerts", label: "Alert Channels" },
  ] as const;

  return (
    <div>
      <div className="mb-8 flex gap-6 border-b border-slate-200">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`pb-4 text-sm font-medium transition-colors ${
              tab === t.id
                ? "border-b-2 border-emerald-600 text-emerald-600"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error ? (
        <p role="alert" className="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </p>
      ) : null}

      {tab === "notifications" ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Personal Notifications</h2>
          <p className="mt-1 text-sm text-slate-500">Choose when and how you want to be alerted.</p>
          <Toggle
            label="Email Alerts"
            description="Receive detailed incident reports via email."
            checked={form.emailAlerts}
            onChange={(emailAlerts) => setForm({ ...form, emailAlerts })}
          />
          <Toggle
            label="SMS Alerts"
            description="Urgent text messages for critical incidents."
            checked={form.smsAlerts}
            onChange={(smsAlerts) => setForm({ ...form, smsAlerts })}
          />
          <div className="mt-6">
            <p className="mb-2 text-sm font-medium text-slate-800">Incident Types</p>
            <select
              value={form.incidentTypes}
              onChange={(e) => setForm({ ...form, incidentTypes: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="ALL">All Incidents</option>
              <option value="CRITICAL_HIGH">Critical & High Severity Only</option>
              <option value="ASSIGNED">Only Incidents Assigned to Me</option>
            </select>
          </div>
          <button
            type="button"
            onClick={save}
            className="mt-6 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-700"
          >
            {saved ? "Saved" : "Save Changes"}
          </button>
        </section>
      ) : null}

      {tab === "integrations" ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Slack Integration</h2>
          <p className="mt-1 text-sm text-slate-500">
            Sync incident updates directly to your Slack channels.
          </p>
          <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-4">
            <div>
              <p className="font-medium text-slate-800">
                {form.slackConnected ? "Connected" : "Disconnected"}
              </p>
              <p className="text-sm text-slate-500">{form.slackWorkspace}</p>
              <p className="text-xs text-slate-400">
                Authorized by {form.slackAuthorizedBy} on{" "}
                {new Date(form.slackAuthorizedAt).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </p>
            </div>
            <button
              type="button"
              onClick={toggleSlack}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium"
            >
              {form.slackConnected ? "Disconnect" : "Connect"}
            </button>
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <label className="block text-sm">
              <span className="mb-1 block font-medium">Workspace</span>
              <input
                value={form.slackWorkspace}
                onChange={(e) => setForm({ ...form, slackWorkspace: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2"
              />
            </label>
            <label className="block text-sm">
              <span className="mb-1 block font-medium">Default Notification Channel</span>
              <input
                value={form.defaultChannel}
                onChange={(e) => setForm({ ...form, defaultChannel: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2"
              />
            </label>
            <label className="block text-sm">
              <span className="mb-1 block font-medium">Critical Mentions</span>
              <select
                value={form.criticalMentions}
                onChange={(e) => setForm({ ...form, criticalMentions: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2"
              >
                <option>@here</option>
                <option>@channel</option>
                <option>None</option>
              </select>
            </label>
            <label className="block text-sm">
              <span className="mb-1 block font-medium">Default Zoom War Room</span>
              <input
                value={form.zoomDefaultUrl}
                onChange={(e) => setForm({ ...form, zoomDefaultUrl: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2"
              />
            </label>
          </div>
          <div className="mt-4 flex gap-3">
            <a
              href={`https://slack.com/app_redirect?channel=${encodeURIComponent(form.defaultChannel.replace(/^#/, ""))}`}
              target="_blank"
              rel="noreferrer"
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Open Slack channel
            </a>
            <a
              href={form.zoomDefaultUrl}
              target="_blank"
              rel="noreferrer"
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Open Zoom room
            </a>
          </div>
          <button
            type="button"
            onClick={save}
            className="mt-6 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white"
          >
            {saved ? "Saved" : "Save Changes"}
          </button>
        </section>
      ) : null}

      {tab === "escalation" ? (
        <section>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Escalation Policies</h2>
              <p className="text-sm text-slate-500">
                Define who gets notified when incidents aren&apos;t acknowledged.
              </p>
            </div>
          </div>
          <div className="mb-6 space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-semibold text-slate-800">New Policy</p>
            <input
              value={policyForm.name}
              onChange={(e) => setPolicyForm({ ...policyForm, name: e.target.value })}
              placeholder="Policy name"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              value={policyForm.description}
              onChange={(e) => setPolicyForm({ ...policyForm, description: e.target.value })}
              placeholder="Description"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
            <textarea
              value={policyForm.steps}
              onChange={(e) => setPolicyForm({ ...policyForm, steps: e.target.value })}
              placeholder="One escalation step per line"
              className="min-h-24 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
            <div className="flex gap-3">
              <select
                value={policyForm.status}
                onChange={(e) => setPolicyForm({ ...policyForm, status: e.target.value })}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="ACTIVE">Active</option>
                <option value="PAUSED">Paused</option>
              </select>
              <button
                type="button"
                onClick={createPolicy}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white"
              >
                Create Policy
              </button>
            </div>
          </div>
          <div className="space-y-4">
            {policies.map((policy) => {
              const steps = JSON.parse(policy.steps) as string[];
              const editing = editingPolicy === policy.id;
              return (
                <div
                  key={policy.id}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                  {editing ? (
                    <PolicyEditor
                      policy={policy}
                      steps={steps}
                      onCancel={() => setEditingPolicy(null)}
                      onSave={(patch) => savePolicy(policy, patch)}
                    />
                  ) : (
                    <>
                      <div className="flex items-center justify-between">
                        <h3 className="font-bold text-slate-900">{policy.name}</h3>
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                            policy.status === "ACTIVE"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {policy.status === "ACTIVE" ? "Active" : "Paused"}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-slate-500">{policy.description}</p>
                      <ol className="mt-4 space-y-1 text-sm text-slate-700">
                        {steps.map((step, i) => (
                          <li key={`${policy.id}-${i}`}>
                            {i + 1}. {step}
                          </li>
                        ))}
                      </ol>
                      <div className="mt-4 flex gap-3">
                        <button
                          type="button"
                          onClick={() => setEditingPolicy(policy.id)}
                          className="text-sm font-medium text-slate-600"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            savePolicy(policy, {
                              status: policy.status === "ACTIVE" ? "PAUSED" : "ACTIVE",
                            })
                          }
                          className="text-sm font-medium text-slate-600"
                        >
                          {policy.status === "ACTIVE" ? "Pause" : "Activate"}
                        </button>
                        <button
                          type="button"
                          onClick={() => deletePolicy(policy.id)}
                          className="text-sm font-medium text-rose-600"
                        >
                          Delete
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {tab === "alerts" ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Alert Channels</h2>
          <p className="mt-1 text-sm text-slate-500">Manage your verified contact methods.</p>
          <div className="mt-4 divide-y divide-slate-100">
            {channels.map((channel) =>
              editingChannel === channel.id ? (
                <ChannelEditor
                  key={channel.id}
                  channel={channel}
                  onCancel={() => setEditingChannel(null)}
                  onSave={(patch) => saveChannel(channel, patch)}
                />
              ) : (
                <div key={channel.id} className="flex items-center justify-between py-4">
                  <div>
                    <p className="font-medium text-slate-800">{channel.value}</p>
                    <p className="text-xs text-slate-400">
                      {channel.label} {channel.verified ? "• Verified" : ""}
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setEditingChannel(channel.id)}
                      className="text-sm font-medium text-slate-500"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteChannel(channel.id)}
                      className="text-sm font-medium text-rose-600"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ),
            )}
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-4">
            <select
              value={channelForm.type}
              onChange={(e) => setChannelForm({ ...channelForm, type: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="EMAIL">Email</option>
              <option value="SMS">SMS</option>
              <option value="SLACK">Slack</option>
              <option value="ZOOM">Zoom</option>
            </select>
            <input
              value={channelForm.value}
              onChange={(e) => setChannelForm({ ...channelForm, value: e.target.value })}
              placeholder="Address or number"
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm md:col-span-2"
            />
            <input
              value={channelForm.label}
              onChange={(e) => setChannelForm({ ...channelForm, label: e.target.value })}
              placeholder="Label"
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <button
            type="button"
            onClick={createChannel}
            className="mt-3 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium"
          >
            Add Alert Channel
          </button>
        </section>
      ) : null}
    </div>
  );
}

function PolicyEditor({
  policy,
  steps,
  onCancel,
  onSave,
}: {
  policy: Policy;
  steps: string[];
  onCancel: () => void;
  onSave: (patch: Partial<Policy> & { stepsText?: string }) => void;
}) {
  const [name, setName] = useState(policy.name);
  const [description, setDescription] = useState(policy.description);
  const [stepsText, setStepsText] = useState(steps.join("\n"));
  const [status, setStatus] = useState(policy.status);
  return (
    <div className="space-y-3">
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
      />
      <input
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
      />
      <textarea
        value={stepsText}
        onChange={(e) => setStepsText(e.target.value)}
        className="min-h-24 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
      />
      <select
        value={status}
        onChange={(e) => setStatus(e.target.value)}
        className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
      >
        <option value="ACTIVE">Active</option>
        <option value="PAUSED">Paused</option>
      </select>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => onSave({ name, description, status, stepsText })}
          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm text-white"
        >
          Save
        </button>
        <button type="button" onClick={onCancel} className="rounded-lg border px-4 py-2 text-sm">
          Cancel
        </button>
      </div>
    </div>
  );
}

function ChannelEditor({
  channel,
  onCancel,
  onSave,
}: {
  channel: Channel;
  onCancel: () => void;
  onSave: (patch: Partial<Channel>) => void;
}) {
  const [value, setValue] = useState(channel.value);
  const [label, setLabel] = useState(channel.label);
  const [type, setType] = useState(channel.type);
  return (
    <div className="grid gap-3 py-4 md:grid-cols-4">
      <select
        value={type}
        onChange={(e) => setType(e.target.value)}
        className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
      >
        <option value="EMAIL">Email</option>
        <option value="SMS">SMS</option>
        <option value="SLACK">Slack</option>
        <option value="ZOOM">Zoom</option>
      </select>
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="rounded-lg border border-slate-200 px-3 py-2 text-sm md:col-span-2"
      />
      <input
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
      />
      <div className="flex gap-2 md:col-span-4">
        <button
          type="button"
          onClick={() => onSave({ value, label, type })}
          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm text-white"
        >
          Save
        </button>
        <button type="button" onClick={onCancel} className="rounded-lg border px-4 py-2 text-sm">
          Cancel
        </button>
      </div>
    </div>
  );
}

function Toggle({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="mt-5 flex items-center justify-between border-b border-slate-100 pb-5">
      <div>
        <p className="font-medium text-slate-800">{label}</p>
        <p className="text-sm text-slate-500">{description}</p>
      </div>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 rounded-full transition-colors ${
          checked ? "bg-emerald-500" : "bg-slate-300"
        }`}
      >
        <span
          className="absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform"
          style={{ left: checked ? "22px" : "2px" }}
        />
      </button>
    </div>
  );
}
