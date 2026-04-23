"use client";

import * as React from "react";
import type { OrderStatus } from "@prisma/client";
import { MoreHorizontal, Workflow } from "lucide-react";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { changeOrderStatusAction } from "@/actions/orders";
import { Button, buttonVariants } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type StatusOption = {
  value: OrderStatus;
  label: string;
};

export function OrderStatusMenu({
  orderId,
  options
}: {
  orderId: string;
  options: StatusOption[];
}) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [selected, setSelected] = React.useState<StatusOption | null>(null);
  const [comment, setComment] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [mounted, setMounted] = React.useState(false);
  const [isPending, startTransition] = React.useTransition();
  const menuRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  React.useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setSelected(null);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  React.useEffect(() => {
    if (!selected) {
      return;
    }

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [selected]);

  if (!options.length) {
    return null;
  }

  const modal = selected && mounted
    ? createPortal(
        <div className="fixed inset-0 z-[160] flex items-center justify-center bg-[rgba(244,248,246,0.82)] p-4 backdrop-blur-[6px]">
          <div className="w-full max-w-[560px] rounded-[32px] border border-foreground/8 bg-white p-6 shadow-[0_32px_80px_rgba(15,56,53,0.18)] sm:p-7">
            <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-primary/72">
              Смена статуса
            </p>
            <h3 className="mt-3 text-2xl font-semibold text-ink">{selected.label}</h3>
            <p className="mt-3 text-sm leading-6 text-foreground/58">
              Укажите комментарий для истории статусов.
            </p>

            <form
              action={(formData) => {
                startTransition(async () => {
                  try {
                    setError(null);
                    await changeOrderStatusAction(formData);
                    setSelected(null);
                    setComment("");
                    router.refresh();
                  } catch (submissionError) {
                    setError(
                      submissionError instanceof Error
                        ? submissionError.message
                        : "Не удалось сменить статус"
                    );
                  }
                });
              }}
              className="mt-5 space-y-4"
            >
              <input type="hidden" name="orderId" value={orderId} />
              <input type="hidden" name="nextStatus" value={selected.value} />
              <Textarea
                name="comment"
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                placeholder={`Комментарий для "${selected.label}"`}
                className="min-h-[144px] rounded-[24px] border-foreground/8 bg-white text-base shadow-[0_8px_20px_rgba(15,56,53,0.04)]"
                required
              />

              {error ? <p className="text-sm text-red-600">{error}</p> : null}

              <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setSelected(null);
                    setComment("");
                    setError(null);
                  }}
                  className={cn(
                    buttonVariants({ variant: "outline" }),
                    "h-12 rounded-[20px] border-foreground/8 bg-white px-5"
                  )}
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={isPending || comment.trim().length < 3}
                  className="btn-primary h-12 rounded-[20px] px-5 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isPending ? "Сохраняем..." : "Подтвердить"}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )
    : null;

  return (
    <>
      <div ref={menuRef} className="relative">
        <Button
          variant="outline"
          size="icon"
          onClick={() => setMenuOpen((current) => !current)}
          className="h-12 w-12 rounded-full border-foreground/8 bg-white text-foreground/62 shadow-[0_8px_20px_rgba(15,56,53,0.04)] hover:border-primary/12 hover:bg-primary/6 hover:text-primary"
          aria-label="Смена статуса"
        >
          <MoreHorizontal className="h-5 w-5" />
        </Button>

        {menuOpen ? (
          <div className="absolute right-0 top-[calc(100%+10px)] z-[70] min-w-[240px] overflow-hidden rounded-[24px] border border-foreground/8 bg-white p-2 shadow-[0_24px_64px_rgba(15,56,53,0.14)]">
            <div className="space-y-1">
              {options.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    setSelected(option);
                    setComment("");
                    setError(null);
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-[16px] px-3.5 py-3 text-left text-sm font-medium text-foreground transition hover:bg-primary/6 hover:text-primary"
                >
                  <span>{option.label}</span>
                  <Workflow className="h-4 w-4 text-foreground/38" />
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {modal}
    </>
  );
}
