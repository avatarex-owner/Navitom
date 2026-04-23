"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ServerFormAction =
  | string
  | ((formData: FormData) => void | Promise<void>);

type ConfirmSubmitButtonProps = Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  "formAction"
> & {
  confirmMessage: string;
  formAction?: ServerFormAction;
};

export function ConfirmSubmitButton({
  confirmMessage,
  onClick,
  className,
  children,
  ...props
}: ConfirmSubmitButtonProps) {
  const [open, setOpen] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);
  const buttonRef = React.useRef<HTMLButtonElement>(null);
  const bypassConfirmRef = React.useRef(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  React.useEffect(() => {
    if (!open) {
      return;
    }

    const previousOverflow = document.body.style.overflow;

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const modal = open && mounted
    ? createPortal(
        <div
          className="fixed inset-0 z-[170] flex items-center justify-center bg-[rgba(244,248,246,0.82)] p-4 backdrop-blur-[6px]"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-[480px] rounded-[32px] border border-foreground/8 bg-white p-6 shadow-[0_32px_80px_rgba(15,56,53,0.18)] sm:p-7"
            onClick={(event) => event.stopPropagation()}
          >
            <h3 className="section-heading font-kharkiv">Подтвердите действие</h3>
            <p className="mt-3 text-sm leading-6 text-foreground/58">{confirmMessage}</p>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "h-12 rounded-[20px] border-foreground/8 bg-white px-5"
                )}
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  bypassConfirmRef.current = true;
                  buttonRef.current?.click();
                }}
                className="btn-danger h-12 rounded-[20px] px-5"
              >
                Подтвердить
              </button>
            </div>
          </div>
        </div>,
        document.body
      )
    : null;

  return (
    <>
      <button
        {...props}
        ref={buttonRef}
        className={className}
        onClick={(event) => {
          if (bypassConfirmRef.current) {
            bypassConfirmRef.current = false;
            onClick?.(event);
            return;
          }

          event.preventDefault();
          setOpen(true);
        }}
      >
        {children}
      </button>
      {modal}
    </>
  );
}
