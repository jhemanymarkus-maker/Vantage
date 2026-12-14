import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { count } from "drizzle-orm";
import { auth } from ".";
import { db } from "@/db";
import { user } from "@/db/schema";

export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}

/** Voor beveiligde pagina's: zonder sessie → naar inloggen (of eerst account aanmaken). */
export async function requireSession() {
  const session = await getSession();
  if (!session) redirect((await hasAccount()) ? "/login" : "/setup");
  return session;
}

export async function hasAccount() {
  const [{ value }] = await db.select({ value: count() }).from(user);
  return value > 0;
}
