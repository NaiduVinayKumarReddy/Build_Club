import type { Metadata } from "next";
import { connection } from "next/server";
import {
  Bricolage_Grotesque,
  Instrument_Serif,
  JetBrains_Mono,
  Manrope,
} from "next/font/google";
import "@/styles/globals.css";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { CinematicProvider } from "@/components/cinematic/CinematicProvider";
import { DeferredCinematicSystems } from "@/components/cinematic/DeferredEffects";
import { FilmOverlay } from "@/components/cinematic/FilmOverlay";
import { PageTransition } from "@/components/cinematic/PageTransition";
import { Preloader } from "@/components/cinematic/Preloader";
import { LiveContentSync } from "@/components/live/LiveContentSync";
import { SiteChromeProvider } from "@/components/site/SiteChromeProvider";
import { getContentRevision } from "@/lib/data/content-revision";
import { getSiteChrome } from "@/lib/data/repository";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-bricolage",
  display: "swap",
  preload: true,
});

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-manrope",
  display: "swap",
  preload: true,
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jetbrains-mono",
  display: "swap",
  preload: true,
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["italic", "normal"],
  variable: "--font-instrument-serif",
  display: "swap",
  preload: false,
});

const THEME_INIT_SCRIPT = `(function(){try{var k="buildclub-theme";var t=localStorage.getItem(k);var r=(t==="dark"||t==="light")?t:"light";var d=document.documentElement;if(r==="dark"){d.classList.add("dark");}else{d.classList.remove("dark");}d.dataset.theme=r;}catch(e){}})();`;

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
    images: [{ url: "/brand/og-image-light.png", width: 1200, height: 630, alt: "BUILD CLUB" }],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "BUILD CLUB — The Forge Film | VIT Bhimavaram",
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
      suppressHydrationWarning
      className={`${bricolage.variable} ${manrope.variable} ${jetbrainsMono.variable} ${instrumentSerif.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-background text-text-primary font-sans antialiased">
        <AuthProvider>
          <ThemeProvider>
            <CinematicProvider>
              <Preloader />
              <LiveContentSync revision={revision} />
              <DeferredCinematicSystems />
              <FilmOverlay />
              <div id="bc-page-shell" className="relative z-10">
                <SiteChromeProvider value={chrome}>
                  <PageTransition>{children}</PageTransition>
                </SiteChromeProvider>
              </div>
            </CinematicProvider>
          </ThemeProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
