import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "./prisma";
import { SESSION_COOKIE, verifySession } from "./session";

export { SESSION_COOKIE, signSession, verifySession } from "./session";

const userSelect = {
  id: true,
  email: true,
  name: true,
  role: true,
  initials: true,
  slackHandle: true,
  timezone: true,
  availability: true,
  phone: true,
} as const;

export async function getCurrentUser() {
  const jar = await cookies();
  const userId = verifySession(jar.get(SESSION_COOKIE)?.value);
  if (!userId) return null;
  return prisma.user.findUnique({
    where: { id: userId },
    select: userSelect,
  });
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireApiUser() {
  return getCurrentUser();
}
