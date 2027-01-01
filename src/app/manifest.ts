import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "NutriTrack",
    short_name: "NutriTrack",
    description: "NutriTrack - ഭക്ഷണ ട്രാക്കിംഗ് ആപ്പ് (മെഡിക്കൽ ഉപദേശമല്ല)",
    start_url: "/",
    display: "standalone",
    background_color: "#f7efe4",
    theme_color: "#1e3a8a",
    icons: [
      {
        src: "/nutritrack-logo.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/nutritrack-logo.svg",
        sizes: "192x192",
        type: "image/svg+xml",
        purpose: "maskable",
      },
      {
        src: "/nutritrack-logo.svg",
        sizes: "512x512",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}
