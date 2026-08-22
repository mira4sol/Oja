import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import { env } from "../utils/env";
import * as schema from "./schema";

const { Pool } = pg;

export const pool = new Pool({ connectionString: env.DATABASE_URL });
export const db = drizzle(pool, { schema });

export * from "./schema";
