"use client";

import * as React from "react";
import Link from "next/link";
import { createPortal } from "react-dom";

export function InfoModal({
  title,
  description,
  closeHref
}: {
  title: string;
  description: string;
  closeHref: string;
}) {
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  React.useEffect(() => {
    if (!mounted) {
      return;
    }

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        window.location.href = closeHref;
      }
    }

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleEscape);
    };
  }, [closeHref, mounted]);

  if (!mounted) {
    return null;
  }

  return createPortal(
    <div className="fixed inset-0 z-[180] flex items-center justify-center bg-[rgba(244,248,246,0.82)] p-4 backdrop-blur-[6px]">
      <div className="surface-card w-full max-w-[520px] !p-6 sm:!p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="section-heading font-kharkiv">{title}</h3>
            <p className="mt-3 text-sm leading-6 text-foreground/58">{description}</p>
          </div>

          <Link
            href={closeHref}
            className="btn-secondary h-11 w-11 shrink-0 rounded-full px-0 py-0 text-lg"
            aria-label="Закрыть"
          >
            ×
          </Link>
        </div>

        <div className="mt-6 flex justify-end">
          <Link href={closeHref} className="btn-primary h-12 px-5">
            Понятно
          </Link>
        </div>
      </div>
    </div>,
    document.body
  );
}
