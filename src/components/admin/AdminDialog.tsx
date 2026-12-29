"use client";

import React, { useLayoutEffect, useRef } from "react";

/**
 * Modal built on the native <dialog>: the browser traps focus, makes the page behind inert,
 * handles Escape and returns focus to the button that opened it.
 */
export function AdminDialog({
  label,
  onClose,
  children,
  flush = false,
}: {
  label: string;
  onClose: () => void;
  children: React.ReactNode;
  /** Fills the whole screen instead of floating with a margin. */
  flush?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  // A layout effect cleans up while the dialog is still on the page. Closing it any later would
  // leave the browser unable to hand focus back to the button that opened it.
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    dialog.showModal();
    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.documentElement.style.overflow = previousOverflow;
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(e) => {
        // File pickers inside the dialog also emit "cancel" when dismissed
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        onClose();
      }}
      onClose={(e) => {
        if (e.target === e.currentTarget && !ref.current?.open) onClose();
      }}
      className="admin-dialog fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none border-0 bg-deep-workshop-ink/55 p-0 text-text-primary backdrop:bg-transparent"
    >
      <div
        className={
          flush ? "h-full w-full" : "flex h-full w-full items-center justify-center p-3 sm:p-6"
        }
      >
        {children}
      </div>
    </dialog>
  );
}
