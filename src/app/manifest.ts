import type { MetadataRoute } from "next";

/** Lets people add ChipBack to their Home Screen. iPhones need it for alerts. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "ChipBack",
    short_name: "ChipBack",
    description: "Collect money as a group.",
    start_url: "/",
    display: "standalone",
    background_color: "#fbf7ef",
    theme_color: "#fbf7ef",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
