import dotenv from "dotenv";
import pg from "pg";

dotenv.config();

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is not set");
}

const client = new pg.Client({ connectionString: databaseUrl });

try {
  await client.connect();
  await client.query("DROP TABLE IF EXISTS users CASCADE");
  await client.query("DROP TYPE IF EXISTS user_gender");
  await client.query("DROP TYPE IF EXISTS user_role");
  console.log("Database reset complete — users table dropped.");
} catch (error) {
  console.error("Database reset failed:", error);
  process.exit(1);
} finally {
  await client.end();
}
