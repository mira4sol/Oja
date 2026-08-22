import { Router, type IRouter } from "express";
import { z } from "zod";
import { requireAdmin } from "../middlewares/requireAdmin";
import { auditService } from "../services/audit";

const kindSchema = z.enum(["Users", "Assets", "Access", "Investments", "System"]);

const router: IRouter = Router();

router.get("/audit", requireAdmin, async (req, res, next) => {
  try {
    const parsed = kindSchema.safeParse(req.query.kind);
    const kind = parsed.success ? parsed.data : undefined;
    res.json({ success: true, data: await auditService.list(kind) });
  } catch (error) {
    next(error);
  }
});

export default router;
