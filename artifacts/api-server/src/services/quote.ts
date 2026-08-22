import { ValidationError } from "../types/errors";

const USDC_DECIMALS = 6;

export function nativeToUsdcHuman(
  nativeAmount: string,
  currency: "ngn" | "usd",
  fxUsdNgn: number,
): string {
  const n = Number(nativeAmount);
  if (!Number.isFinite(n) || n <= 0) {
    throw new ValidationError("Enter a positive amount.", {
      fields: { amount: "Enter a positive amount." },
    });
  }
  if (!Number.isFinite(fxUsdNgn) || fxUsdNgn <= 0) {
    throw new ValidationError("USD/NGN rate is unavailable. Try again in a moment.");
  }
  const usdc = currency === "usd" ? n : n / fxUsdNgn;
  const rounded = Math.round(usdc * 10 ** USDC_DECIMALS) / 10 ** USDC_DECIMALS;
  if (!Number.isFinite(rounded) || rounded <= 0) {
    throw new ValidationError("Amount is too small to convert to USDC.", {
      fields: { amount: "Amount is too small to convert to USDC." },
    });
  }
  return rounded.toFixed(USDC_DECIMALS);
}

export function usdcToTokensHuman(usdcHuman: string): string {
  const n = Number(usdcHuman);
  if (!Number.isFinite(n) || n <= 0) return "0";
  return n.toFixed(6).replace(/\.?0+$/, "") || "0";
}
