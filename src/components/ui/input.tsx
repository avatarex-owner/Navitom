import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, ...props }, ref) => {
    const isInvalid = props["aria-invalid"] === true || props["aria-invalid"] === "true";

    return (
    <input
      type={type}
      className={cn(
        "ui-input flex h-12 w-full rounded-xl border border-input bg-background/70 px-4 py-3 text-sm text-foreground shadow-none transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background invalid:border-rust/35 invalid:bg-rust/5 invalid:text-foreground invalid:focus-visible:ring-rust/20 disabled:cursor-not-allowed disabled:opacity-50",
        isInvalid && "border-rust/35 bg-rust/5 focus-visible:ring-rust/20",
        className
      )}
      ref={ref}
      {...props}
    />
  );
}
);

Input.displayName = "Input";
