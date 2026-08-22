import { Router, type IRouter } from "express";
import { getUsdNgnRate } from "../services/fx";

const router: IRouter = Router();

router.get("/fx", async (_req, res, next) => {
  try {
    res.json({ success: true, data: await getUsdNgnRate() });
  } catch (error) {
    next(error);
  }
});

export default router;
