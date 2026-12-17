import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { incidentInclude } from "@/lib/incidents";
import { STATUSES } from "@/lib/constants";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await requireApiUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const incident = await prisma.incident.findFirst({
    where: { OR: [{ id }, { number: id }] },
    include: {
      ...incidentInclude(),
      updates: {
        include: { author: { select: { id: true, name: true, initials: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });
  if (!incident) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ incident });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await requireApiUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const existing = await prisma.incident.findFirst({
    where: { OR: [{ id }, { number: id }] },
  });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = (await request.json()) as {
    status?: string;
    ownerId?: string | null;
    action?: "acknowledge" | "resolve" | "close";
  };

  const data: {
    status?: string;
    ownerId?: string | null;
    acknowledgedAt?: Date;
    resolvedAt?: Date;
  } = {};
  let updateType = "STATUS";
  let updateBody = "";

  if (body.action === "acknowledge") {
    data.status = "INVESTIGATING";
    data.acknowledgedAt = existing.acknowledgedAt ?? new Date();
    if (!existing.ownerId) data.ownerId = user.id;
    updateType = "STATUS:INVESTIGATING";
    updateBody = `${user.name} acknowledged the incident. Status changed to Investigating.`;
  } else if (body.action === "resolve") {
    data.status = "RESOLVED";
    data.resolvedAt = new Date();
    updateType = "STATUS:RESOLVED";
    updateBody = `${user.name} marked the incident as resolved.`;
  } else if (body.action === "close") {
    data.status = "CLOSED";
    data.resolvedAt = existing.resolvedAt ?? new Date();
    updateType = "STATUS:CLOSED";
    updateBody = `${user.name} closed the incident.`;
  } else {
    if (body.status && STATUSES.includes(body.status as (typeof STATUSES)[number])) {
      data.status = body.status;
      updateType = `STATUS:${body.status}`;
      updateBody = `Status changed to ${body.status.toLowerCase()}.`;
    }
    if (body.ownerId !== undefined) {
      data.ownerId = body.ownerId;
      updateType = "ASSIGNMENT";
      if (body.ownerId) {
        const owner = await prisma.user.findUnique({
          where: { id: body.ownerId },
          select: { name: true },
        });
        updateBody = `Incident was assigned to ${owner?.name ?? "a new owner"}.`;
      } else {
        updateBody = "Incident unassigned.";
      }
    }
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "No changes provided." }, { status: 400 });
  }

  await prisma.incident.update({
    where: { id: existing.id },
    data,
  });

  if (updateBody) {
    await prisma.incidentUpdate.create({
      data: {
        incidentId: existing.id,
        type: updateType,
        body: updateBody,
        authorId: user.id,
      },
    });
  }

  const incident = await prisma.incident.findUnique({
    where: { id: existing.id },
    include: {
      ...incidentInclude(),
      updates: {
        include: { author: { select: { id: true, name: true, initials: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  return NextResponse.json({ incident });
}
