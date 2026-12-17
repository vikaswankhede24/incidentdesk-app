import { prisma } from "./prisma";
import { PAGE_SIZE } from "./constants";

export type IncidentFilters = {
  q?: string;
  status?: string;
  severity?: string;
  ownerId?: string;
  page?: number;
  take?: number;
  scope?: "active" | "history" | "all";
};

export function incidentInclude() {
  return {
    owner: {
      select: { id: true, name: true, initials: true, role: true, email: true },
    },
    reporter: {
      select: { id: true, name: true, initials: true },
    },
  } as const;
}

export async function listIncidents(filters: IncidentFilters = {}) {
  const page = Math.max(1, filters.page ?? 1);
  const take = filters.take ?? PAGE_SIZE;
  const where: Record<string, unknown> = {};

  if (filters.scope === "active") {
    const active = ["OPEN", "INVESTIGATING"];
    if (filters.status && filters.status !== "ALL" && !filters.status.includes(",")) {
      where.status = active.includes(filters.status) ? filters.status : { in: active };
    } else {
      where.status = { in: active };
    }
  } else if (filters.scope === "history") {
    const history = ["RESOLVED", "CLOSED"];
    if (filters.status && filters.status !== "ALL" && !filters.status.includes(",")) {
      where.status = history.includes(filters.status) ? filters.status : { in: history };
    } else if (filters.status && filters.status.includes(",")) {
      where.status = { in: filters.status.split(",") };
    } else {
      where.status = { in: history };
    }
  } else if (filters.status && filters.status !== "ALL") {
    if (filters.status.includes(",")) {
      where.status = { in: filters.status.split(",") };
    } else {
      where.status = filters.status;
    }
  }

  if (filters.severity && filters.severity !== "ALL") {
    if (filters.severity === "CRITICAL") where.severity = "CRITICAL";
    else if (filters.severity === "HIGH_MEDIUM") where.severity = { in: ["HIGH", "MEDIUM"] };
    else if (filters.severity === "LOW") where.severity = "LOW";
    else where.severity = filters.severity;
  }

  if (filters.ownerId === "unassigned") where.ownerId = null;
  else if (filters.ownerId) where.ownerId = filters.ownerId;

  if (filters.q) {
    // MongoDB string filters are case-sensitive unless told otherwise.
    const match = { contains: filters.q, mode: "insensitive" };
    where.OR = [{ title: match }, { number: match }, { description: match }];
  }

  const [items, total] = await Promise.all([
    prisma.incident.findMany({
      where,
      include: incidentInclude(),
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * take,
      take,
    }),
    prisma.incident.count({ where }),
  ]);

  return { items, total, page, take, pages: Math.max(1, Math.ceil(total / take)) };
}

export async function nextIncidentNumber() {
  const latest = await prisma.incident.findFirst({
    orderBy: { number: "desc" },
    select: { number: true },
  });
  const n = latest ? Number(latest.number.replace("INC-", "")) + 1 : 2000;
  return `INC-${n}`;
}

