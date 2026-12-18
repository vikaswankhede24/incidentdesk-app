// fetch wrapper that never throws, so forms and pages can handle errors cleanly.
export async function request(url, method = "GET", body) {
  try {
    const res = await fetch(url, {
      method,
      credentials: "include",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || data === null) {
      return {
        ok: false,
        status: res.status,
        error: data?.error ?? `Request failed (${res.status}).`,
      };
    }
    return { ok: true, status: res.status, data };
  } catch {
    return { ok: false, status: 0, error: "Could not reach the server." };
  }
}
