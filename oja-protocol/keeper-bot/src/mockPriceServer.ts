import { createServer } from "node:http";

const PORT = Number(process.env.PRICE_SERVER_PORT || 8787);

const prices: Record<string, { price: number; currency: "USD" | "NGN" }> = {
  oMTN: { price: 250, currency: "NGN" },
  oZENITH: { price: 1.15, currency: "USD" },
};

const USD_NGN = Number(process.env.USD_NGN_RATE || 1600);

const server = createServer((req, res) => {
  const url = new URL(req.url || "/", `http://127.0.0.1:${PORT}`);
  res.setHeader("content-type", "application/json");

  if (url.pathname === "/api/rates/ngn") {
    res.end(JSON.stringify({ rate: USD_NGN, usdNgn: USD_NGN }));
    return;
  }

  const priceMatch = url.pathname.match(/^\/api\/prices\/([^/]+)$/);
  if (priceMatch) {
    const symbol = decodeURIComponent(priceMatch[1]);
    const quote = prices[symbol] || { price: 1, currency: "USD" as const };
    res.end(JSON.stringify({ symbol, ...quote }));
    return;
  }

  if (url.pathname === "/health") {
    res.end(JSON.stringify({ ok: true }));
    return;
  }

  res.statusCode = 404;
  res.end(JSON.stringify({ error: "not found" }));
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Oja mock price server on http://127.0.0.1:${PORT}`);
});
