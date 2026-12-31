"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ClubAddress } from "@/components/layout/ClubAddress";
import { useSiteChrome } from "@/components/site/SiteChromeProvider";
import { isNavHrefVisible } from "@/lib/data/launch-mode";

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
      ["/announcements", "Announcements"],
      ["/join", "Join Us"],
      ["/contact", "Contact"],
    ],
  },
] as const;

const linkClass =
  "footer-link inline-flex min-h-[44px] items-center font-body text-body-md text-on-primary md:min-h-[32px]";

export function SiteFooter() {
  const { sections, address, footerBlurb, contactEmail, socialLinks } = useSiteChrome();

  return (
    <footer id="site-footer" className="on-dark bg-primary text-on-primary">
      <div className="page-container pt-section-md pb-gutter-lg">
        <div className="grid grid-cols-2 gap-gutter-xl md:grid-cols-12">
          <div className="flex flex-col col-span-2 gap-gutter-md md:col-span-5">
            <div className="flex items-center gap-gutter-sm">
              <Image
                src="/brand/emblem.webp"
                alt="BUILD CLUB official emblem"
                width={56}
                height={56}
                className="h-14 w-14 shrink-0 rounded-sm border border-blueprint-line object-cover"
              />
              <div className="flex flex-col">
                <span className="poster font-display text-[34px] leading-none text-on-primary">BUILD CLUB</span>
                <span className="mt-gutter-xs font-body text-body-sm text-on-blueprint-variant">
                  Student engineering workshop
                </span>
              </div>
            </div>
            <p className="max-w-sm text-pretty font-body text-body-md text-on-blueprint-variant">
              {footerBlurb}
            </p>
          </div>

          {COLUMNS.map((column) => (
            <div key={column.title} className="flex flex-col gap-gutter-sm md:col-span-2">
              <span className="font-label text-label-lg text-on-blueprint-variant">
                {column.title}
              </span>
              <ul className="flex flex-col">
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

          <div className="flex flex-col col-span-2 gap-gutter-sm md:col-span-3">
            <span className="font-label text-label-lg text-on-blueprint-variant">
              Workshop Location
            </span>
            <ClubAddress
              address={address}
              className="text-body-md leading-relaxed text-on-blueprint-variant"
            />
            {contactEmail && (
              <a href={`mailto:${contactEmail}`} className={`${linkClass} w-fit break-all`}>
                {contactEmail}
              </a>
            )}
            {socialLinks.length > 0 && (
              <div className="flex flex-wrap gap-x-gutter-lg">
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

        <div className="mt-gutter-xl flex flex-col items-start justify-between gap-gutter-sm border-t border-blueprint-line pt-gutter-lg sm:flex-row sm:items-center">
          <span className="font-body text-body-sm text-on-blueprint-variant">
            © {new Date().getFullYear()} BUILD CLUB · Vishnu Institute of Technology
          </span>
          <span className="font-body text-body-sm text-on-blueprint-variant">
            Build Beyond the Blueprint.
          </span>
        </div>
      </div>
    </footer>
  );
}
