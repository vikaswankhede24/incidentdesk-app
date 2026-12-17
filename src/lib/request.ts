// fetch wrapper that never throws, so forms can show what went wrong.
export async function request<T = unknown>(
  url: string,
  method: "POST" | "PUT" | "PATCH" | "DELETE",
  body?: unknown,
): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  try {
    const res = await fetch(url, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || data === null) {
      return { ok: false, error: data?.error ?? `Request failed (${res.status}).` };
    }
    return { ok: true, data: data as T };
  } catch {
    return { ok: false, error: "Could not reach the server." };
  }
}
