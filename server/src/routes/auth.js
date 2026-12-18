import { Router } from "express";
import bcrypt from "bcryptjs";
import { User } from "../models/index.js";
import { initialsFromName } from "../lib/format.js";
import { SESSION_COOKIE, cookieOptions, signSession } from "../lib/session.js";
import { requireApiUser } from "../middleware/auth.js";

const router = Router();
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function publicAuthUser(user) {
  return {
    id: user.id ?? user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    initials: user.initials,
  };
}

router.post("/login", async (req, res, next) => {
  try {
    const email = req.body?.email?.trim().toLowerCase();
    const password = req.body?.password ?? "";
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required." });
    }

    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    res.cookie(SESSION_COOKIE, signSession(user._id), cookieOptions());
    return res.json({ user: publicAuthUser(user) });
  } catch (error) {
    next(error);
  }
});

router.post("/logout", (_req, res) => {
  res.cookie(SESSION_COOKIE, "", cookieOptions(0));
  return res.json({ ok: true });
});

router.get("/me", requireApiUser, (req, res) => {
  return res.json({ user: req.user });
});

router.post("/signup", async (req, res, next) => {
  try {
    const name = req.body?.name?.trim() ?? "";
    const email = req.body?.email?.trim().toLowerCase() ?? "";
    const password = req.body?.password ?? "";

    if (!name || !email || !password) {
      return res.status(400).json({ error: "Name, email and password are required." });
    }
    if (name.length > 80) {
      return res.status(400).json({ error: "Name is too long (max 80 characters)." });
    }
    if (!EMAIL_PATTERN.test(email)) {
      return res.status(400).json({ error: "Enter a valid email address." });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: "Password must be at least 8 characters." });
    }

    const existing = await User.findOne({ email }).lean();
    if (existing) {
      return res.status(409).json({ error: "An account with that email already exists." });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    let user;
    try {
      user = await User.create({
        name,
        email,
        passwordHash,
        role: "Engineer",
        initials: initialsFromName(name),
        slackHandle: `@${email.split("@")[0]}`,
        timezone: "America/New_York (EDT)",
        availability: "AVAILABLE",
      });
    } catch (error) {
      if (error?.code === 11000) {
        return res.status(409).json({ error: "An account with that email already exists." });
      }
      throw error;
    }

    res.cookie(SESSION_COOKIE, signSession(user._id), cookieOptions());
    return res.status(201).json({ user: publicAuthUser(user) });
  } catch (error) {
    next(error);
  }
});

export default router;
