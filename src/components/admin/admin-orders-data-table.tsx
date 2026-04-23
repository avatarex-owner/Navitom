"use client";

import type { ColumnDef } from "@tanstack/react-table";
import type { OrderStatus } from "@prisma/client";
import Link from "next/link";
import type { SortDirection } from "@/lib/data-table";
import { OrderStatusBadge } from "@/components/orders/order-status-badge";
import { DataTable } from "@/components/ui/data-table";
import { DataTableColumnHeader } from "@/components/ui/data-table-column-header";

export type AdminOrderRow = {
  id: string;
  orderNumber: string;
  patientName: string;
  clientName: string;
  orderType: string;
  status: OrderStatus;
  createdAt: string;
  createdAtLabel: string;
};

function getColumns(currentSort?: string, currentDir?: SortDirection): ColumnDef<AdminOrderRow>[] {
  return [
    {
      accessorKey: "orderNumber",
      header: () => (
        <DataTableColumnHeader title="Номер" sortKey="orderNumber" currentSort={currentSort} currentDir={currentDir} />
      ),
      cell: ({ row }) => (
        <Link href={`/admin/orders/${row.original.id}`} className="block">
          <span className="block font-semibold text-black transition hover:text-rust">
            {row.original.orderNumber}
          </span>
        </Link>
      )
    },
    {
      accessorKey: "patientName",
      header: () => (
        <DataTableColumnHeader title="Пациент" sortKey="patientName" currentSort={currentSort} currentDir={currentDir} />
      ),
      cell: ({ row }) => (
        <Link href={`/admin/orders/${row.original.id}`} className="block font-medium text-black/86">
          {row.original.patientName}
        </Link>
      )
    },
    {
      accessorKey: "clientName",
      header: () => (
        <DataTableColumnHeader title="Врач" sortKey="clientName" currentSort={currentSort} currentDir={currentDir} />
      ),
      cell: ({ row }) => (
        <Link href={`/admin/orders/${row.original.id}`} className="block text-black/64">
          {row.original.clientName}
        </Link>
      )
    },
    {
      accessorKey: "orderType",
      header: () => (
        <DataTableColumnHeader title="Тип" sortKey="orderType" currentSort={currentSort} currentDir={currentDir} />
      ),
      cell: ({ row }) => (
        <Link href={`/admin/orders/${row.original.id}`} className="block">
          <span className="inline-flex rounded-full border border-primary/10 bg-primary/5 px-3 py-1.5 text-xs font-semibold text-foreground/68">
            {row.original.orderType}
          </span>
        </Link>
      )
    },
    {
      accessorKey: "status",
      header: () => (
        <DataTableColumnHeader title="Статус" sortKey="status" currentSort={currentSort} currentDir={currentDir} />
      ),
      cell: ({ row }) => (
        <Link href={`/admin/orders/${row.original.id}`} className="block">
          <OrderStatusBadge status={row.original.status} />
        </Link>
      )
    },
    {
      accessorKey: "createdAt",
      header: () => (
        <DataTableColumnHeader title="Дата" sortKey="createdAt" currentSort={currentSort} currentDir={currentDir} />
      ),
      cell: ({ row }) => (
        <Link href={`/admin/orders/${row.original.id}`} className="block text-sm font-medium text-black/55">
          {row.original.createdAtLabel}
        </Link>
      )
    }
  ];
}

export function AdminOrdersDataTable({
  rows,
  currentSort,
  currentDir,
  page,
  pageSize,
  totalCount
}: {
  rows: AdminOrderRow[];
  currentSort?: string;
  currentDir?: SortDirection;
  page: number;
  pageSize: number;
  totalCount: number;
}) {
  return (
    <DataTable
      columns={getColumns(currentSort, currentDir)}
      data={rows}
      emptyMessage="Заказов по текущим фильтрам нет."
      page={page}
      pageSize={pageSize}
      totalCount={totalCount}
    />
  );
}
