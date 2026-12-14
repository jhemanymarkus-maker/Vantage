import { handleWooWebhook } from "@/lib/woo/webhook";

const MAX_BYTES = 2_000_000;

export async function POST(req: Request, ctx: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/.test(storeId)) return new Response("onbekend", { status: 404 });
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > MAX_BYTES) return new Response("te groot", { status: 413 });
  const raw = await req.text();
  if (raw.length > MAX_BYTES) return new Response("te groot", { status: 413 });
  const r = await handleWooWebhook(storeId, raw, req.headers);
  return new Response(r.body, { status: r.status });
}
