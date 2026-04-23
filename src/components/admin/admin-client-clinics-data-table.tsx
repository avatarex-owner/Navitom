"use client";

import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { PencilLine, Trash2 } from "lucide-react";
import { deleteClientClinicAction } from "@/actions/admin";
import { ConfirmSubmitButton } from "@/components/forms/confirm-submit-button";
import { DataTable } from "@/components/ui/data-table";
import { DataTableColumnHeader } from "@/components/ui/data-table-column-header";
import type { SortDirection } from "@/lib/data-table";

export type AdminClientClinicRow = {
  id: string;
  clientId: string;
  returnPath: string;
  name: string;
  address: string;
  phone: string | null;
  isDefault: boolean;
  editHref: string;
};

function getColumns(
  currentSort?: string,
  currentDir?: SortDirection
): ColumnDef<AdminClientClinicRow>[] {
  return [
    {
      accessorKey: "name",
      header: () => (
        <DataTableColumnHeader title="Название" sortKey="name" currentSort={currentSort} currentDir={currentDir} />
      ),
      cell: ({ row }) => <span className="font-medium text-ink">{row.original.name}</span>
    },
    {
      accessorKey: "address",
      header: () => (
        <DataTableColumnHeader title="Адрес" sortKey="address" currentSort={currentSort} currentDir={currentDir} />
      ),
      cell: ({ row }) => <span className="text-foreground/64">{row.original.address}</span>
    },
    {
      accessorKey: "phone",
      header: () => (
        <DataTableColumnHeader title="Телефон" sortKey="phone" currentSort={currentSort} currentDir={currentDir} />
      ),
      cell: ({ row }) => <span>{row.original.phone || "—"}</span>
    },
    {
      accessorKey: "isDefault",
      header: () => (
        <DataTableColumnHeader title="Статус" sortKey="isDefault" currentSort={currentSort} currentDir={currentDir} />
      ),
      cell: ({ row }) =>
        row.original.isDefault ? <span className="info-pill">Основная клиника</span> : <span>—</span>
    },
    {
      id: "actions",
      header: () => <DataTableColumnHeader title="Действия" />,
      cell: ({ row }) => (
        <div className="flex flex-wrap gap-2">
          <Link
            href={row.original.editHref}
            className="btn-secondary h-10 w-10 rounded-full px-0 py-0"
            aria-label={`Редактировать клинику ${row.original.name}`}
          >
            <PencilLine className="h-4 w-4" />
          </Link>

          <form action={deleteClientClinicAction}>
            <input type="hidden" name="clientId" value={row.original.clientId} />
            <input type="hidden" name="clinicId" value={row.original.id} />
            <input type="hidden" name="returnPath" value={row.original.returnPath} />
            <ConfirmSubmitButton
              type="submit"
              confirmMessage="Удалить клинику врача?"
              className="btn-danger h-10 w-10 rounded-full px-0 py-0"
              aria-label={`Удалить клинику ${row.original.name}`}
            >
              <Trash2 className="h-4 w-4" />
            </ConfirmSubmitButton>
          </form>
        </div>
      )
    }
  ];
}

export function AdminClientClinicsDataTable({
  rows,
  currentSort,
  currentDir,
  page,
  pageSize,
  totalCount
}: {
  rows: AdminClientClinicRow[];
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
      emptyMessage="У врача пока нет клиник."
      page={page}
      pageSize={pageSize}
      totalCount={totalCount}
    />
  );
}
