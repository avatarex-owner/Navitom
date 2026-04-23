"use client";

import type { ColumnDef } from "@tanstack/react-table";
import type { OrderStatus } from "@prisma/client";
import Link from "next/link";
import type { SortDirection } from "@/lib/data-table";
import { OrderStatusBadge } from "@/components/orders/order-status-badge";
import { DataTable } from "@/components/ui/data-table";
import { DataTableColumnHeader } from "@/components/ui/data-table-column-header";

export type DoctorOrderRow = {
  id: string;
  orderNumber: string;
  patientName: string;
  orderType: string;
  status: OrderStatus;
  createdAt: string;
  createdAtLabel: string;
};

function getColumns(currentSort?: string, currentDir?: SortDirection): ColumnDef<DoctorOrderRow>[] {
  return [
    {
      accessorKey: "orderNumber",
      header: () => (
        <DataTableColumnHeader title="Номер" sortKey="orderNumber" currentSort={currentSort} currentDir={currentDir} />
      ),
      cell: ({ row }) => (
        <Link href={`/orders/${row.original.id}`} className="block font-medium hover:text-rust">
          {row.original.orderNumber}
        </Link>
      )
    },
    {
      accessorKey: "patientName",
      header: () => (
        <DataTableColumnHeader title="Пациент" sortKey="patientName" currentSort={currentSort} currentDir={currentDir} />
      ),
      cell: ({ row }) => (
        <Link href={`/orders/${row.original.id}`} className="block">
          {row.original.patientName}
        </Link>
      )
    },
    {
      accessorKey: "orderType",
      header: () => (
        <DataTableColumnHeader title="Тип заказа" sortKey="orderType" currentSort={currentSort} currentDir={currentDir} />
      ),
      cell: ({ row }) => (
        <Link href={`/orders/${row.original.id}`} className="block">
          {row.original.orderType}
        </Link>
      )
    },
    {
      accessorKey: "status",
      header: () => (
        <DataTableColumnHeader title="Статус" sortKey="status" currentSort={currentSort} currentDir={currentDir} />
      ),
      cell: ({ row }) => (
        <Link href={`/orders/${row.original.id}`} className="block">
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
        <Link href={`/orders/${row.original.id}`} className="block text-black/55">
          {row.original.createdAtLabel}
        </Link>
      )
    }
  ];
}

export function OrdersDataTable({
  rows,
  currentSort,
  currentDir,
  page,
  pageSize,
  totalCount
}: {
  rows: DoctorOrderRow[];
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
      emptyMessage="Заказов пока нет."
      page={page}
      pageSize={pageSize}
      totalCount={totalCount}
    />
  );
}
