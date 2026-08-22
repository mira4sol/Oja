import { pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const userRoleEnum = pgEnum("user_role", ["user", "admin"]);
export const userGenderEnum = pgEnum("user_gender", [
  "female",
  "male",
  "other",
]);

export const usersTable = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  privyUserId: text("privy_user_id").notNull().unique(),
  email: text("email"),
  walletAddress: text("wallet_address"),
  firstName: text("first_name"),
  lastName: text("last_name"),
  gender: userGenderEnum("gender"),
  role: userRoleEnum("role").notNull().default("user"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export type DbUser = typeof usersTable.$inferSelect;
export type UserRole = DbUser["role"];
export type UserGender = NonNullable<DbUser["gender"]>;
