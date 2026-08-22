import { Router, type IRouter } from "express";
import { tokensService } from "../services/tokens";

const router: IRouter = Router();

router.get("/keeper/peg-targets", async (_req, res, next) => {
  try {
    res.json({ success: true, data: await tokensService.listPegTargets() });
  } catch (error) {
    next(error);
  }
});

export default router;
