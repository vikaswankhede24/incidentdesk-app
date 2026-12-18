import { User } from "../models/index.js";
import { SESSION_COOKIE, verifySession } from "../lib/session.js";

const USER_PUBLIC_FIELDS =
  "_id email name role initials slackHandle timezone availability phone";

export async function getCurrentUser(req) {
  const userId = verifySession(req.cookies?.[SESSION_COOKIE]);
  if (!userId) return null;
  return User.findById(userId).select(USER_PUBLIC_FIELDS);
}

export async function requireApiUser(req, res, next) {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}
