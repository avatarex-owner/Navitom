"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { flexRender, getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { cn } from "@/lib/utils";
import { buildPageCount } from "@/lib/data-table";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/ui/table";

type DataTableProps<TData, TValue> = {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  emptyMessage: string;
  page: number;
  pageSize: number;
  totalCount: number;
  className?: string;
  pageParamKey?: string;
};

export function DataTable<TData, TValue>({
  columns,
  data,
  emptyMessage,
  page,
  pageSize,
  totalCount,
  className,
  pageParamKey = "page"
}: DataTableProps<TData, TValue>) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel()
  });
  const pageCount = buildPageCount(totalCount, pageSize);
  const canPreviousPage = page > 1;
  const canNextPage = page < pageCount;

  function buildPageHref(nextPage: number) {
    const params = new URLSearchParams(searchParams?.toString() ?? "");

    if (nextPage <= 1) {
      params.delete(pageParamKey);
    } else {
      params.set(pageParamKey, String(nextPage));
    }

    return params.size ? `${pathname}?${params.toString()}` : pathname ?? "";
  }

  return (
    <div
      className={cn(
        "overflow-hidden rounded-[32px] border border-foreground/6 bg-[rgba(255,255,255,0.9)] backdrop-blur-xl shadow-[0_24px_64px_rgba(15,56,53,0.08)]",
        className
      )}
    >
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id} className="hover:bg-transparent">
              {headerGroup.headers.map((header) => (
                <TableHead key={header.id}>
                  {header.isPlaceholder
                    ? null
                    : flexRender(header.column.columnDef.header, header.getContext())}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.length ? (
            table.getRowModel().rows.map((row) => (
              <TableRow key={row.id} data-state={row.getIsSelected() && "selected"}>
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={columns.length} className="h-24 text-center text-black/55">
                {emptyMessage}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      <div className="flex flex-col gap-3 border-t border-foreground/6 bg-[rgba(242,252,250,0.8)] px-6 py-4 text-sm text-foreground/56 sm:flex-row sm:items-center sm:justify-between">
        <div>
          Показано {data.length} из {totalCount}
        </div>
        <div className="flex items-center gap-2">
          <span>
            Страница {page} из {pageCount}
          </span>
          <Link
            href={buildPageHref(page - 1)}
            prefetch={false}
            aria-disabled={!canPreviousPage}
            className={cn(
              "rounded-2xl border border-foreground/8 bg-white px-3.5 py-2 font-semibold text-foreground transition hover:border-primary/16 hover:bg-primary/5",
              !canPreviousPage && "pointer-events-none opacity-40"
            )}
          >
            Назад
          </Link>
          <Link
            href={buildPageHref(page + 1)}
            prefetch={false}
            aria-disabled={!canNextPage}
            className={cn(
              "rounded-2xl border border-foreground/8 bg-white px-3.5 py-2 font-semibold text-foreground transition hover:border-primary/16 hover:bg-primary/5",
              !canNextPage && "pointer-events-none opacity-40"
            )}
          >
            Далее
          </Link>
        </div>
      </div>
    </div>
  );
}
