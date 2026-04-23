import Link from "next/link";
import { Prisma } from "@prisma/client";
import { deletePatientAction } from "@/actions/patients";
import { ConfirmSubmitButton } from "@/components/forms/confirm-submit-button";
import { HeaderConfigBridge } from "@/components/layout/header-state";
import { EditPatientModal } from "@/components/patients/edit-patient-modal";
import { PatientOrdersDataTable } from "@/components/patients/patient-orders-data-table";
import { FlashNotice } from "@/components/ui/flash-notice";
import { InfoModal } from "@/components/ui/info-modal";
import { requireUser } from "@/lib/auth";
import { buildPageCount, parsePageParam, parseSortDirection } from "@/lib/data-table";
import { prisma } from "@/lib/db";
import { formatDate, genderLabel } from "@/lib/format";

export default async function PatientDetailPage({
  params,
  searchParams
}: {
  params: { id: string };
  searchParams: {
    notice?: string;
    error?: string;
    edit?: string;
    ordersSort?: string;
    ordersDir?: string;
    ordersPage?: string;
  };
}) {
  const user = await requireUser();
  const returnPath = `/patients/${params.id}`;
  const ordersPageSize = 8;
  const ordersCurrentSort = searchParams.ordersSort?.trim() || "createdAt";
  const ordersCurrentDir = parseSortDirection(searchParams.ordersDir, "desc");
  const ordersPage = parsePageParam(searchParams.ordersPage);
  const editModalOpen = searchParams.edit === "1";
  const pageParams = new URLSearchParams();

  if (searchParams.ordersSort?.trim()) {
    pageParams.set("ordersSort", searchParams.ordersSort.trim());
  }
  if (searchParams.ordersDir?.trim()) {
    pageParams.set("ordersDir", searchParams.ordersDir.trim());
  }
  if (searchParams.ordersPage?.trim()) {
    pageParams.set("ordersPage", searchParams.ordersPage.trim());
  }

  const closeHref = pageParams.size ? `${returnPath}?${pageParams.toString()}` : returnPath;
  const editParams = new URLSearchParams(pageParams.toString());
  editParams.set("edit", "1");
  const editHref = `${returnPath}?${editParams.toString()}`;
  const patient = await prisma.patient.findFirst({
    where: {
      id: params.id,
      tenantId: user.tenantId,
      ...(user.role === "ADMIN" ? {} : { clientId: user.id })
    },
    include: {
      client: {
        select: {
          id: true,
          fullName: true
        }
      },
      _count: {
        select: {
          orders: true
        }
      }
    }
  });

  if (!patient) {
    throw new Error("Пациент не найден");
  }

  const ordersWhere: Prisma.OrderWhereInput = {
    tenantId: user.tenantId,
    patientId: patient.id,
    ...(user.role === "ADMIN" ? {} : { clientId: user.id })
  };
  const ordersOrderBy: Prisma.OrderOrderByWithRelationInput =
    ordersCurrentSort === "orderNumber"
      ? { orderNumber: ordersCurrentDir }
      : ordersCurrentSort === "clinicName"
        ? { clinic: { name: ordersCurrentDir } }
        : ordersCurrentSort === "orderType"
          ? { orderType: ordersCurrentDir }
          : ordersCurrentSort === "status"
            ? { status: ordersCurrentDir }
            : { createdAt: ordersCurrentDir };
  const [clients, totalOrders] = await Promise.all([
    user.role === "ADMIN"
      ? prisma.user.findMany({
          where: {
            tenantId: user.tenantId,
            role: "CLIENT"
          },
          orderBy: {
            fullName: "asc"
          }
        })
      : Promise.resolve([]),
    prisma.order.count({ where: ordersWhere })
  ]);
  const currentOrdersPage = Math.min(ordersPage, buildPageCount(totalOrders, ordersPageSize));
  const orders = await prisma.order.findMany({
    where: ordersWhere,
    include: {
      clinic: {
        select: {
          name: true
        }
      }
    },
    orderBy: ordersOrderBy,
    skip: (currentOrdersPage - 1) * ordersPageSize,
    take: ordersPageSize
  });
  const orderRows = orders.map((order) => ({
    id: order.id,
    orderNumber: order.orderNumber,
    clinicName: order.clinic.name,
    orderType: order.orderType,
    status: order.status,
    createdAtLabel: formatDate(order.createdAt)
  }));

  return (
    <div className="page-stack">
      <HeaderConfigBridge
        title={patient.fullName}
        backHref="/patients"
        actionHref={editHref}
        actionLabel="Редактировать"
      />

      {searchParams.notice ? (
        <FlashNotice className="rounded-[24px] border border-pine/20 bg-pine/10 px-4 py-4 text-sm text-pine">
          {searchParams.notice === "patient-updated"
            ? "Данные пациента обновлены."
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

      <section className="surface-card">
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="detail-item">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-black/36">ФИО</p>
              <p className="mt-2 text-base font-semibold text-ink">{patient.fullName}</p>
            </div>

            <div className="detail-item">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-black/36">Дата рождения</p>
              <p className="mt-2 text-sm text-black/68">{formatDate(patient.birthDate)}</p>
            </div>

            <div className="detail-item">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-black/36">Пол</p>
              <p className="mt-2 text-sm text-black/68">{genderLabel(patient.gender)}</p>
            </div>

            {user.role === "ADMIN" ? (
              <div className="detail-item">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-black/36">Врач</p>
                <p className="mt-2 text-sm text-black/68">
                  <Link href={`/admin/clients/${patient.client.id}`} className="transition hover:text-rust">
                    {patient.client.fullName}
                  </Link>
                </p>
              </div>
            ) : null}

            <div className="detail-item sm:col-span-2">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-black/36">Примечания</p>
              <p className="mt-2 text-sm leading-6 text-black/68">{patient.notes || "Без примечаний"}</p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="surface-card-muted !p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-foreground/42">
                Заказы
              </p>
              <p className="mt-2 text-sm text-foreground/68">{patient._count.orders}</p>
            </div>

            <div className="surface-card-muted !p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-foreground/42">
                Создан
              </p>
              <p className="mt-2 text-sm text-foreground/68">{formatDate(patient.createdAt)}</p>
            </div>

            <form action={deletePatientAction}>
              <input type="hidden" name="patientId" value={patient.id} />
              <input type="hidden" name="returnPath" value={closeHref} />
              <ConfirmSubmitButton
                type="submit"
                confirmMessage="Удалить пациента?"
                className="btn-danger h-12 w-full px-5"
              >
                Удалить пациента
              </ConfirmSubmitButton>
            </form>
          </div>
        </div>
      </section>

      <section className="surface-card">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h3 className="section-heading font-kharkiv">Заказы</h3>
            <p className="section-copy">
              Все заказы, связанные с этим пациентом.
            </p>
          </div>
          <Link
            href={
              user.role === "ADMIN"
                ? `/admin/orders/new?clientId=${patient.clientId}&patientId=${patient.id}`
                : `/orders/new?patientId=${patient.id}`
            }
            className="btn-primary h-12 px-5"
          >
            Создать заказ
          </Link>
        </div>

        <div className="mt-6">
          <PatientOrdersDataTable
            rows={orderRows}
            detailsBasePath={user.role === "ADMIN" ? "/admin/orders" : "/orders"}
            currentSort={ordersCurrentSort}
            currentDir={ordersCurrentDir}
            page={currentOrdersPage}
            pageSize={ordersPageSize}
            totalCount={totalOrders}
          />
        </div>
      </section>

      {editModalOpen ? (
        <EditPatientModal
          closeHref={closeHref}
          returnPath={closeHref}
          patient={{
            id: patient.id,
            clientId: patient.clientId,
            fullName: patient.fullName,
            birthDate: patient.birthDate.toISOString().slice(0, 10),
            gender: patient.gender,
            notes: patient.notes ?? ""
          }}
          clients={clients.map((client) => ({ id: client.id, fullName: client.fullName }))}
        />
      ) : null}
    </div>
  );
}
