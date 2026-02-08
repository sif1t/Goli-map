import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Goli-Map - Dhaka Crowdsourced Mapping",
    short_name: "Goli-Map",
    description:
      "A high-performance offline-first PWA for crowdsourced mapping in Dhaka",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#2563eb",
    orientation: "portrait-primary",
    icons: [
      {
        src: "/icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any maskable",
      },
      {
        src: "/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any maskable",
      },
    ],
    categories: ["navigation", "utilities", "productivity"],
    shortcuts: [
      {
        name: "Add Report",
        short_name: "Add",
        description: "Add a new report to the map",
        url: "/?action=add",
        icons: [{ src: "/icon-192x192.png", sizes: "192x192" }],
      },
    ],
  };
}
