import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Futels: Future Intelligence Tools",
    short_name: "Futels",
    description: "Small, sharp software, one product at a time.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#121212",
    icons: [
      { src: "/icons/futels-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/futels-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
