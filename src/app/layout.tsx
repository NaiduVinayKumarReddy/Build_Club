import type { Metadata } from "next";
import { IBM_Plex_Mono, Manrope, Space_Grotesk } from "next/font/google";
import "@/styles/globals.css";
import { CinematicProvider } from "@/components/cinematic/CinematicProvider";
import { DeferredCinematicSystems } from "@/components/cinematic/DeferredEffects";
import { FilmOverlay } from "@/components/cinematic/FilmOverlay";
import { PageTransition } from "@/components/cinematic/PageTransition";
import { Preloader } from "@/components/cinematic/Preloader";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-manrope",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: {
    default: "BUILD CLUB — The Forge Film | Vishnu Institute of Technology",
    template: "%s | BUILD CLUB — VIT Bhimavaram",
  },
  description:
    "BUILD BEYOND THE BLUEPRINT. Student engineering workshop at Vishnu Institute of Technology, Bhimavaram — hardware, electronics, robotics, software, and hands-on building.",
  keywords: [
    "BUILD CLUB",
    "Vishnu Institute of Technology",
    "Bhimavaram",
    "The Forge Film",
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
    title: "BUILD CLUB — The Forge Film | Vishnu Institute of Technology",
    description:
      "Ideas don't build themselves. We do. Hardware, robotics, software, and hands-on engineering at VIT Bhimavaram.",
    images: [{ url: "/brand/og-image.png", width: 1200, height: 630, alt: "BUILD CLUB" }],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "BUILD CLUB — The Forge Film | VIT Bhimavaram",
    description:
      "Student engineering workshop at Vishnu Institute of Technology, Bhimavaram.",
    images: ["/brand/og-image.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`dark ${spaceGrotesk.variable} ${manrope.variable} ${ibmPlexMono.variable}`}
    >
      <body className="min-h-screen bg-background text-text-primary font-sans antialiased">
        <CinematicProvider>
          <Preloader />
          <DeferredCinematicSystems />
          <FilmOverlay />
          <div id="bc-page-shell" className="relative z-10">
            <PageTransition>{children}</PageTransition>
          </div>
        </CinematicProvider>
      </body>
    </html>
  );
}
