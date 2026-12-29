import type { Metadata } from "next";
import { connection } from "next/server";
import { DM_Sans, IBM_Plex_Mono, Manrope } from "next/font/google";
import "@/styles/globals.css";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { OfflineNotice } from "@/components/errors/OfflineNotice";
import { LiveContentSync } from "@/components/live/LiveContentSync";
import { OpeningScreen } from "@/components/motion/OpeningScreen";
import { PageLoader } from "@/components/motion/PageLoader";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import { SiteChromeProvider } from "@/components/site/SiteChromeProvider";
import { getContentRevision } from "@/lib/data/content-revision";
import { getSiteChrome } from "@/lib/data/repository";
import { siteUrl } from "@/lib/utilities/site-url";

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-manrope",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--font-dm-sans",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: "500",
  variable: "--font-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: "BUILD CLUB — Vishnu Institute of Technology, Bhimavaram",
    template: "%s | BUILD CLUB — VIT Bhimavaram",
  },
  description:
    "BUILD BEYOND THE BLUEPRINT. Student engineering workshop at Vishnu Institute of Technology, Bhimavaram — hardware, electronics, robotics, software, and hands-on building.",
  keywords: [
    "BUILD CLUB",
    "Vishnu Institute of Technology",
    "Bhimavaram",
    "Engineering Workshop",
    "Hardware",
    "Robotics",
    "Software",
    "Makerspace",
  ],
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/brand/favicon-32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: [
      { url: "/brand/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  openGraph: {
    title: "BUILD CLUB — Vishnu Institute of Technology, Bhimavaram",
    description:
      "Ideas don't build themselves. We do. Hardware, robotics, software, and hands-on engineering at VIT Bhimavaram.",
    images: [{ url: "/brand/og-image-light.png", width: 1200, height: 630, alt: "BUILD CLUB" }],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "BUILD CLUB — Vishnu Institute of Technology, Bhimavaram",
    description:
      "Student engineering workshop at Vishnu Institute of Technology, Bhimavaram.",
    images: ["/brand/og-image-light.png"],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await connection();
  // Read the revision first: content read after it can only be newer, so no change is missed
  const revision = await getContentRevision();
  const chrome = await getSiteChrome();

  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      // The opening screen marks this element before React starts
      suppressHydrationWarning
      className={`${manrope.variable} ${dmSans.variable} ${plexMono.variable}`}
    >
      <body className="min-h-screen bg-surface font-body text-on-surface antialiased">
        <OpeningScreen />
        <AuthProvider>
          <LiveContentSync revision={revision} />
          <SmoothScroll />
          <PageLoader />
          <OfflineNotice />
          <SiteChromeProvider value={chrome}>{children}</SiteChromeProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
