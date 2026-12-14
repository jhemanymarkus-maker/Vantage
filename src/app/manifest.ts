import type { MetadataRoute } from "next";

// Maakt "Toevoegen aan beginscherm" mogelijk: de app opent zonder browserbalk en met het Vantage-icoon.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Vantage",
    short_name: "Vantage",
    description: "Controlecentrum voor je WooCommerce-webshop",
    lang: "nl",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#111116",
    theme_color: "#111116",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
