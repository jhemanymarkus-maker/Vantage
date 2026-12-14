// Controle van de webshop-URL. De server doet aanroepen naar dit adres,
// dus alleen openbare https-sites zijn toegestaan (geen localhost of interne adressen).
export function normalizeStoreUrl(input: string): { ok: true; url: string } | { ok: false; error: string } {
  let u: URL;
  try { u = new URL(/^https?:\/\//i.test(input.trim()) ? input.trim() : `https://${input.trim()}`); }
  catch { return { ok: false, error: "Dit is geen geldig webadres." }; }
  if (u.protocol !== "https:") return { ok: false, error: "Het adres moet met https:// beginnen." };
  const h = u.hostname.toLowerCase();
  const isIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(h) || h.includes(":");
  if (isIp || h === "localhost" || !h.includes(".") || /\.(local|internal|lan|home)$/.test(h)) {
    return { ok: false, error: "Gebruik het openbare webadres van je webshop." };
  }
  return { ok: true, url: `${u.protocol}//${u.host}` };
}
