import { Router } from "express";
import { AlertChannel, EscalationPolicy, Setting } from "../models/index.js";
import { requireApiUser } from "../middleware/auth.js";

const router = Router();
router.use(requireApiUser);

function parseSteps(rawSteps) {
  if (Array.isArray(rawSteps)) {
    return rawSteps.map((s) => String(s).trim()).filter(Boolean);
  }
  return String(rawSteps ?? "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
}

router.get("/", async (_req, res, next) => {
  try {
    const [setting, policies, channels] = await Promise.all([
      Setting.findById("default"),
      EscalationPolicy.find(),
      AlertChannel.find(),
    ]);
    return res.json({ setting, policies, channels });
  } catch (error) {
    next(error);
  }
});

router.put("/", async (req, res, next) => {
  try {
    const body = req.body ?? {};
    const existing = await Setting.findById("default").lean();
    const connecting = body.slackConnected === true && !existing?.slackConnected;

    const update = {};
    const fields = [
      "emailAlerts",
      "smsAlerts",
      "incidentTypes",
      "defaultChannel",
      "criticalMentions",
      "slackConnected",
      "slackWorkspace",
      "zoomDefaultUrl",
    ];
    for (const key of fields) {
      if (body[key] !== undefined) update[key] = body[key];
    }
    if (connecting) {
      update.slackAuthorizedBy = req.user.name;
      update.slackAuthorizedAt = new Date();
    }

    const setting = await Setting.findByIdAndUpdate(
      "default",
      {
        $set: update,
        $setOnInsert: {
          _id: "default",
          ...(!connecting
            ? { slackAuthorizedBy: req.user.name, slackAuthorizedAt: new Date() }
            : {}),
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );

    return res.json({ setting });
  } catch (error) {
    next(error);
  }
});

router.post("/channels", async (req, res, next) => {
  try {
    const type = String(req.body?.type ?? "EMAIL").toUpperCase();
    const value = req.body?.value?.trim() ?? "";
    const label = req.body?.label?.trim() || type;
    if (!value) {
      return res.status(400).json({ error: "Channel value is required." });
    }
    const channel = await AlertChannel.create({
      type,
      value,
      label,
      verified: true,
      primary: false,
    });
    return res.status(201).json({ channel });
  } catch (error) {
    next(error);
  }
});

router.patch("/channels/:id", async (req, res, next) => {
  try {
    const body = req.body ?? {};
    const update = {};
    if (body.type) update.type = String(body.type).toUpperCase();
    if (body.value !== undefined) update.value = String(body.value).trim();
    if (body.label !== undefined) update.label = String(body.label).trim();
    if (body.verified !== undefined) update.verified = Boolean(body.verified);
    if (body.primary !== undefined) update.primary = Boolean(body.primary);

    const channel = await AlertChannel.findByIdAndUpdate(
      req.params.id,
      { $set: update },
      { new: true },
    );
    if (!channel) {
      return res.status(404).json({ error: "Not found" });
    }
    return res.json({ channel });
  } catch (error) {
    next(error);
  }
});

router.delete("/channels/:id", async (req, res, next) => {
  try {
    await AlertChannel.findByIdAndDelete(req.params.id);
    return res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

router.post("/policies", async (req, res, next) => {
  try {
    const name = req.body?.name?.trim() ?? "";
    const description = req.body?.description?.trim() ?? "";
    const steps = parseSteps(req.body?.steps);
    if (!name || steps.length === 0) {
      return res.status(400).json({ error: "Name and at least one step are required." });
    }
    const policy = await EscalationPolicy.create({
      name,
      description,
      status: req.body?.status === "PAUSED" ? "PAUSED" : "ACTIVE",
      steps: JSON.stringify(steps),
    });
    return res.status(201).json({ policy });
  } catch (error) {
    next(error);
  }
});

router.patch("/policies/:id", async (req, res, next) => {
  try {
    const body = req.body ?? {};
    const update = {};
    if (body.name?.trim()) update.name = body.name.trim();
    if (body.description !== undefined) update.description = String(body.description).trim();
    if (body.status) update.status = body.status === "PAUSED" ? "PAUSED" : "ACTIVE";
    if (body.steps !== undefined) {
      update.steps = JSON.stringify(parseSteps(body.steps));
    }

    const policy = await EscalationPolicy.findByIdAndUpdate(
      req.params.id,
      { $set: update },
      { new: true },
    );
    if (!policy) {
      return res.status(404).json({ error: "Not found" });
    }
    return res.json({ policy });
  } catch (error) {
    next(error);
  }
});

router.delete("/policies/:id", async (req, res, next) => {
  try {
    await EscalationPolicy.findByIdAndDelete(req.params.id);
    return res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

export default router;
