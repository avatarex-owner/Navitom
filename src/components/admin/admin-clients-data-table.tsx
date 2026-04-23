"use client";

import * as React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import type { SortDirection } from "@/lib/data-table";
import { DataTable } from "@/components/ui/data-table";
import { DataTableColumnHeader } from "@/components/ui/data-table-column-header";

export type AdminClientRow = {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  ordersCount: number;
  isActive: boolean;
  inviteToken: string | null;
};

function CopyInviteBadge({ token }: { token: string }) {
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    if (!copied) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setCopied(false);
    }, 2000);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [copied]);

  async function handleCopy() {
    const inviteUrl = `${window.location.origin}/invite/${token}`;

    await navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex rounded-full bg-primary/8 px-3 py-1 text-xs font-medium text-primary transition hover:bg-primary/12"
    >
      {copied ? "Скопировано" : "Скопировать"}
    </button>
  );
}

function getColumns(currentSort?: string, currentDir?: SortDirection): ColumnDef<AdminClientRow>[] {
  return [
    {
      accessorKey: "fullName",
      header: () => (
        <DataTableColumnHeader title="ФИО" sortKey="fullName" currentSort={currentSort} currentDir={currentDir} />
      ),
      cell: ({ row }) => (
        <Link href={`/admin/clients/${row.original.id}`} className="block font-medium hover:text-rust">
          {row.original.fullName}
        </Link>
      )
    },
    {
      accessorKey: "email",
      header: () => (
        <DataTableColumnHeader title="Email" sortKey="email" currentSort={currentSort} currentDir={currentDir} />
      ),
      cell: ({ row }) => (
        <Link href={`/admin/clients/${row.original.id}`} className="block">
          {row.original.email}
        </Link>
      )
    },
    {
      accessorKey: "phone",
      header: () => (
        <DataTableColumnHeader title="Телефон" sortKey="phone" currentSort={currentSort} currentDir={currentDir} />
      ),
      cell: ({ row }) => (
        <Link href={`/admin/clients/${row.original.id}`} className="block">
          {row.original.phone || "—"}
        </Link>
      )
    },
    {
      accessorKey: "ordersCount",
      header: () => (
        <DataTableColumnHeader title="Заказы" sortKey="ordersCount" currentSort={currentSort} currentDir={currentDir} />
      ),
      cell: ({ row }) => (
        <Link href={`/admin/clients/${row.original.id}`} className="block">
          {row.original.ordersCount}
        </Link>
      )
    },
    {
      accessorKey: "isActive",
      header: () => (
        <DataTableColumnHeader title="Статус" sortKey="isActive" currentSort={currentSort} currentDir={currentDir} />
      ),
      cell: ({ row }) => (
        <Link href={`/admin/clients/${row.original.id}`} className="block">
          {row.original.isActive ? (
            <span className="inline-flex rounded-full bg-pine/15 px-3 py-1 text-xs font-medium text-pine">
              Активен
            </span>
          ) : (
            <span className="inline-flex rounded-full bg-rust/15 px-3 py-1 text-xs font-medium text-rust">
              Заблокирован
            </span>
          )}
        </Link>
      )
    },
    {
      accessorKey: "inviteToken",
      header: () => (
        <DataTableColumnHeader title="Приглашение" sortKey="inviteToken" currentSort={currentSort} currentDir={currentDir} />
      ),
      cell: ({ row }) =>
        row.original.inviteToken ? (
          <CopyInviteBadge token={row.original.inviteToken} />
        ) : (
          <span className="inline-flex rounded-full bg-foreground/8 px-3 py-1 text-xs font-medium text-foreground/58">
            Принято
          </span>
        )
    }
  ];
}

export function AdminClientsDataTable({
  rows,
  currentSort,
  currentDir,
  page,
  pageSize,
  totalCount
}: {
  rows: AdminClientRow[];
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
      emptyMessage="Врачи не найдены."
      page={page}
      pageSize={pageSize}
      totalCount={totalCount}
    />
  );
}
