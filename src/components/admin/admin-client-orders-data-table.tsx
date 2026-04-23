"use client";

import type { ColumnDef } from "@tanstack/react-table";
import type { OrderStatus } from "@prisma/client";
import Link from "next/link";
import { OrderStatusBadge } from "@/components/orders/order-status-badge";
import { DataTable } from "@/components/ui/data-table";
import { DataTableColumnHeader } from "@/components/ui/data-table-column-header";
import type { SortDirection } from "@/lib/data-table";

export type AdminClientOrderRow = {
  id: string;
  orderNumber: string;
  patientName: string;
  clinicName: string;
  orderType: string;
  status: OrderStatus;
  createdAtLabel: string;
};

function getColumns(
  currentSort?: string,
  currentDir?: SortDirection
): ColumnDef<AdminClientOrderRow>[] {
  return [
    {
      accessorKey: "orderNumber",
      header: () => (
        <DataTableColumnHeader
          title="Номер"
          sortKey="orderNumber"
          currentSort={currentSort}
          currentDir={currentDir}
          sortParamKey="ordersSort"
          dirParamKey="ordersDir"
          pageParamKey="ordersPage"
        />
      ),
      cell: ({ row }) => (
        <Link href={`/admin/orders/${row.original.id}`} className="block font-semibold text-black transition hover:text-rust">
          {row.original.orderNumber}
        </Link>
      )
    },
    {
      accessorKey: "patientName",
      header: () => (
        <DataTableColumnHeader
          title="Пациент"
          sortKey="patientName"
          currentSort={currentSort}
          currentDir={currentDir}
          sortParamKey="ordersSort"
          dirParamKey="ordersDir"
          pageParamKey="ordersPage"
        />
      ),
      cell: ({ row }) => (
        <Link href={`/admin/orders/${row.original.id}`} className="block text-black/82">
          {row.original.patientName}
        </Link>
      )
    },
    {
      accessorKey: "clinicName",
      header: () => (
        <DataTableColumnHeader
          title="Клиника"
          sortKey="clinicName"
          currentSort={currentSort}
          currentDir={currentDir}
          sortParamKey="ordersSort"
          dirParamKey="ordersDir"
          pageParamKey="ordersPage"
        />
      ),
      cell: ({ row }) => (
        <Link href={`/admin/orders/${row.original.id}`} className="block text-black/64">
          {row.original.clinicName}
        </Link>
      )
    },
    {
      accessorKey: "orderType",
      header: () => (
        <DataTableColumnHeader
          title="Тип"
          sortKey="orderType"
          currentSort={currentSort}
          currentDir={currentDir}
          sortParamKey="ordersSort"
          dirParamKey="ordersDir"
          pageParamKey="ordersPage"
        />
      ),
      cell: ({ row }) => (
        <Link href={`/admin/orders/${row.original.id}`} className="block text-black/64">
          {row.original.orderType}
        </Link>
      )
    },
    {
      accessorKey: "status",
      header: () => (
        <DataTableColumnHeader
          title="Статус"
          sortKey="status"
          currentSort={currentSort}
          currentDir={currentDir}
          sortParamKey="ordersSort"
          dirParamKey="ordersDir"
          pageParamKey="ordersPage"
        />
      ),
      cell: ({ row }) => (
        <Link href={`/admin/orders/${row.original.id}`} className="block">
          <OrderStatusBadge status={row.original.status} />
        </Link>
      )
    },
    {
      accessorKey: "createdAtLabel",
      header: () => (
        <DataTableColumnHeader
          title="Дата"
          sortKey="createdAt"
          currentSort={currentSort}
          currentDir={currentDir}
          sortParamKey="ordersSort"
          dirParamKey="ordersDir"
          pageParamKey="ordersPage"
        />
      ),
      cell: ({ row }) => (
        <Link href={`/admin/orders/${row.original.id}`} className="block text-black/58">
          {row.original.createdAtLabel}
        </Link>
      )
    }
  ];
}

export function AdminClientOrdersDataTable({
  rows,
  currentSort,
  currentDir,
  page,
  pageSize,
  totalCount
}: {
  rows: AdminClientOrderRow[];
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
      emptyMessage="У врача пока нет заказов."
      page={page}
      pageSize={pageSize}
      totalCount={totalCount}
      pageParamKey="ordersPage"
    />
  );
}
