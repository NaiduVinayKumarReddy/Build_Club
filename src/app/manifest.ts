import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "BUILD CLUB — The Forge Film | VIT Bhimavaram",
    short_name: "BUILD CLUB",
    description:
      "Student engineering workshop at Vishnu Institute of Technology, Bhimavaram — hardware, electronics, robotics, software, and hands-on building.",
    start_url: "/",
    display: "standalone",
    background_color: "#0B0F0E",
    theme_color: "#0B0F0E",
    icons: [
      {
        src: "/brand/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/brand/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/favicon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
