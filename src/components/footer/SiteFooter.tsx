"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ClubAddress } from "@/components/layout/ClubAddress";
import { useSiteChrome } from "@/components/site/SiteChromeProvider";
import { isNavHrefVisible } from "@/lib/data/launch-mode";
import { cn } from "@/lib/utilities/cn";

const COLUMNS = [
  {
    title: "Workshop",
    links: [
      ["/about", "About"],
      ["/activities", "Activities"],
      ["/events", "Events"],
      ["/projects", "Projects"],
      ["/team", "Team"],
    ],
  },
  {
    title: "Explore",
    links: [
      ["/gallery", "Gallery"],
      ["/journal", "Journal"],
      ["/announcements", "Announcements"],
      ["/join", "Join Us"],
      ["/contact", "Contact"],
    ],
  },
] as const;

const linkClass = "font-body text-body-sm text-on-mist-mint hover:underline";

/** `divider` is off where the last section already ends with its own line. */
export function SiteFooter({ divider = true }: { divider?: boolean }) {
  const { sections, address, footerBlurb, contactEmail, socialLinks } = useSiteChrome();

  return (
    <footer id="site-footer" className={cn("bg-mist-mint text-on-mist-mint", divider && "border-t border-soft-border")}>
      <div className="mx-auto max-w-[1200px] px-gutter-md py-section-sm md:px-gutter-lg">
        <div className="grid grid-cols-1 gap-gutter-xl md:grid-cols-12">
          <div className="flex flex-col gap-gutter-md md:col-span-5">
            <div className="flex items-center gap-gutter-sm">
              <Image
                src="/brand/emblem.webp"
                alt="BUILD CLUB official emblem"
                width={40}
                height={40}
                className="h-10 w-10 shrink-0 rounded-sm border border-soft-border object-cover"
              />
              <div className="flex flex-col">
                <span className="font-headline text-title-md text-on-mist-mint">BUILD CLUB</span>
                <span className="font-mono text-mono-sm text-on-surface-variant">
                  STUDENT ENGINEERING WORKSHOP
                </span>
              </div>
            </div>
            <p className="max-w-sm text-pretty font-body text-body-sm text-on-surface-variant">
              {footerBlurb}
            </p>
          </div>

          {COLUMNS.map((column) => (
            <div key={column.title} className="flex flex-col gap-gutter-sm md:col-span-2">
              <span className="font-mono text-mono-sm uppercase text-on-surface-variant">
                {column.title}
              </span>
              <ul className="flex flex-col gap-gutter-xs">
                {column.links
                  .filter(([href]) => href === "/join" || isNavHrefVisible(href, sections))
                  .map(([href, label]) => (
                    <li key={href}>
                      <Link href={href} className={linkClass}>
                        {label}
                      </Link>
                    </li>
                  ))}
              </ul>
            </div>
          ))}

          <div className="flex flex-col gap-gutter-sm md:col-span-3">
            <span className="font-mono text-mono-sm uppercase text-on-surface-variant">
              Workshop Location
            </span>
            <ClubAddress
              address={address}
              className="text-body-sm leading-relaxed text-on-surface-variant"
            />
            {contactEmail && (
              <a href={`mailto:${contactEmail}`} className={`${linkClass} w-fit break-all`}>
                {contactEmail}
              </a>
            )}
            {socialLinks.length > 0 && (
              <div className="flex flex-wrap gap-x-gutter-md gap-y-gutter-xs">
                {socialLinks.map((social) => (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={linkClass}
                  >
                    {social.label}
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="mt-gutter-xl flex flex-col items-start justify-between gap-gutter-sm border-t border-soft-border pt-gutter-lg sm:flex-row sm:items-center">
          <span className="font-mono text-mono-sm text-on-surface-variant">
            © {new Date().getFullYear()} BUILD CLUB · Vishnu Institute of Technology
          </span>
          <span className="font-mono text-mono-sm text-on-surface-variant">
            Build Beyond the Blueprint.
          </span>
        </div>
      </div>
    </footer>
  );
}
