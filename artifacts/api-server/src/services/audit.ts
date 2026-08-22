import { desc, eq } from "drizzle-orm";
import { db, auditEventsTable, type AuditKind, type DbUser } from "../db";

export function actorLabel(user: Pick<DbUser, "firstName" | "lastName" | "email" | "walletAddress">) {
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();
  return name || user.email || user.walletAddress || "Admin";
}

export function toPublicAudit(row: typeof auditEventsTable.$inferSelect) {
  return {
    id: row.id,
    actor: row.actor,
    action: row.action,
    target: row.target,
    kind: row.kind,
    detail: row.detail,
    txHash: row.txHash,
    createdAt: row.createdAt.toISOString(),
  };
}

export const auditService = {
  list: async (kind?: AuditKind) => {
    const rows = kind
      ? await db
          .select()
          .from(auditEventsTable)
          .where(eq(auditEventsTable.kind, kind))
          .orderBy(desc(auditEventsTable.createdAt))
      : await db.select().from(auditEventsTable).orderBy(desc(auditEventsTable.createdAt));
    return rows.map(toPublicAudit);
  },

  record: async (input: {
    actor: DbUser;
    action: string;
    target: string;
    kind: AuditKind;
    detail: string;
    txHash?: string | null;
  }) => {
    const [row] = await db
      .insert(auditEventsTable)
      .values({
        actorUserId: input.actor.id,
        actor: actorLabel(input.actor),
        action: input.action,
        target: input.target,
        kind: input.kind,
        detail: input.detail,
        txHash: input.txHash ?? null,
      })
      .returning();
    return row;
  },
};
