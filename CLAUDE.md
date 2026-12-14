# CLAUDE.md — E-commerce Dashboard App ("Orbit", voorheen "Vantage")

> **Scope-wijziging door de eigenaar (14-12-2026) — gaat vóór alles hieronder:**
> - **AliExpress vervalt volledig.** Geen leveranciersintegratie, geen AliExpress-API,
>   geen doorsturen van orders naar een leverancier. Alle AliExpress-onderdelen in dit
>   document (o.a. stap 5, 6.4, 6.5, 8, 13, bouwvolgorde punt 10) worden genegeerd.
> - Kern van de app: **zien hoeveel producten verkocht zijn en wanneer**, en dat
>   gegevens worden bijgewerkt zodra een product verkocht wordt.
> - **Geen API-koppelingen bouwen die niet nodig zijn** voor dat doel.
> - Het originele document hieronder is afgekapt in sectie 21 (rest volgt nog).

(originele tekst van de eigenaar volgt hieronder — zie chat 14-12-2026)

## Slot van sectie 21 (aangeleverd door eigenaar)
- Maak geen knoppen of functies die alleen visueel werken; acties moeten daadwerkelijk
  functioneren of duidelijk als nog niet beschikbaar worden aangeduid.
- Werk niet vooruit op niet-goedgekeurde leveranciersplatforms of extra functionaliteiten.

## Projectfeiten (analyse 14-12-2026)
- Webshop: https://babiesflow.store — WordPress 7.2, WooCommerce 11.3.2, valuta EUR, locale nl_NL.
- Plugins: AliNext Lite (AliExpress-import; SKU = AliExpress-product-ID), Stripe, WP Mail SMTP, Elementor.
- Interfacetaal: Nederlands (menunamen volgens sectie 4 mogen Engels blijven).

@AGENTS.md
