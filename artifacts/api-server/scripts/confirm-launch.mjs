/**
 * One-off: launch a listing through the same tokensService path the admin UI uses.
 */
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import dotenv from "dotenv";

const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(here, "..", ".env"), override: true });

const src = (name) => pathToFileURL(path.join(here, "..", "src", name)).href;

const [{ tokensService }, { db, usersTable, pool }, { eq }] = await Promise.all([
  import(src("services/tokens.ts")),
  import(src("db/index.ts")),
  import("drizzle-orm"),
]);

const [admin] = await db.select().from(usersTable).where(eq(usersTable.role, "admin")).limit(1);
if (!admin) throw new Error("No admin user in the database.");

const symbol = process.argv[2] || "GTCO";
const result = await tokensService.launch(
  {
    name: process.argv[3] || "Guaranty Trust Holding",
    symbol,
    type: "Nigerian equities",
    category: "Banking",
    description: "Guaranty Trust Holding Company ordinary shares.",
    imageUrl: "https://www.gtbank.com/favicon.ico",
    amount: "1000000",
    currency: "ngn",
    price: "11200",
  },
  admin,
);

console.log(JSON.stringify({
  symbol: result.token.symbol,
  token: result.token.tokenAddress,
  pool: result.token.poolAddress,
  priceNgn: result.token.priceNgn,
  priceUsd: result.token.priceUsd,
  txHash: result.txHash,
}, null, 2));

await pool.end();
process.exit(0);
