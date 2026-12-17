import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await requireApiUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const incident = await prisma.incident.findFirst({
    where: { OR: [{ id }, { number: id }] },
  });
  if (!incident) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const body = (await request.json()) as { body?: string };
  const text = body.body?.trim() ?? "";
  if (!text) return NextResponse.json({ error: "Update cannot be empty." }, { status: 400 });
  const update = await prisma.incidentUpdate.create({
    data: {
      incidentId: incident.id,
      type: "COMMENT",
      body: text,
      authorId: user.id,
    },
    include: { author: { select: { id: true, name: true, initials: true } } },
  });
  return NextResponse.json({ update }, { status: 201 });
}
