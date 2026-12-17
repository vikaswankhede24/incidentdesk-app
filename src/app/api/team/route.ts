import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { initialsFromName } from "@/lib/format";
import bcrypt from "bcryptjs";

export async function GET() {
  const user = await requireApiUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const [members, onCall] = await Promise.all([
    prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        initials: true,
        slackHandle: true,
        timezone: true,
        availability: true,
      },
      orderBy: { name: "asc" },
    }),
    prisma.onCallSlot.findMany({
      include: { user: { select: { id: true, name: true, initials: true } } },
      orderBy: { date: "asc" },
    }),
  ]);
  return NextResponse.json({ members, onCall });
}

export async function POST(request: Request) {
  const user = await requireApiUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = (await request.json()) as {
    name?: string;
    email?: string;
    role?: string;
  };
  const name = body.name?.trim() ?? "";
  const email = body.email?.trim().toLowerCase() ?? "";
  const role = body.role?.trim() || "Engineer";
  if (!name || !email) {
    return NextResponse.json({ error: "Name and email are required." }, { status: 400 });
  }
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: "A member with that email already exists." }, { status: 409 });
  }
  const passwordHash = await bcrypt.hash("password123", 10);
  const member = await prisma.user.create({
    data: {
      id: crypto.randomUUID(),
      name,
      email,
      role,
      initials: initialsFromName(name),
      slackHandle: `@${email.split("@")[0]}`,
      timezone: "America/New_York (EDT)",
      availability: "AVAILABLE",
      passwordHash,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      initials: true,
      slackHandle: true,
      timezone: true,
      availability: true,
    },
  });
  return NextResponse.json({ member }, { status: 201 });
}
