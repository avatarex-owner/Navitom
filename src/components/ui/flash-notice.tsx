"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export function FlashNotice({
  children,
  className,
  duration = 3000
}: {
  children: React.ReactNode;
  className?: string;
  duration?: number;
}) {
  const [visible, setVisible] = React.useState(true);

  React.useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setVisible(false);
    }, duration);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [duration]);

  if (!visible) {
    return null;
  }

  return <div className={cn(className)}>{children}</div>;
}
