"use client";

import React, { createContext, useContext } from "react";
import type { SiteChrome } from "@/lib/types/domain";

const SiteChromeContext = createContext<SiteChrome | null>(null);

/** CMS-managed values shared by the header, footer and contact page. */
export function SiteChromeProvider({
  value,
  children,
}: {
  value: SiteChrome;
  children: React.ReactNode;
}) {
  return <SiteChromeContext.Provider value={value}>{children}</SiteChromeContext.Provider>;
}

export function useSiteChrome(): SiteChrome {
  const value = useContext(SiteChromeContext);
  if (!value) throw new Error("useSiteChrome must be used inside SiteChromeProvider.");
  return value;
}
