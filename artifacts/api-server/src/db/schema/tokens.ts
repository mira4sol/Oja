import {
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { usersTable } from "./users";

/** Quote denomination stored on the OjaToken (and used by the keeper). */
export const tokenCurrencyEnum = pgEnum("token_currency", ["ngn", "usd"]);

export const tokenStatusEnum = pgEnum("token_status", [
  "draft",
  "launching",
  "live",
  "paused",
  "delisted",
]);

export const tokenAssetTypeEnum = pgEnum("token_asset_type", [
  "nigerian_equities",
  "us_equities",
  "fixed_income",
  "real_world_assets",
]);

/**
 * Off-chain price source. Nigerian NGX names typically have no Pyth/Chainlink
 * feed — leave source as `none` and set prices (or a custom feed URL) yourself.
 */
export const tokenOracleSourceEnum = pgEnum("token_oracle_source", [
  "none",
  "pyth",
  "chainlink",
  "custom",
]);

export const tokensTable = pgTable(
  "tokens",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    // ── Metadata (shown in the dashboard + written on-chain at launch) ──
    name: text("name").notNull(),
    symbol: text("symbol").notNull().unique(),
    decimals: integer("decimals").notNull().default(18),
    /** Human-unit supply, e.g. 1000000. */
    totalSupply: numeric("total_supply", { precision: 78, scale: 0 }).notNull(),
    /** Raw on-chain amount (uint256 as decimal string). Optional until launched. */
    totalSupplyRaw: text("total_supply_raw"),
    currency: tokenCurrencyEnum("currency").notNull(),
    assetType: tokenAssetTypeEnum("asset_type").notNull(),
    category: text("category"),
    description: text("description"),
    logoUrl: text("logo_url"),
    underlyingAsset: text("underlying_asset"),

    // ── Optional oracle / market feed (local NGX names usually have none) ──
    oracleSource: tokenOracleSourceEnum("oracle_source").notNull().default("none"),
    /** Pyth price id, or another vendor's market price id. */
    marketPriceId: text("market_price_id"),
    /** Alternate feed id (Chainlink aggregator, custom ticker, …). */
    marketFeedId: text("market_feed_id"),
    /** HTTP/WebSocket URL when oracleSource is `custom`. */
    priceFeedUrl: text("price_feed_url"),

    // ── Latest marks (keeper / price job writes these) ──
    /** Present when the asset is naira-denominated (or we have an FX conversion). */
    priceNgn: numeric("price_ngn", { precision: 36, scale: 8 }),
    priceUsd: numeric("price_usd", { precision: 36, scale: 8 }),
    priceUpdatedAt: timestamp("price_updated_at", { withTimezone: true }),

    // ── On-chain launch (filled after OjaFactory.launchAsset) ──
    status: tokenStatusEnum("status").notNull().default("draft"),
    chainId: integer("chain_id"),
    tokenAddress: text("token_address").unique(),
    poolAddress: text("pool_address"),
    factoryAddress: text("factory_address"),
    poolFee: integer("pool_fee"),
    launchedAt: timestamp("launched_at", { withTimezone: true }),

    createdByUserId: uuid("created_by_user_id").references(() => usersTable.id),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("tokens_status_idx").on(table.status),
    index("tokens_currency_idx").on(table.currency),
    index("tokens_oracle_source_idx").on(table.oracleSource),
  ],
);

export type DbToken = typeof tokensTable.$inferSelect;
export type NewDbToken = typeof tokensTable.$inferInsert;
export type TokenCurrency = DbToken["currency"];
export type TokenStatus = DbToken["status"];
export type TokenAssetType = DbToken["assetType"];
export type TokenOracleSource = DbToken["oracleSource"];
