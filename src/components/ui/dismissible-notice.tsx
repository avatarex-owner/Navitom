"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export function DismissibleNotice({
  children,
  className
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const [visible, setVisible] = React.useState(true);

  if (!visible) {
    return null;
  }

  return (
    <div className={cn("relative pr-14", className)}>
      <button
        type="button"
        onClick={() => setVisible(false)}
        className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full text-current/58 transition hover:bg-black/5 hover:text-current"
        aria-label="Закрыть уведомление"
      >
        ×
      </button>
      {children}
    </div>
  );
}
