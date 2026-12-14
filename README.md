# Vantage

Controlecentrum voor de WooCommerce-webshop (babiesflow.store). Zie `CLAUDE.md` voor de functionele blauwdruk.

## Stack
Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Recharts · lucide-react.
Gepland: Postgres (Neon) + Drizzle ORM, Better Auth, hosting op Vercel.

## Lokaal draaien
```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # productiebuild controleren
```

## Status
- [x] Fase 1 — basisstructuur, designsysteem, navigatie (desktop/tablet/mobiel), lege/laad/foutschermen
- [ ] Fase 2 — inloggen + Personal Profile (vereist database)
- [ ] Fase 3 — onboarding + Store Information
- [ ] Fase 4 — WooCommerce-koppeling + verbindingstest
- [ ] Fase 5 — eerste synchronisatie + webhooks

Er wordt nergens voorbeelddata getoond: zonder koppeling tonen alle pagina's een duidelijke lege staat.
