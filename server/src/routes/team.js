import { Router } from "express";
import bcrypt from "bcryptjs";
import { OnCallSlot, User } from "../models/index.js";
import { requireApiUser } from "../middleware/auth.js";
import { initialsFromName } from "../lib/format.js";

const router = Router();
router.use(requireApiUser);

const MEMBER_FIELDS = "_id name email role initials slackHandle timezone availability";

router.get("/", async (_req, res, next) => {
  try {
    const [members, onCall] = await Promise.all([
      User.find().select(MEMBER_FIELDS).sort({ name: 1 }),
      OnCallSlot.find().populate("user", "id name initials").sort({ date: 1 }),
    ]);
    return res.json({ members, onCall });
  } catch (error) {
    next(error);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const name = req.body?.name?.trim() ?? "";
    const email = req.body?.email?.trim().toLowerCase() ?? "";
    const role = req.body?.role?.trim() || "Engineer";

    if (!name || !email) {
      return res.status(400).json({ error: "Name and email are required." });
    }

    const existing = await User.findOne({ email }).lean();
    if (existing) {
      return res.status(409).json({ error: "A member with that email already exists." });
    }

    const passwordHash = await bcrypt.hash("password123", 10);
    const created = await User.create({
      name,
      email,
      role,
      initials: initialsFromName(name),
      slackHandle: `@${email.split("@")[0]}`,
      timezone: "America/New_York (EDT)",
      availability: "AVAILABLE",
      passwordHash,
    });

    const member = await User.findById(created._id).select(MEMBER_FIELDS);
    return res.status(201).json({ member });
  } catch (error) {
    next(error);
  }
});

export default router;
