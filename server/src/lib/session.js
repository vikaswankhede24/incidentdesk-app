import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "incidentdesk_session";

function secret() {
  const value = process.env.AUTH_SECRET;
  if (!value || value === "change-me" || value === "incidentdesk-dev-secret") {
    throw new Error("Set AUTH_SECRET in .env to a long random value.");
  }
  return value;
}

export function cookieOptions(maxAge = 60 * 60 * 24 * 7 * 1000) {
  return {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge,
  };
}

export function signSession(userId) {
  const payload = Buffer.from(
    JSON.stringify({ sub: userId, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 }),
  ).toString("base64url");
  const sig = createHmac("sha256", secret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySession(token) {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = createHmac("sha256", secret()).update(payload).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (data.exp < Date.now()) return null;
    return data.sub;
  } catch {
    return null;
  }
}