export async function dashboardStats() {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const startOfYesterday = new Date(startOfToday);
  startOfYesterday.setDate(startOfYesterday.getDate() - 1);

  const [open, yesterdayOpen, critical, resolvedToday, resolved] = await Promise.all([
    prisma.incident.count({ where: { status: { in: ["OPEN", "INVESTIGATING"] } } }),
    prisma.incident.count({
      where: {
        status: { in: ["OPEN", "INVESTIGATING"] },
        createdAt: { lt: startOfToday },
      },
    }),
    prisma.incident.findMany({
      where: { status: { in: ["OPEN", "INVESTIGATING"] }, severity: "CRITICAL" },
      select: { service: true },
    }),
    prisma.incident.count({
      where: { status: { in: ["RESOLVED", "CLOSED"] }, resolvedAt: { gte: startOfToday } },
    }),
    prisma.incident.findMany({
      where: { resolvedAt: { not: null } },
      select: { createdAt: true, resolvedAt: true },
    }),
  ]);

  const durations = resolved
    .filter((i) => i.resolvedAt)
    .map((i) => i.resolvedAt!.getTime() - i.createdAt.getTime());
  const avgMs = durations.length
    ? durations.reduce((a, b) => a + b, 0) / durations.length
    : 0;

  const now = Date.now();
  const day = 86_400_000;
  const recent = resolved.filter(
    (i) => i.resolvedAt && i.resolvedAt.getTime() >= now - 30 * day,
  );
  const prior = resolved.filter(
    (i) =>
      i.resolvedAt &&
      i.resolvedAt.getTime() >= now - 60 * day &&
      i.resolvedAt.getTime() < now - 30 * day,
  );
  const avgOf = (rows: typeof resolved) => {
    const ds = rows
      .filter((i) => i.resolvedAt)
      .map((i) => i.resolvedAt!.getTime() - i.createdAt.getTime());
    return ds.length ? ds.reduce((a, b) => a + b, 0) / ds.length : 0;
  };
  const recentAvg = avgOf(recent);
  const priorAvg = avgOf(prior);

  return {
    open,
    openDelta: open - yesterdayOpen,
    avgResolutionMs: avgMs,
    avgResolutionDeltaMs: recentAvg - (priorAvg || recentAvg),
    criticalCount: critical.length,
    criticalServices: [...new Set(critical.map((c) => c.service.split(" ")[0]))],
    resolvedToday,
  };
}

export async function historyStats() {
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const resolved = await prisma.incident.findMany({
    where: { resolvedAt: { not: null } },
    select: { createdAt: true, resolvedAt: true },
  });
  const durations = resolved
    .filter((i) => i.resolvedAt)
    .map((i) => i.resolvedAt!.getTime() - i.createdAt.getTime());
  const avgMs = durations.length
    ? durations.reduce((a, b) => a + b, 0) / durations.length
    : 0;
  const lastMonthStart = new Date(monthStart);
  lastMonthStart.setMonth(lastMonthStart.getMonth() - 1);
  const resolvedMtd = await prisma.incident.count({
    where: { status: { in: ["RESOLVED", "CLOSED"] }, resolvedAt: { gte: monthStart } },
  });
  const resolvedLastMonth = await prisma.incident.count({
    where: {
      status: { in: ["RESOLVED", "CLOSED"] },
      resolvedAt: { gte: lastMonthStart, lt: monthStart },
    },
  });
  const thisMonth = resolved.filter(
    (i) => i.resolvedAt && i.resolvedAt.getTime() >= monthStart.getTime(),
  );
  const lastMonth = resolved.filter((i) => {
    const t = i.resolvedAt?.getTime() ?? 0;
    return t >= lastMonthStart.getTime() && t < monthStart.getTime();
  });
  const avgOf = (rows: typeof resolved) => {
    const ds = rows
      .filter((i) => i.resolvedAt)
      .map((i) => i.resolvedAt!.getTime() - i.createdAt.getTime());
    return ds.length ? ds.reduce((a, b) => a + b, 0) / ds.length : 0;
  };
  const withinTwoHours = resolved.filter(
    (i) => i.resolvedAt && i.resolvedAt.getTime() - i.createdAt.getTime() <= 2 * 60 * 60 * 1000,
  ).length;
  const efficiency = resolved.length
    ? Math.round((withinTwoHours / resolved.length) * 1000) / 10
    : 0;
  const volumeDeltaPct =
    resolvedLastMonth === 0
      ? resolvedMtd > 0
        ? 100
        : 0
      : Math.round(((resolvedMtd - resolvedLastMonth) / resolvedLastMonth) * 100);

  return {
    avgMs,
    avgDeltaMs: avgOf(thisMonth) - (avgOf(lastMonth) || avgOf(thisMonth)),
    resolvedMtd,
    volumeDeltaPct,
    efficiency,
  };
}
