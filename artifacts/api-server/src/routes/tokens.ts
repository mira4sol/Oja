import { Router, type IRouter } from "express";
import { z } from "zod";
import { requireAdmin } from "../middlewares/requireAdmin";
import { validateBody } from "../middlewares/validate";
import { tokensService } from "../services/tokens";
import { ValidationError } from "../types/errors";

const evmAddress = z.string().regex(/^0x[0-9a-fA-F]{40}$/, "Enter a valid wallet.");
const amount = z.string().trim().regex(/^\d+(\.\d+)?$/, "Enter a positive amount.");

const launchSchema = z.object({
  name: z.string().trim().min(1).max(120),
  symbol: z.string().trim().min(1).max(16),
  type: z.enum(["Nigerian equities", "US equities", "Fixed income", "Real-world assets"]),
  category: z.string().trim().min(1).max(80),
  description: z.string().trim().min(1).max(500),
  imageUrl: z
    .string()
    .trim()
    .min(1, "Paste an image URL for the asset.")
    .refine((value) => {
      try {
        const url = new URL(value);
        return url.protocol === "http:" || url.protocol === "https:";
      } catch {
        return false;
      }
    }, "Use a full image URL, starting with https://."),
  amount: amount,
  currency: z.enum(["ngn", "usd"]).optional(),
  risk: z.string().trim().max(40).optional(),
  price: z.string().trim().regex(/^\d+(\.\d+)?$/, "Enter a positive price."),
});

const mintBurnSchema = z.object({
  amount,
  wallet: evmAddress,
});

const priceSchema = z.object({
  price: z.string().trim().regex(/^\d+(\.\d+)?$/, "Enter a positive price."),
});

const router: IRouter = Router();

router.get("/tokens", async (req, res, next) => {
  try {
    res.json({ success: true, data: await tokensService.list(req.user?.role === "admin") });
  } catch (error) {
    next(error);
  }
});

router.get("/tokens/:id", async (req, res, next) => {
  try {
    const token = await tokensService.getQuoted(String(req.params.id), req.user?.role === "admin");
    res.json({ success: true, data: token });
  } catch (error) {
    next(error);
  }
});

router.post("/tokens", requireAdmin, validateBody(launchSchema), async (req, res, next) => {
  try {
    const result = await tokensService.launch(req.body, req.user!);
    res.status(201).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

router.post("/tokens/:id/mint", requireAdmin, validateBody(mintBurnSchema), async (req, res, next) => {
  try {
    const result = await tokensService.mint(String(req.params.id), req.body.wallet, req.body.amount, req.user!);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

router.post("/tokens/:id/burn", requireAdmin, validateBody(mintBurnSchema), async (req, res, next) => {
  try {
    const result = await tokensService.burn(String(req.params.id), req.body.wallet, req.body.amount, req.user!);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

router.patch("/tokens/:id/price", requireAdmin, validateBody(priceSchema), async (req, res, next) => {
  try {
    const token = await tokensService.setTargetPrice(String(req.params.id), req.body.price, req.user!);
    res.json({ success: true, data: token });
  } catch (error) {
    next(error);
  }
});

const swapSchema = z.object({
  amount,
  recipient: evmAddress.optional(),
});

router.get("/tokens/:id/quote", async (req, res, next) => {
  try {
    const amount = String(req.query.amount ?? "").trim();
    if (!/^\d+(\.\d+)?$/.test(amount) || Number(amount) <= 0) {
      throw new ValidationError("Enter a positive amount.", {
        fields: { amount: "Enter a positive amount." },
      });
    }
    const quote = await tokensService.quoteBuy(String(req.params.id), amount);
    res.json({ success: true, data: quote });
  } catch (error) {
    next(error);
  }
});

router.post("/tokens/:id/swap", validateBody(swapSchema), async (req, res, next) => {
  try {
    const recipient = req.body.recipient ?? req.user?.walletAddress;
    if (!recipient) {
      throw new ValidationError("Connect a wallet before swapping.");
    }
    const result = await tokensService.swapBuy(String(req.params.id), req.body.amount, recipient);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

export default router;
