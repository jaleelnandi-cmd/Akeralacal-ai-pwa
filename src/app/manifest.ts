import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kerala Cal AI",
    short_name: "Kerala Cal",
    description: "Food is a habit, not a 'have it'. Kerala family meal & calorie tracker PWA.",
    start_url: "/",
    display: "standalone",
    theme_color: "#5b1721",
    background_color: "#f7efe4",
    icons: [
      {
        src: "/icons/kerala-cal-icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}