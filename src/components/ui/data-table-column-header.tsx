"use client";

import Link from "next/link";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";
import type { SortDirection } from "@/lib/data-table";

type DataTableColumnHeaderProps = {
  title: string;
  sortKey?: string;
  currentSort?: string;
  currentDir?: SortDirection;
  className?: string;
  sortParamKey?: string;
  dirParamKey?: string;
  pageParamKey?: string;
};

export function DataTableColumnHeader({
  title,
  sortKey,
  currentSort,
  currentDir = "asc",
  className,
  sortParamKey = "sort",
  dirParamKey = "dir",
  pageParamKey = "page"
}: DataTableColumnHeaderProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  if (!sortKey) {
    return <div className={cn(className)}>{title}</div>;
  }

  const isActive = currentSort === sortKey;
  const nextDir: SortDirection = isActive && currentDir === "asc" ? "desc" : "asc";
  const params = new URLSearchParams(searchParams?.toString() ?? "");

  params.set(sortParamKey, sortKey);
  params.set(dirParamKey, nextDir);
  params.delete(pageParamKey);

  const href = params.size ? `${pathname}?${params.toString()}` : pathname ?? "";
  const Icon = !isActive ? ArrowUpDown : currentDir === "asc" ? ArrowUp : ArrowDown;

  return (
    <Link
      href={href}
      prefetch={false}
      className={cn(
        "inline-flex items-center gap-2 text-left text-[11px] font-semibold uppercase tracking-[0.16em] text-black/40 transition hover:text-black/72",
        className
      )}
    >
      <span>{title}</span>
      <Icon className="h-4 w-4" />
    </Link>
  );
}
