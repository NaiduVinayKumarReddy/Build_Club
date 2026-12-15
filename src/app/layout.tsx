import type { Metadata } from "next";
import { IBM_Plex_Mono, Manrope, Space_Grotesk } from "next/font/google";
import "@/styles/globals.css";
import { CinematicProvider } from "@/components/cinematic/CinematicProvider";
import { LenisScroll } from "@/components/cinematic/LenisScroll";
import { AmbientAtelierCanvas } from "@/components/cinematic/AmbientAtelierCanvas";
import { FilmOverlay } from "@/components/cinematic/FilmOverlay";
import { LensCursor } from "@/components/cinematic/LensCursor";
import { Preloader } from "@/components/cinematic/Preloader";
import { PageTransition } from "@/components/cinematic/PageTransition";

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
    "BUILD BEYOND THE BLUEPRINT. Student engineering atelier at Vishnu Institute of Technology, Bhimavaram — hardware, electronics, robotics, software, and experimental fabrication.",
  keywords: [
    "BUILD CLUB",
    "Vishnu Institute of Technology",
    "Bhimavaram",
    "The Forge Film",
    "Engineering Atelier",
    "Hardware",
    "Robotics",
    "Software",
    "Makerspace",
  ],
  openGraph: {
    title: "BUILD CLUB — The Forge Film | Vishnu Institute of Technology",
    description:
      "Ideas don't build themselves. We do. Hardware, robotics, software, and experimental engineering at VIT Bhimavaram.",
    images: [{ url: "/images/og-forge-film.webp", width: 1280, height: 720 }],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "BUILD CLUB — The Forge Film | VIT Bhimavaram",
    description:
      "Student engineering atelier at Vishnu Institute of Technology, Bhimavaram.",
    images: ["/images/og-forge-film.webp"],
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
          <LenisScroll />
          <AmbientAtelierCanvas />
          <FilmOverlay />
          <LensCursor />
          <Preloader />
          <div className="relative z-10">
            <PageTransition>{children}</PageTransition>
          </div>
        </CinematicProvider>
      </body>
    </html>
  );
}
