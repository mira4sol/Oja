import path from "node:path";
import dotenv from "dotenv";
import { z } from "zod";

dotenv.config({ override: true });
dotenv.config({
  path: path.resolve(process.cwd(), "artifacts/api-server/.env"),
  override: true,
});

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  PORT: z.coerce.number().positive(),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  PRIVY_APP_ID: z.string().min(1, "PRIVY_APP_ID is required"),
  PRIVY_APP_SECRET: z.string().min(1, "PRIVY_APP_SECRET is required"),
  MONAD_RPC_URL: z.string().url().default("https://testnet-rpc.monad.xyz"),
  MONAD_CHAIN_ID: z.coerce.number().default(10143),
  OJA_ADMIN_PRIVATE_KEY: z.string().optional().default(""),
  OJA_FACTORY_ADDRESS: z
    .string()
    .regex(/^0x[0-9a-fA-F]{40}$/)
    .optional()
    .or(z.literal("")),
  OJA_POOL_MANAGER_ADDRESS: z
    .string()
    .regex(/^0x[0-9a-fA-F]{40}$/)
    .optional()
    .or(z.literal("")),
  MOCK_USDC_ADDRESS: z
    .string()
    .regex(/^0x[0-9a-fA-F]{40}$/)
    .optional()
    .or(z.literal("")),
  /** Native Circle USDC on Monad mainnet (chain 143). Ignored on testnet. */
  USDC_ADDRESS: z
    .string()
    .regex(/^0x[0-9a-fA-F]{40}$/)
    .optional()
    .or(z.literal("")),
  /** Last-resort USD/NGN if live FX feeds are unreachable. */
  USD_NGN_RATE: z.coerce.number().positive().default(1600),
});

export type Env = z.infer<typeof envSchema>;

export const env = envSchema.parse(process.env);
