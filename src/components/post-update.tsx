"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { request } from "@/lib/request";

export function PostUpdate({ id }: { id: string }) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setLoading(true);
    setError("");
    const result = await request(`/api/incidents/${id}/updates`, "POST", { body });
    setLoading(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setBody("");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-wrap gap-3">
      <input
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="Post Update"
        className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
      />
      <button
        type="submit"
        disabled={loading}
        className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
      >
        Post
      </button>
      {error ? <p role="alert" className="w-full text-sm text-rose-600">{error}</p> : null}
    </form>
  );
}
