import { fetchUSDNGNRate } from "./priceFeeds.ts";

export async function toUsd(price: number, currency: "USD" | "NGN"): Promise<number> {
  if (currency === "USD") return price;
  const rate = await fetchUSDNGNRate();
  return price / rate;
}
