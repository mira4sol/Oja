import { eq } from "drizzle-orm";
import type { User as PrivyUser } from "@privy-io/node";
import { db, type DbUser, usersTable } from "../db";
import type { UserGender } from "../db/schema/users";
import { extractEmail, extractWalletAddress } from "./identity";

export type PublicUser = {
  id: string;
  privyUserId: string;
  email: string | null;
  walletAddress: string | null;
  firstName: string | null;
  lastName: string | null;
  gender: UserGender | null;
  role: DbUser["role"];
  setupComplete: boolean;
};

export function isSetupComplete(user: DbUser): boolean {
  return Boolean(user.firstName && user.lastName && user.gender);
}

export function toPublicUser(user: DbUser): PublicUser {
  return {
    id: user.id,
    privyUserId: user.privyUserId,
    email: user.email,
    walletAddress: user.walletAddress,
    firstName: user.firstName,
    lastName: user.lastName,
    gender: user.gender,
    role: user.role,
    setupComplete: isSetupComplete(user),
  };
}

export const usersService = {
  /**
   * Create the local account on first authenticated request.
   * New accounts default to role=user. Admin is stored on the user row, not env.
   */
  syncFromPrivy: async (privyUser: PrivyUser): Promise<DbUser> => {
    const [existing] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.privyUserId, privyUser.id))
      .limit(1);

    const email = extractEmail(privyUser) ?? existing?.email ?? null;
    const walletAddress =
      extractWalletAddress(privyUser) ?? existing?.walletAddress ?? null;
    const now = new Date();

    const [user] = await db
      .insert(usersTable)
      .values({
        privyUserId: privyUser.id,
        email,
        walletAddress,
        role: "user",
      })
      .onConflictDoUpdate({
        target: usersTable.privyUserId,
        set: {
          email,
          walletAddress,
          updatedAt: now,
        },
      })
      .returning();

    if (!user) {
      throw new Error("Failed to sync user account");
    }

    return user;
  },

  list: async () => {
    const rows = await db.select().from(usersTable);
    return rows
      .slice()
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .map((user) => ({
        ...toPublicUser(user),
        createdAt: user.createdAt.toISOString(),
      }));
  },

  completeSetup: async (
    userId: string,
    profile: {
      firstName: string;
      lastName: string;
      gender: UserGender;
    },
  ): Promise<DbUser> => {
    const [user] = await db
      .update(usersTable)
      .set({
        firstName: profile.firstName,
        lastName: profile.lastName,
        gender: profile.gender,
        updatedAt: new Date(),
      })
      .where(eq(usersTable.id, userId))
      .returning();

    if (!user) {
      throw new Error("Failed to complete setup");
    }

    return user;
  },
};
