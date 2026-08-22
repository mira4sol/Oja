import { Router, type IRouter } from "express";
import { requireAdmin } from "../middlewares/requireAdmin";
import { usersService } from "../services/users";

const router: IRouter = Router();

router.get("/users", requireAdmin, async (_req, res, next) => {
  try {
    res.json({ success: true, data: await usersService.list() });
  } catch (error) {
    next(error);
  }
});

export default router;
