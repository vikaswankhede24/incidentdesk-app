import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { listIncidents, nextIncidentNumber, incidentInclude } from "@/lib/incidents";
import { SEVERITIES, SERVICES } from "@/lib/constants";

export async function GET(request: Request) {
  const user = await requireApiUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(request.url);
  const result = await listIncidents({
    q: searchParams.get("q") ?? undefined,
    status: searchParams.get("status") ?? undefined,
    severity: searchParams.get("severity") ?? undefined,
    ownerId: searchParams.get("ownerId") ?? undefined,
    page: Number(searchParams.get("page") ?? 1),
    scope: (searchParams.get("scope") as "active" | "history" | "all") || "all",
  });
  return NextResponse.json(result);
}

export async function POST(request: Request) {
  const user = await requireApiUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = (await request.json()) as {
    title?: string;
    description?: string;
    severity?: string;
    service?: string;
  };
  const title = body.title?.trim() ?? "";
  const description = body.description?.trim() ?? "";
  const severity = body.severity ?? "";
  const service = body.service ?? "";
  if (!title || title.length > 100) {
    return NextResponse.json({ error: "Title is required (max 100 characters)." }, { status: 400 });
  }
  if (!description) {
    return NextResponse.json({ error: "Description is required." }, { status: 400 });
  }
  if (!SEVERITIES.includes(severity as (typeof SEVERITIES)[number])) {
    return NextResponse.json({ error: "Select a valid severity." }, { status: 400 });
  }
  if (!SERVICES.includes(service as (typeof SERVICES)[number])) {
    return NextResponse.json({ error: "Select a valid service." }, { status: 400 });
  }

  const number = await nextIncidentNumber();
  const slug = number.toLowerCase();
  const setting = await prisma.setting.findUnique({ where: { id: "default" } });
  const slackConnected = setting?.slackConnected ?? true;
  const slackChannel = slackConnected
    ? `#inc-${slug.replace("inc-", "")}`
    : (setting?.defaultChannel ?? "#incidents-alerts");
  const zoomBridge = setting?.zoomDefaultUrl ?? "https://zoom.us/j/incidentdesk";
  const incident = await prisma.incident.create({
    data: {
      number,
      title,
      description,
      status: "OPEN",
      severity,
      service,
      reporterId: user.id,
      ownerId: null,
      acknowledgedAt: null,
      resolvedAt: null,
      slackChannel,
      zoomBridge,
    },
    include: incidentInclude(),
  });
  await prisma.incidentUpdate.create({
    data: {
      incidentId: incident.id,
      type: "CREATED",
      body: `${user.name} reported this incident.`,
      authorId: user.id,
    },
  });
  return NextResponse.json({ incident }, { status: 201 });
}
