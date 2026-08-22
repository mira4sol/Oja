import { Router, type IRouter } from "express";
import { z } from "zod";
import { validateBody } from "../middlewares/validate";
import { walletService } from "../services/wallet";

const evmAddress = z.string().regex(/^0x[0-9a-fA-F]{40}$/, "Enter a valid token address.");

const holdingsSchema = z.object({
  addresses: z.array(evmAddress).max(100, "Send at most 100 addresses."),
});

const router: IRouter = Router();

router.get("/wallet", async (req, res, next) => {
  try {
    res.json({
      success: true,
      data: await walletService.snapshot(req.user?.walletAddress),
    });
  } catch (error) {
    next(error);
  }
});

router.post("/wallet/holdings", validateBody(holdingsSchema), async (req, res, next) => {
  try {
    res.json({
      success: true,
      data: await walletService.snapshot(req.user?.walletAddress, req.body.addresses),
    });
  } catch (error) {
    next(error);
  }
});

export default router;
