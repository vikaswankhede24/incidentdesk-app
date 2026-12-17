import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await requireApiUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const [setting, policies, channels] = await Promise.all([
    prisma.setting.findUnique({ where: { id: "default" } }),
    prisma.escalationPolicy.findMany(),
    prisma.alertChannel.findMany(),
  ]);
  return NextResponse.json({ setting, policies, channels });
}

export async function PUT(request: Request) {
  const user = await requireApiUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = (await request.json()) as {
    emailAlerts?: boolean;
    smsAlerts?: boolean;
    incidentTypes?: string;
    defaultChannel?: string;
    criticalMentions?: string;
    slackConnected?: boolean;
    slackWorkspace?: string;
    zoomDefaultUrl?: string;
  };

  const existing = await prisma.setting.findUnique({ where: { id: "default" } });
  const connecting = body.slackConnected === true && !existing?.slackConnected;
  const update = {
    emailAlerts: body.emailAlerts,
    smsAlerts: body.smsAlerts,
    incidentTypes: body.incidentTypes,
    defaultChannel: body.defaultChannel,
    criticalMentions: body.criticalMentions,
    slackConnected: body.slackConnected,
    slackWorkspace: body.slackWorkspace,
    zoomDefaultUrl: body.zoomDefaultUrl,
    ...(connecting
      ? { slackAuthorizedBy: user.name, slackAuthorizedAt: new Date() }
      : {}),
  };

  const setting = await prisma.setting.upsert({
    where: { id: "default" },
    update,
    create: {
      id: "default",
      emailAlerts: body.emailAlerts ?? true,
      smsAlerts: body.smsAlerts ?? false,
      incidentTypes: body.incidentTypes ?? "ALL",
      defaultChannel: body.defaultChannel ?? "#incidents-alerts",
      criticalMentions: body.criticalMentions ?? "@here",
      slackConnected: body.slackConnected ?? true,
      slackWorkspace: body.slackWorkspace ?? "Acme Corp Workspace",
      slackAuthorizedBy: user.name,
      slackAuthorizedAt: new Date(),
      zoomDefaultUrl: body.zoomDefaultUrl ?? "https://zoom.us/j/incidentdesk",
    },
  });
  return NextResponse.json({ setting });
}
