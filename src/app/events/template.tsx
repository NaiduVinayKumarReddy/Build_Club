import React, { ViewTransition } from "react";

/** Fades from one page to the next. The header stays still (see "Between pages" in globals.css). */
export default function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="page" exit="page" default="none">
      {children}
    </ViewTransition>
  );
}
