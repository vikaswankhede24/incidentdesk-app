import { useCallback, useEffect, useState } from "react";
import { request } from "../lib/request.js";
import { SettingsPanel } from "../components/SettingsPanel.jsx";

export function SettingsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    const result = await request("/api/settings");
    if (!result.ok) {
      setError(result.error);
      setLoading(false);
      return;
    }
    setData(result.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return <p className="text-sm text-slate-500">Loading settings…</p>;
  }

  if (error) {
    return (
      <p role="alert" className="rounded-lg bg-rose-50 p-4 text-sm text-rose-700">
        {error}
      </p>
    );
  }

  if (!data?.setting) {
    return <p className="text-slate-500">Settings have not been seeded yet.</p>;
  }

  return (
    <div>
      <header className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Team Settings</h1>
        <p className="mt-1 text-sm text-slate-500">
          Configure how your team responds to system incidents.
        </p>
      </header>
      <SettingsPanel
        setting={data.setting}
        policies={data.policies}
        channels={data.channels}
        onRefresh={load}
      />
    </div>
  );
}
