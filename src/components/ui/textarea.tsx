import * as React from "react";
import { cn } from "@/lib/utils";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => {
  const isInvalid = props["aria-invalid"] === true || props["aria-invalid"] === "true";

  return (
  <textarea
    ref={ref}
    className={cn(
      "flex min-h-[132px] w-full rounded-[22px] border border-input bg-background/70 px-4 py-3 text-sm text-foreground shadow-none transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background invalid:border-rust/35 invalid:bg-rust/5 invalid:text-foreground invalid:focus-visible:ring-rust/20 disabled:cursor-not-allowed disabled:opacity-50",
      isInvalid && "border-rust/35 bg-rust/5 focus-visible:ring-rust/20",
      className
    )}
    {...props}
  />
);
});

Textarea.displayName = "Textarea";
