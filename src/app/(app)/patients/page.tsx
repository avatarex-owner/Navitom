import { Prisma } from "@prisma/client";
import { CreatePatientModal } from "@/components/patients/create-patient-modal";
import { EditPatientModal } from "@/components/patients/edit-patient-modal";
import { PatientsDataTable } from "@/components/patients/patients-data-table";
import { FlashNotice } from "@/components/ui/flash-notice";
import { InfoModal } from "@/components/ui/info-modal";
import { requireUser } from "@/lib/auth";
import { buildPageCount, parsePageParam, parseSortDirection } from "@/lib/data-table";
import { prisma } from "@/lib/db";
import { formatDate, genderLabel } from "@/lib/format";

export default async function PatientsPage({
  searchParams
}: {
  searchParams: {
    notice?: string;
    error?: string;
    q?: string;
    create?: string;
    edit?: string;
    sort?: string;
    dir?: string;
    page?: string;
  };
}) {
  const user = await requireUser();
  const pageSize = 12;
  const q = searchParams.q?.trim();
  const createModalOpen = searchParams.create === "1";
  const editPatientId = searchParams.edit?.trim();
  const currentSort = searchParams.sort?.trim() || "createdAt";
  const currentDir = parseSortDirection(searchParams.dir, "desc");
  const page = parsePageParam(searchParams.page);
  const closeParams = new URLSearchParams();

  if (q) {
    closeParams.set("q", q);
  }
  if (currentSort) {
    closeParams.set("sort", currentSort);
  }
  if (currentDir) {
    closeParams.set("dir", currentDir);
  }
  if (page > 1) {
    closeParams.set("page", String(page));
  }

  const closeHref = closeParams.size ? `/patients?${closeParams.toString()}` : "/patients";
  const where: Prisma.PatientWhereInput =
    user.role === "ADMIN"
      ? {
          tenantId: user.tenantId,
          ...(q
            ? {
                OR: [
                  { fullName: { contains: q, mode: "insensitive" } },
                  { notes: { contains: q, mode: "insensitive" } },
                  { client: { is: { fullName: { contains: q, mode: "insensitive" } } } }
                ]
              }
            : {})
        }
      : {
          clientId: user.id,
          ...(q
            ? {
                OR: [
                  { fullName: { contains: q, mode: "insensitive" } },
                  { notes: { contains: q, mode: "insensitive" } }
                ]
              }
            : {})
        };
  const orderBy: Prisma.PatientOrderByWithRelationInput =
    currentSort === "fullName"
      ? { fullName: currentDir }
      : currentSort === "clientName"
        ? { client: { fullName: currentDir } }
        : currentSort === "birthDate"
          ? { birthDate: currentDir }
          : currentSort === "gender"
            ? { gender: currentDir }
            : { createdAt: currentDir };

  const [clients, totalCount] = await Promise.all([
    user.role === "ADMIN"
      ? prisma.user.findMany({
          where: { tenantId: user.tenantId, role: "CLIENT" },
          orderBy: { fullName: "asc" }
        })
      : Promise.resolve([]),
    prisma.patient.count({ where })
  ]);
  const currentPage = Math.min(page, buildPageCount(totalCount, pageSize));
  const patients = await prisma.patient.findMany({
    where,
    include: {
      client: {
        select: {
          id: true,
          fullName: true
        }
      }
    },
    orderBy,
    skip: (currentPage - 1) * pageSize,
    take: pageSize
  });
  const editPatient = editPatientId
    ? patients.find((patient) => patient.id === editPatientId)
    : null;
  const rows = patients.map((patient) => {
    const editParams = new URLSearchParams(closeParams.toString());

    editParams.set("edit", patient.id);

    return {
      id: patient.id,
      fullName: patient.fullName,
      clientName: patient.client.fullName,
      birthDate: formatDate(patient.birthDate),
      gender: genderLabel(patient.gender),
      createdAt: formatDate(patient.createdAt),
      note: patient.notes,
      detailsHref: `/patients/${patient.id}`,
      editHref: `/patients?${editParams.toString()}`,
      deleteReturnPath: closeHref
    };
  });

  return (
    <div className="page-stack">
      {searchParams.notice ? (
        <FlashNotice className="rounded-[24px] border border-pine/20 bg-pine/10 px-4 py-4 text-sm text-pine">
          {searchParams.notice === "patient-created"
            ? "Пациент добавлен."
            : searchParams.notice === "patient-updated"
              ? "Пациент обновлён."
              : searchParams.notice === "patient-deleted"
                ? "Пациент удалён."
                : "Изменения сохранены."}
        </FlashNotice>
      ) : null}

      {searchParams.error === "patient-in-use" ? (
        <InfoModal
          title="Удаление недоступно"
          description="Пациента нельзя удалить, потому что у него есть связанные заказы."
          closeHref={closeHref}
        />
      ) : null}

      <section className="flex flex-wrap gap-2.5">
        <span className="info-pill">Пациенты: {totalCount}</span>
        {q ? <span className="info-pill">Поиск: {q}</span> : null}
      </section>

      <PatientsDataTable
        rows={rows}
        showClient={user.role === "ADMIN"}
        currentSort={currentSort}
        currentDir={currentDir}
        page={currentPage}
        pageSize={pageSize}
        totalCount={totalCount}
      />

      {createModalOpen ? (
        <CreatePatientModal
          closeHref={closeHref}
          clients={
            user.role === "ADMIN"
              ? clients.map((client) => ({ id: client.id, fullName: client.fullName }))
              : []
          }
        />
      ) : null}

      {editPatient ? (
        <EditPatientModal
          closeHref={closeHref}
          patient={{
            id: editPatient.id,
            clientId: editPatient.clientId,
            fullName: editPatient.fullName,
            birthDate: editPatient.birthDate.toISOString().slice(0, 10),
            gender: editPatient.gender,
            notes: editPatient.notes ?? ""
          }}
          returnPath={closeHref}
          clients={
            user.role === "ADMIN"
              ? clients.map((client) => ({ id: client.id, fullName: client.fullName }))
              : []
          }
        />
      ) : null}
    </div>
  );
}
