import "server-only";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

// DATABASE_URL komt uit Vercel (Neon-integratie). Nooit in frontendcode.
const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL ontbreekt");

export const db = drizzle(neon(url), { schema });
