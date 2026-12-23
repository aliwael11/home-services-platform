import type { Prisma } from '../generated/prisma/client';

/**
 * Call it first in a transaction that writes a customer's personal data. It holds a shared
 * lock on the user row, so account deletion (US-23) waits for the write and then sees it;
 * after a deletion it returns false and nothing may be written.
 */
export async function lockActiveUser(
  tx: Prisma.TransactionClient,
  userId: string,
): Promise<boolean> {
  const rows = await tx.$queryRaw<unknown[]>`
    SELECT 1 FROM users WHERE id = ${userId}::uuid AND deleted_at IS NULL FOR SHARE`;
  return rows.length === 1;
}
