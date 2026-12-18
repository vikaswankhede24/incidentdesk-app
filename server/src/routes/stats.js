import { Router } from "express";
import { requireApiUser } from "../middleware/auth.js";
import { dashboardStats, historyStats } from "../lib/incidents.js";

const router = Router();
router.use(requireApiUser);

router.get("/", async (req, res, next) => {
  try {
    if (req.query.kind === "history") {
      return res.json(await historyStats());
    }
    return res.json(await dashboardStats());
  } catch (error) {
    next(error);
  }
});

export default router;
