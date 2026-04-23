import Link from "next/link";
import { OrderStatus } from "@prisma/client";
import { FileText } from "lucide-react";
import { HeaderConfigBridge } from "@/components/layout/header-state";
import { ToothMap } from "@/components/orders/tooth-map";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { orderStatuses } from "@/lib/constants";
import {
  formatDate,
  formatDateTime,
  genderLabel,
  orderStatusLabel
} from "@/lib/format";

export default async function AdminOrderDetailPage({
  params
}: {
  params: { id: string };
}) {
  const admin = await requireUser("ADMIN");
  const order = await prisma.order.findFirst({
    where: { id: params.id, tenantId: admin.tenantId },
    include: {
      patient: true,
      clinic: true,
      client: true,
      files: true,
      statusHistory: {
        include: {
          changedBy: true
        },
        orderBy: { createdAt: "desc" }
      }
    }
  });

  if (!order) {
    throw new Error("Заказ не найден");
  }

  const wizardData = order.wizardData as {
    selectedTeeth?: Array<{ toothId: number; templateType?: string | null }>;
    implantSystem?: string;
    implantSku?: string;
    surgeryDate?: string;
    notes?: string;
  };

  const selectedTeeth = wizardData.selectedTeeth ?? [];
  const editHref = order.status === "NEW" ? `/admin/orders/${order.id}/edit` : undefined;
  const statusOptions = orderStatuses
    .filter((status) => status.value !== order.status)
    .map((status) => ({
      value: status.value as OrderStatus,
      label: status.label
    }));

  return (
    <div className="page-stack">
      <HeaderConfigBridge
        title={order.orderNumber}
        subtitle={`${formatDateTime(order.createdAt)} • ${orderStatusLabel(order.status)}`}
        backHref="/admin/orders"
        actionHref={editHref}
        actionLabel={editHref ? "Редактировать заказ" : undefined}
        orderId={order.id}
        statusOptions={statusOptions}
      />

      <section className="grid gap-6 xl:grid-cols-2">
        <article className="surface-card">
          <h3 className="section-heading font-kharkiv">Пациент</h3>
          <div className="mt-5 grid gap-3">
            <div className="detail-item">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-black/36">ФИО</p>
              <p className="mt-2 text-base font-semibold text-ink">{order.patient.fullName}</p>
            </div>
            <div className="detail-item">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-black/36">Дата рождения</p>
              <p className="mt-2 text-sm text-black/68">{formatDate(order.patient.birthDate)}</p>
            </div>
            <div className="detail-item">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-black/36">Пол</p>
              <p className="mt-2 text-sm text-black/68">{genderLabel(order.patient.gender)}</p>
            </div>
            <div className="detail-item">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-black/36">Примечания</p>
              <p className="mt-2 text-sm leading-6 text-black/68">
                {order.patient.notes || "Без примечаний"}
              </p>
            </div>
          </div>
        </article>

        <article className="surface-card">
          <h3 className="section-heading font-kharkiv">Клиника доставки</h3>
          <div className="mt-5 grid gap-3">
            <div className="detail-item">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-black/36">Название</p>
              <p className="mt-2 text-base font-semibold text-ink">{order.clinic.name}</p>
            </div>
            <div className="detail-item">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-black/36">Адрес</p>
              <p className="mt-2 text-sm leading-6 text-black/68">{order.clinic.address}</p>
            </div>
            <div className="detail-item">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-black/36">Телефон</p>
              <p className="mt-2 text-sm text-black/68">{order.clinic.phone || "Телефон не указан"}</p>
            </div>
            <div className="detail-item">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-black/36">Врач</p>
              <Link
                href={`/admin/clients/${order.client.id}`}
                className="mt-2 inline-flex text-sm text-black/68 transition hover:text-rust"
              >
                {order.client.fullName}
              </Link>
            </div>
          </div>
        </article>
      </section>

      <section>
        <article className="surface-card">
          <h3 className="section-heading font-kharkiv">Позиции по зубам</h3>
          <div className="mt-5 space-y-5">
            <div className="rounded-[30px] border border-white/60 bg-[rgba(250,247,243,0.9)] p-5">
              <ToothMap
                selections={selectedTeeth}
                density="compact"
                className="bg-transparent p-0"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {selectedTeeth.map((item) => (
                <div key={item.toothId} className="detail-item">
                  <p className="text-sm font-semibold text-ink">Зуб {item.toothId}</p>
                  <p className="mt-1 text-sm text-black/56">{item.templateType || "Тип не указан"}</p>
                </div>
              ))}

              {selectedTeeth.length === 0 ? (
                <div className="detail-item text-sm text-black/56">Позиции по зубам не указаны.</div>
              ) : null}
            </div>
          </div>
        </article>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <article className="surface-card">
          <h3 className="section-heading font-kharkiv">Параметры заказа</h3>
          <div className="mt-5 grid gap-3">
            <div className="detail-item">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-black/36">Тип заказа</p>
              <p className="mt-2 text-sm text-black/68">{order.orderType}</p>
            </div>
            <div className="detail-item">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-black/36">Имплантационная система</p>
              <p className="mt-2 text-sm text-black/68">{wizardData.implantSystem || "—"}</p>
            </div>
            <div className="detail-item">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-black/36">Артикул</p>
              <p className="mt-2 text-sm text-black/68">{wizardData.implantSku || "—"}</p>
            </div>
            <div className="detail-item">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-black/36">Дата операции</p>
              <p className="mt-2 text-sm text-black/68">{formatDate(wizardData.surgeryDate)}</p>
            </div>
            <div className="detail-item">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-black/36">Примечания</p>
              <p className="mt-2 text-sm leading-6 text-black/68">{wizardData.notes || "—"}</p>
            </div>
          </div>
        </article>

        <article className="surface-card">
          <h3 className="section-heading font-kharkiv">Приложенные файлы</h3>
          <div className="mt-5 space-y-3">
            {order.files.length === 0 ? (
              <div className="detail-item text-sm text-black/56">Файлы не приложены.</div>
            ) : (
              order.files.map((file) => (
                <a
                  key={file.id}
                  href={`/api/files/${file.id}`}
                  className="detail-item flex items-center gap-3 transition hover:translate-y-[-1px]"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[rgba(124,183,189,0.14)] text-black/72">
                    <FileText className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-ink">{file.originalName}</p>
                    <p className="mt-1 text-xs uppercase tracking-[0.2em] text-black/36">
                      Скачать файл
                    </p>
                  </div>
                </a>
              ))
            )}
          </div>
        </article>
      </section>

      <section>
        <article className="surface-card">
          <h3 className="section-heading font-kharkiv">История смены статусов</h3>
          <div className="mt-5 space-y-3">
            {order.statusHistory.map((entry) => (
              <div key={entry.id} className="detail-item">
                <p className="text-sm font-semibold text-ink">
                  {entry.fromStatus ? `${orderStatusLabel(entry.fromStatus)} → ` : ""}
                  {orderStatusLabel(entry.toStatus)}
                </p>
                <p className="mt-2 text-sm leading-6 text-black/60">{entry.comment}</p>
                <p className="mt-3 text-xs uppercase text-black/36">
                  {entry.changedBy.fullName} • {formatDateTime(entry.createdAt)}
                </p>
              </div>
            ))}
          </div>
        </article>
      </section>
    </div>
  );
}
