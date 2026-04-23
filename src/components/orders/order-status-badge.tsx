import type { OrderStatus } from "@prisma/client";
import { cn } from "@/lib/utils";
import { orderStatusLabel } from "@/lib/format";

const toneMap: Record<OrderStatus, string> = {
  NEW: "border-sky-200 bg-sky-50/92 text-sky-800",
  IN_WORK: "border-amber-200 bg-amber-50/92 text-amber-800",
  APPROVED: "border-cyan-200 bg-cyan-50/92 text-cyan-800",
  IN_PRODUCTION: "border-teal-200 bg-teal-50/92 text-teal-800",
  SHIPPED: "border-emerald-200 bg-emerald-50/92 text-emerald-800",
  CANCELLED: "border-rose-200 bg-rose-50/92 text-rose-800"
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold shadow-[0_8px_18px_rgba(20,29,38,0.06)]",
        toneMap[status]
      )}
    >
      <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-current" />
      {orderStatusLabel(status)}
    </span>
  );
}
