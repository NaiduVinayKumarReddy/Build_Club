import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

// Razorpay Checkout loads its script here and shows the payment window in a frame of its own
const razorpay = "https://checkout.razorpay.com https://api.razorpay.com";

const contentSecurityPolicy = [
  "default-src 'self'",
  // Next.js streams page data through inline scripts
  `script-src 'self' 'unsafe-inline' https://checkout.razorpay.com${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: https:",
  "font-src 'self' data:",
  `connect-src 'self' data: blob: https://*.razorpay.com${isDev ? " ws:" : ""}`,
  `frame-src 'self' ${razorpay}`,
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  `form-action 'self' https://api.razorpay.com`,
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  output: "standalone",
  experimental: {
    authInterrupts: true,
    // Seconds a visitor's browser keeps pages it has already loaded, so going back and forth is
    // instant. A CMS change or a submitted form empties this cache at once (router.refresh).
    staleTimes: { dynamic: 30, static: 60 },
  },
  images: {
    formats: ["image/avif", "image/webp"],
    // Uploads get a new address whenever they change, so a resized copy can be kept for a month
    minimumCacheTTL: 2_678_400,
    remotePatterns: [
      // External CMS images are served unoptimized, so the optimizer never needs other hosts.
      // A wildcard here would let anyone use this server as an open image proxy.
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
        ],
      },
      {
        // Files in /public keep their name when replaced: use the copy for a day, then check
        // again in the background while still showing it
        source: "/:path(brand/.*|images/.*|favicon\\.svg)",
        headers: [
          { key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" },
        ],
      },
    ];
  },
};

export default nextConfig;
