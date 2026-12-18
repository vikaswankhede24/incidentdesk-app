import { Router } from "express";
import { Incident, IncidentUpdate, Setting, User } from "../models/index.js";
import { requireApiUser } from "../middleware/auth.js";
import { SEVERITIES, SERVICES, STATUSES } from "../lib/constants.js";
import {
  findIncidentWithUpdates,
  listIncidents,
  nextIncidentNumber,
  populateIncidentQuery,
} from "../lib/incidents.js";

const router = Router();
router.use(requireApiUser);

function csvCell(value) {
  if (/[",\n]/.test(value)) return `"${value.replaceAll('"', '""')}"`;
  return value;
}

router.get("/", async (req, res, next) => {
  try {
    const scopeParam = req.query.scope;
    const scope =
      scopeParam === "active" || scopeParam === "history" || scopeParam === "all"
        ? scopeParam
        : "all";
    const result = await listIncidents({
      q: typeof req.query.q === "string" ? req.query.q : undefined,
      status: typeof req.query.status === "string" ? req.query.status : undefined,
      severity: typeof req.query.severity === "string" ? req.query.severity : undefined,
      ownerId: typeof req.query.ownerId === "string" ? req.query.ownerId : undefined,
      page: Number(req.query.page ?? 1),
      scope,
    });
    return res.json(result);
  } catch (error) {
    next(error);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const title = req.body?.title?.trim() ?? "";
    const description = req.body?.description?.trim() ?? "";
    const severity = req.body?.severity ?? "";
    const service = req.body?.service ?? "";

    if (!title || title.length > 100) {
      return res.status(400).json({ error: "Title is required (max 100 characters)." });
    }
    if (!description) {
      return res.status(400).json({ error: "Description is required." });
    }
    if (!SEVERITIES.includes(severity)) {
      return res.status(400).json({ error: "Select a valid severity." });
    }
    if (!SERVICES.includes(service)) {
      return res.status(400).json({ error: "Select a valid service." });
    }

    const number = await nextIncidentNumber();
    const slug = number.toLowerCase();
    const setting = await Setting.findById("default").lean();
    const slackConnected = setting?.slackConnected ?? true;
    const slackChannel = slackConnected
      ? `#inc-${slug.replace("inc-", "")}`
      : (setting?.defaultChannel ?? "#incidents-alerts");
    const zoomBridge = setting?.zoomDefaultUrl ?? "https://zoom.us/j/incidentdesk";

    const created = await Incident.create({
      number,
      title,
      description,
      status: "OPEN",
      severity,
      service,
      reporterId: req.user._id,
      ownerId: null,
      acknowledgedAt: null,
      resolvedAt: null,
      slackChannel,
      zoomBridge,
    });

    await IncidentUpdate.create({
      incidentId: created._id,
      type: "CREATED",
      body: `${req.user.name} reported this incident.`,
      authorId: req.user._id,
    });

    const incident = await populateIncidentQuery(Incident.findById(created._id));
    return res.status(201).json({ incident });
  } catch (error) {
    next(error);
  }
});

router.get("/export", async (req, res, next) => {
  try {
    const status = typeof req.query.status === "string" ? req.query.status : "RESOLVED,CLOSED";
    const where =
      status === "ALL"
        ? {}
        : status.includes(",")
          ? { status: { $in: status.split(",") } }
          : { status };

    const incidents = await Incident.find(where)
      .populate("owner", "name")
      .sort({ createdAt: -1 });

    const header = [
      "Number",
      "Title",
      "Status",
      "Severity",
      "Service",
      "Owner",
      "Created At",
      "Resolved At",
      "Duration Minutes",
    ];

    const rows = incidents.map((incident) => {
      const duration = incident.resolvedAt
        ? Math.round(
            (new Date(incident.resolvedAt).getTime() - new Date(incident.createdAt).getTime()) /
              60000,
          )
        : "";
      return [
        incident.number,
        incident.title,
        incident.status,
        incident.severity,
        incident.service,
        incident.owner?.name ?? "",
        new Date(incident.createdAt).toISOString(),
        incident.resolvedAt ? new Date(incident.resolvedAt).toISOString() : "",
        String(duration),
      ].map(csvCell);
    });

    const csv = [header.join(","), ...rows.map((row) => row.join(","))].join("\n");
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="incidentdesk-export.csv"');
    return res.send(csv);
  } catch (error) {
    next(error);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const incident = await findIncidentWithUpdates(req.params.id);
    if (!incident) {
      return res.status(404).json({ error: "Not found" });
    }
    return res.json({ incident });
  } catch (error) {
    next(error);
  }
});

router.patch("/:id", async (req, res, next) => {
  try {
    const existing = await Incident.findOne({
      $or: [{ _id: req.params.id }, { number: req.params.id }],
    });
    if (!existing) {
      return res.status(404).json({ error: "Not found" });
    }

    const { status, ownerId, action } = req.body ?? {};
    const data = {};
    let updateType = "STATUS";
    let updateBody = "";

    if (action === "acknowledge") {
      data.status = "INVESTIGATING";
      data.acknowledgedAt = existing.acknowledgedAt ?? new Date();
      if (!existing.ownerId) data.ownerId = req.user._id;
      updateType = "STATUS:INVESTIGATING";
      updateBody = `${req.user.name} acknowledged the incident. Status changed to Investigating.`;
    } else if (action === "resolve") {
      data.status = "RESOLVED";
      data.resolvedAt = new Date();
      updateType = "STATUS:RESOLVED";
      updateBody = `${req.user.name} marked the incident as resolved.`;
    } else if (action === "close") {
      data.status = "CLOSED";
      data.resolvedAt = existing.resolvedAt ?? new Date();
      updateType = "STATUS:CLOSED";
      updateBody = `${req.user.name} closed the incident.`;
    } else {
      if (status && STATUSES.includes(status)) {
        data.status = status;
        updateType = `STATUS:${status}`;
        updateBody = `Status changed to ${status.toLowerCase()}.`;
      }
      if (ownerId !== undefined) {
        data.ownerId = ownerId;
        updateType = "ASSIGNMENT";
        if (ownerId) {
          const owner = await User.findById(ownerId).select("name").lean();
          updateBody = `Incident was assigned to ${owner?.name ?? "a new owner"}.`;
        } else {
          updateBody = "Incident unassigned.";
        }
      }
    }

    if (Object.keys(data).length === 0) {
      return res.status(400).json({ error: "No changes provided." });
    }

    await Incident.updateOne({ _id: existing._id }, { $set: data });

    if (updateBody) {
      await IncidentUpdate.create({
        incidentId: existing._id,
        type: updateType,
        body: updateBody,
        authorId: req.user._id,
      });
    }

    const incident = await findIncidentWithUpdates(existing._id);
    return res.json({ incident });
  } catch (error) {
    next(error);
  }
});

router.post("/:id/updates", async (req, res, next) => {
  try {
    const incident = await Incident.findOne({
      $or: [{ _id: req.params.id }, { number: req.params.id }],
    }).lean();
    if (!incident) {
      return res.status(404).json({ error: "Not found" });
    }

    const text = req.body?.body?.trim() ?? "";
    if (!text) {
      return res.status(400).json({ error: "Update cannot be empty." });
    }

    const created = await IncidentUpdate.create({
      incidentId: incident._id,
      type: "COMMENT",
      body: text,
      authorId: req.user._id,
    });

    const update = await IncidentUpdate.findById(created._id).populate(
      "author",
      "id name initials",
    );
    return res.status(201).json({ update });
  } catch (error) {
    next(error);
  }
});

export default router;
