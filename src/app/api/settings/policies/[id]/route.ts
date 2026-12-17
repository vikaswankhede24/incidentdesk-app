import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await requireApiUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const body = (await request.json()) as {
    name?: string;
    description?: string;
    steps?: string[] | string;
    status?: string;
  };
  const data: Record<string, string> = {};
  if (body.name?.trim()) data.name = body.name.trim();
  if (body.description !== undefined) data.description = body.description.trim();
  if (body.status) data.status = body.status === "PAUSED" ? "PAUSED" : "ACTIVE";
  if (body.steps !== undefined) {
    const steps = Array.isArray(body.steps)
      ? body.steps.map((s) => s.trim()).filter(Boolean)
      : body.steps.split("\n").map((s) => s.trim()).filter(Boolean);
    data.steps = JSON.stringify(steps);
  }
  const policy = await prisma.escalationPolicy.update({ where: { id }, data });
  return NextResponse.json({ policy });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await requireApiUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  await prisma.escalationPolicy.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
