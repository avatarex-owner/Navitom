"use client";

import * as React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import { PencilLine, Trash2 } from "lucide-react";
import { deletePatientAction } from "@/actions/patients";
import { ConfirmSubmitButton } from "@/components/forms/confirm-submit-button";
import type { SortDirection } from "@/lib/data-table";
import { DataTable } from "@/components/ui/data-table";
import { DataTableColumnHeader } from "@/components/ui/data-table-column-header";

export type PatientRow = {
  id: string;
  fullName: string;
  clientName?: string;
  birthDate: string;
  gender: string;
  createdAt: string;
  note?: string | null;
  detailsHref: string;
  editHref: string;
  deleteReturnPath: string;
};

function TruncatedNote({ text }: { text: string }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [isTruncated, setIsTruncated] = React.useState(false);

  React.useEffect(() => {
    function updateTruncation() {
      if (!ref.current) {
        return;
      }

      setIsTruncated(ref.current.scrollWidth > ref.current.clientWidth);
    }

    updateTruncation();

    window.addEventListener("resize", updateTruncation);

    return () => {
      window.removeEventListener("resize", updateTruncation);
    };
  }, [text]);

  return (
    <div
      ref={ref}
      className="mt-1 truncate text-sm text-foreground/56"
      title={isTruncated ? text : undefined}
    >
      {text}
    </div>
  );
}

function getColumns(showClient: boolean, currentSort?: string, currentDir?: SortDirection): ColumnDef<PatientRow>[] {
  const columns: ColumnDef<PatientRow>[] = [
    {
      accessorKey: "fullName",
      header: () => (
        <DataTableColumnHeader title="ФИО пациента" sortKey="fullName" currentSort={currentSort} currentDir={currentDir} />
      ),
      cell: ({ row }) => (
        <div className="min-w-[240px] max-w-[420px]">
          <Link href={row.original.detailsHref} className="font-medium text-black/88 transition hover:text-rust">
            {row.original.fullName}
          </Link>
          {row.original.note ? <TruncatedNote text={row.original.note} /> : null}
        </div>
      )
    }
  ];

  if (showClient) {
    columns.push({
      accessorKey: "clientName",
      header: () => (
        <DataTableColumnHeader title="Врач" sortKey="clientName" currentSort={currentSort} currentDir={currentDir} />
      ),
      cell: ({ row }) => <span className="block text-black/72">{row.original.clientName}</span>
    });
  }

  columns.push(
    {
      accessorKey: "birthDate",
      header: () => (
        <DataTableColumnHeader title="Дата рождения" sortKey="birthDate" currentSort={currentSort} currentDir={currentDir} />
      ),
      cell: ({ row }) => <span className="block text-black/64">{row.original.birthDate}</span>
    },
    {
      accessorKey: "gender",
      header: () => (
        <DataTableColumnHeader title="Пол" sortKey="gender" currentSort={currentSort} currentDir={currentDir} />
      ),
      cell: ({ row }) => <span className="block text-black/64">{row.original.gender}</span>
    },
    {
      accessorKey: "createdAt",
      header: () => (
        <DataTableColumnHeader title="Создан" sortKey="createdAt" currentSort={currentSort} currentDir={currentDir} />
      ),
      cell: ({ row }) => <span className="block text-black/64">{row.original.createdAt}</span>
    },
    {
      id: "actions",
      header: () => <DataTableColumnHeader title="Действия" />,
      cell: ({ row }) => (
        <div className="flex flex-wrap gap-2">
          <Link
            href={row.original.editHref}
            className="btn-secondary h-10 w-10 rounded-full px-0 py-0"
            aria-label={`Редактировать пациента ${row.original.fullName}`}
          >
            <PencilLine className="h-4 w-4" />
          </Link>
          <form action={deletePatientAction}>
            <input type="hidden" name="patientId" value={row.original.id} />
            <input type="hidden" name="returnPath" value={row.original.deleteReturnPath} />
            <ConfirmSubmitButton
              type="submit"
              confirmMessage="Удалить пациента?"
              className="btn-danger h-10 w-10 rounded-full px-0 py-0"
              aria-label={`Удалить пациента ${row.original.fullName}`}
            >
              <Trash2 className="h-4 w-4" />
            </ConfirmSubmitButton>
          </form>
        </div>
      )
    }
  );

  return columns;
}

export function PatientsDataTable({
  rows,
  showClient,
  currentSort,
  currentDir,
  page,
  pageSize,
  totalCount
}: {
  rows: PatientRow[];
  showClient: boolean;
  currentSort?: string;
  currentDir?: SortDirection;
  page: number;
  pageSize: number;
  totalCount: number;
}) {
  return (
    <DataTable
      columns={getColumns(showClient, currentSort, currentDir)}
      data={rows}
      emptyMessage="Пациенты не найдены."
      page={page}
      pageSize={pageSize}
      totalCount={totalCount}
    />
  );
}
