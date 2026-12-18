import { Incident } from "../models/index.js";
import { PAGE_SIZE } from "./constants.js";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function populateIncidentQuery(query) {
  return query
    .populate("owner", "id name initials role email")
    .populate("reporter", "id name initials");
}

export async function findIncidentWithUpdates(idOrNumber) {
  return Incident.findOne({ $or: [{ _id: idOrNumber }, { number: idOrNumber }] })
    .populate("owner", "id name initials role email")
    .populate("reporter", "id name initials")
    .populate({
      path: "updates",
      options: { sort: { createdAt: -1 } },
      populate: { path: "author", select: "id name initials" },
    });
}

export async function listIncidents(filters = {}) {
  const page = Math.max(1, Number(filters.page) || 1);
  const take = Number(filters.take) || PAGE_SIZE;
  const where = {};

  if (filters.scope === "active") {
    const active = ["OPEN", "INVESTIGATING"];
    if (filters.status && filters.status !== "ALL" && !filters.status.includes(",")) {
      where.status = active.includes(filters.status) ? filters.status : { $in: active };
    } else {
      where.status = { $in: active };
    }
  } else if (filters.scope === "history") {
    const history = ["RESOLVED", "CLOSED"];
    if (filters.status && filters.status !== "ALL" && !filters.status.includes(",")) {
      where.status = history.includes(filters.status) ? filters.status : { $in: history };
    } else if (filters.status && filters.status.includes(",")) {
      where.status = { $in: filters.status.split(",") };
    } else {
      where.status = { $in: history };
    }
  } else if (filters.status && filters.status !== "ALL") {
    if (filters.status.includes(",")) {
      where.status = { $in: filters.status.split(",") };
    } else {
      where.status = filters.status;
    }
  }

  if (filters.severity && filters.severity !== "ALL") {
    if (filters.severity === "CRITICAL") where.severity = "CRITICAL";
    else if (filters.severity === "HIGH_MEDIUM") where.severity = { $in: ["HIGH", "MEDIUM"] };
    else if (filters.severity === "LOW") where.severity = "LOW";
    else where.severity = filters.severity;
  }

  if (filters.ownerId === "unassigned") where.ownerId = null;
  else if (filters.ownerId) where.ownerId = filters.ownerId;

  if (filters.q) {
    const pattern = new RegExp(escapeRegex(filters.q), "i");
    where.$or = [{ title: pattern }, { number: pattern }, { description: pattern }];
  }

  const [items, total] = await Promise.all([
    populateIncidentQuery(
      Incident.find(where)
        .sort({ createdAt: -1 })
        .skip((page - 1) * take)
        .limit(take),
    ),
    Incident.countDocuments(where),
  ]);

  return { items, total, page, take, pages: Math.max(1, Math.ceil(total / take)) };
}

export async function nextIncidentNumber() {
  const docs = await Incident.find({}, { number: 1 }).lean();
  if (docs.length === 0) return "INC-2000";
  const max = docs.reduce((highest, doc) => {
    const n = Number(String(doc.number || "").replace("INC-", ""));
    return Number.isFinite(n) && n > highest ? n : highest;
  }, 1999);
  return `INC-${max + 1}`;
}

function avgDurationMs(rows) {
  const durations = rows
    .filter((i) => i.resolvedAt && i.createdAt)
    .map((i) => new Date(i.resolvedAt).getTime() - new Date(i.createdAt).getTime());
  return durations.length ? durations.reduce((a, b) => a + b, 0) / durations.length : 0;
}

export async function dashboardStats() {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [open, yesterdayOpen, critical, resolvedToday, resolved] = await Promise.all([
    Incident.countDocuments({ status: { $in: ["OPEN", "INVESTIGATING"] } }),
    Incident.countDocuments({
      status: { $in: ["OPEN", "INVESTIGATING"] },
      createdAt: { $lt: startOfToday },
    }),
    Incident.find(
      { status: { $in: ["OPEN", "INVESTIGATING"] }, severity: "CRITICAL" },
      { service: 1 },
    ).lean(),
    Incident.countDocuments({
      status: { $in: ["RESOLVED", "CLOSED"] },
      resolvedAt: { $gte: startOfToday },
    }),
    Incident.find(
      { resolvedAt: { $ne: null } },
      { createdAt: 1, resolvedAt: 1 },
    ).lean(),
  ]);

  const avgMs = avgDurationMs(resolved);
  const now = Date.now();
  const day = 86_400_000;
  const recent = resolved.filter(
    (i) => i.resolvedAt && new Date(i.resolvedAt).getTime() >= now - 30 * day,
  );
  const prior = resolved.filter((i) => {
    if (!i.resolvedAt) return false;
    const t = new Date(i.resolvedAt).getTime();
    return t >= now - 60 * day && t < now - 30 * day;
  });

  const recentAvg = avgDurationMs(recent);
  const priorAvg = avgDurationMs(prior);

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

  const lastMonthStart = new Date(monthStart);
  lastMonthStart.setMonth(lastMonthStart.getMonth() - 1);

  const [resolved, resolvedMtd, resolvedLastMonth] = await Promise.all([
    Incident.find(
      { resolvedAt: { $ne: null } },
      { createdAt: 1, resolvedAt: 1 },
    ).lean(),
    Incident.countDocuments({
      status: { $in: ["RESOLVED", "CLOSED"] },
      resolvedAt: { $gte: monthStart },
    }),
    Incident.countDocuments({
      status: { $in: ["RESOLVED", "CLOSED"] },
      resolvedAt: { $gte: lastMonthStart, $lt: monthStart },
    }),
  ]);

  const avgMs = avgDurationMs(resolved);
  const thisMonth = resolved.filter(
    (i) => i.resolvedAt && new Date(i.resolvedAt).getTime() >= monthStart.getTime(),
  );
  const lastMonth = resolved.filter((i) => {
    const t = i.resolvedAt ? new Date(i.resolvedAt).getTime() : 0;
    return t >= lastMonthStart.getTime() && t < monthStart.getTime();
  });

  const withinTwoHours = resolved.filter(
    (i) =>
      i.resolvedAt &&
      new Date(i.resolvedAt).getTime() - new Date(i.createdAt).getTime() <= 2 * 60 * 60 * 1000,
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

  const thisMonthAvg = avgDurationMs(thisMonth);
  const lastMonthAvg = avgDurationMs(lastMonth);

  return {
    avgMs,
    avgDeltaMs: thisMonthAvg - (lastMonthAvg || thisMonthAvg),
    resolvedMtd,
    volumeDeltaPct,
    efficiency,
  };
}
