import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { store, wooConnection } from "@/db/schema";

export async function getStoreForUser(userId: string) {
  const [row] = await db.select().from(store).where(eq(store.userId, userId)).limit(1);
  return row ?? null;
}

export async function getWooForStore(storeId: string) {
  const [row] = await db.select().from(wooConnection).where(eq(wooConnection.storeId, storeId)).limit(1);
  return row ?? null;
}
