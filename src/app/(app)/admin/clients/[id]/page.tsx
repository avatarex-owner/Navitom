import Link from "next/link";
import { Prisma } from "@prisma/client";
import {
  deleteClientAction,
  toggleClientActiveAction,
  updateClientAction
} from "@/actions/admin";
import { ConfirmSubmitButton } from "@/components/forms/confirm-submit-button";
import { AdminClientClinicsDataTable } from "@/components/admin/admin-client-clinics-data-table";
import { AdminClientOrdersDataTable } from "@/components/admin/admin-client-orders-data-table";
import { CreateClientClinicModal } from "@/components/admin/create-client-clinic-modal";
import { EditClientClinicModal } from "@/components/admin/edit-client-clinic-modal";
import { HeaderConfigBridge } from "@/components/layout/header-state";
import { Input } from "@/components/ui/input";
import { FlashNotice } from "@/components/ui/flash-notice";
import { InfoModal } from "@/components/ui/info-modal";
import { requireUser } from "@/lib/auth";
import { buildPageCount, parsePageParam, parseSortDirection } from "@/lib/data-table";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/format";

const fieldClassName =
  "h-14 rounded-[22px] border-foreground/8 bg-white px-5 text-base shadow-[0_8px_20px_rgba(15,56,53,0.04)] placeholder:text-foreground/40 focus-visible:ring-primary/20";

export default async function AdminClientDetailPage({
  params,
  searchParams
}: {
  params: { id: string };
  searchParams: {
    notice?: string;
    error?: string;
    sort?: string;
    dir?: string;
    page?: string;
    createClinic?: string;
    editClinic?: string;
    ordersSort?: string;
    ordersDir?: string;
    ordersPage?: string;
  };
}) {
  const admin = await requireUser("ADMIN");
  const returnPath = `/admin/clients/${params.id}`;
  const clinicsPageSize = 8;
  const clinicsCurrentSort = searchParams.sort?.trim() || "isDefault";
  const clinicsCurrentDir = parseSortDirection(searchParams.dir, "desc");
  const clinicsPage = parsePageParam(searchParams.page);
  const createClinicModalOpen = searchParams.createClinic === "1";
  const editClinicId = searchParams.editClinic?.trim();
  const ordersPageSize = 8;
  const ordersCurrentSort = searchParams.ordersSort?.trim() || "createdAt";
  const ordersCurrentDir = parseSortDirection(searchParams.ordersDir, "desc");
  const ordersPage = parsePageParam(searchParams.ordersPage);
  const pageParams = new URLSearchParams();

  if (searchParams.sort?.trim()) {
    pageParams.set("sort", searchParams.sort.trim());
  }
  if (searchParams.dir?.trim()) {
    pageParams.set("dir", searchParams.dir.trim());
  }
  if (searchParams.page?.trim()) {
    pageParams.set("page", searchParams.page.trim());
  }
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
  const createClinicParams = new URLSearchParams(pageParams.toString());
  createClinicParams.set("createClinic", "1");
  const createClinicHref = `${returnPath}?${createClinicParams.toString()}`;
  const client = await prisma.user.findFirst({
    where: { id: params.id, tenantId: admin.tenantId, role: "CLIENT" },
    include: {
      _count: {
        select: {
          clinics: true,
          orders: true
        }
      }
    }
  });

  if (!client) {
    throw new Error("Врач не найден");
  }

  const inviteLink = client.inviteToken ? `/invite/${client.inviteToken}` : null;
  const clinicsWhere: Prisma.ClinicWhereInput = {
    tenantId: admin.tenantId,
    clientId: client.id
  };
  const clinicsOrderBy: Prisma.ClinicOrderByWithRelationInput =
    clinicsCurrentSort === "name"
      ? { name: clinicsCurrentDir }
      : clinicsCurrentSort === "address"
        ? { address: clinicsCurrentDir }
        : clinicsCurrentSort === "phone"
          ? { phone: clinicsCurrentDir }
          : clinicsCurrentSort === "isDefault"
            ? { isDefault: clinicsCurrentDir }
            : { createdAt: "desc" };
  const totalClinics = await prisma.clinic.count({ where: clinicsWhere });
  const clinicsCurrentPage = Math.min(clinicsPage, buildPageCount(totalClinics, clinicsPageSize));
  const clinics = await prisma.clinic.findMany({
    where: clinicsWhere,
    orderBy: clinicsOrderBy,
    skip: (clinicsCurrentPage - 1) * clinicsPageSize,
    take: clinicsPageSize
  });
  const clinicRows = clinics.map((clinic) => ({
    editHref: `${returnPath}?${new URLSearchParams({ ...Object.fromEntries(pageParams.entries()), editClinic: clinic.id }).toString()}`,
    id: clinic.id,
    clientId: client.id,
    returnPath: closeHref,
    name: clinic.name,
    address: clinic.address,
    phone: clinic.phone,
    isDefault: clinic.isDefault
  }));
  const editClinic = editClinicId
    ? await prisma.clinic.findFirst({
        where: {
          id: editClinicId,
          tenantId: admin.tenantId,
          clientId: client.id
        }
      })
    : null;
  const ordersWhere: Prisma.OrderWhereInput = {
    tenantId: admin.tenantId,
    clientId: client.id
  };
  const ordersOrderBy: Prisma.OrderOrderByWithRelationInput =
    ordersCurrentSort === "orderNumber"
      ? { orderNumber: ordersCurrentDir }
      : ordersCurrentSort === "patientName"
        ? { patient: { fullName: ordersCurrentDir } }
        : ordersCurrentSort === "clinicName"
          ? { clinic: { name: ordersCurrentDir } }
          : ordersCurrentSort === "orderType"
            ? { orderType: ordersCurrentDir }
            : ordersCurrentSort === "status"
              ? { status: ordersCurrentDir }
              : { createdAt: ordersCurrentDir };
  const totalOrders = await prisma.order.count({ where: ordersWhere });
  const ordersCurrentPageSafe = Math.min(ordersPage, buildPageCount(totalOrders, ordersPageSize));
  const orders = await prisma.order.findMany({
    where: ordersWhere,
    include: {
      patient: true,
      clinic: true
    },
    orderBy: ordersOrderBy,
    skip: (ordersCurrentPageSafe - 1) * ordersPageSize,
    take: ordersPageSize
  });
  const orderRows = orders.map((order) => ({
    id: order.id,
    orderNumber: order.orderNumber,
    patientName: order.patient.fullName,
    clinicName: order.clinic.name,
    orderType: order.orderType,
    status: order.status,
    createdAtLabel: formatDate(order.createdAt)
  }));

  return (
    <div className="page-stack">
      <HeaderConfigBridge title={client.fullName} backHref="/admin/clients" />

      {searchParams.error === "email-taken" ? (
        <div className="rounded-[24px] border border-rust/20 bg-rust/5 px-4 py-4 text-sm text-rust">
          Такой email уже используется другим пользователем.
        </div>
      ) : null}

      {searchParams.error === "clinic-in-use" ? (
        <div className="rounded-[24px] border border-rust/20 bg-rust/5 px-4 py-4 text-sm text-rust">
          Клиника используется в заказах и не может быть удалена.
        </div>
      ) : null}

      {searchParams.error === "client-in-use" ? (
        <InfoModal
          title="Удаление недоступно"
          description="Врача нельзя удалить, потому что у него есть связанные заказы."
          closeHref={returnPath}
        />
      ) : null}

      {searchParams.notice ? (
        <FlashNotice className="rounded-[24px] border border-pine/20 bg-pine/10 px-4 py-4 text-sm text-pine">
          {searchParams.notice === "client-updated"
            ? "Данные врача обновлены."
            : searchParams.notice === "clinic-created"
              ? "Клиника врача добавлена."
              : searchParams.notice === "clinic-updated"
                ? "Клиника врача обновлена."
                : searchParams.notice === "clinic-default"
                  ? "Клиника по умолчанию изменена."
                : searchParams.notice === "clinic-deleted"
                  ? "Клиника удалена."
                  : "Изменения сохранены."}
        </FlashNotice>
      ) : null}

      <section className="surface-card">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h3 className="section-heading font-kharkiv">Профиль врача</h3>
            <p className="section-copy">
              Основные данные врача, доступ в систему и быстрый переход к созданию заказа.
            </p>
          </div>

          <form action={toggleClientActiveAction}>
            <input type="hidden" name="clientId" value={client.id} />
            <ConfirmSubmitButton
              type="submit"
              confirmMessage={
                client.isActive
                  ? "Заблокировать врача? Он не сможет войти в систему."
                  : "Разблокировать врача? Доступ в систему будет восстановлен."
              }
              className={client.isActive ? "btn-danger px-4 py-2.5" : "btn-primary px-4 py-2.5"}
            >
              {client.isActive ? "Заблокировать" : "Разблокировать"}
            </ConfirmSubmitButton>
          </form>
        </div>

        <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-4">
            <form action={updateClientAction} className="space-y-4">
              <input type="hidden" name="clientId" value={client.id} />
              <Input
                name="fullName"
                defaultValue={client.fullName}
                className={fieldClassName}
                minLength={2}
                required
              />
              <Input
                name="email"
                type="email"
                defaultValue={client.email}
                className={fieldClassName}
                required
              />
              <Input
                name="phone"
                defaultValue={client.phone ?? ""}
                className={fieldClassName}
                placeholder="Телефон"
              />

              <div className="flex flex-col gap-3 pt-1 sm:flex-row">
                <button type="submit" className="btn-primary h-12 px-5">
                  Сохранить изменения
                </button>
                <Link href={`/admin/orders/new?clientId=${client.id}`} className="btn-secondary h-12 px-5">
                  Создать заказ
                </Link>
              </div>
            </form>

            <form action={deleteClientAction}>
              <input type="hidden" name="clientId" value={client.id} />
              <input type="hidden" name="returnPath" value={returnPath} />
              <ConfirmSubmitButton
                type="submit"
                confirmMessage="Удалить врача?"
                className="btn-danger h-12 px-5"
              >
                Удалить врача
              </ConfirmSubmitButton>
            </form>
          </div>

          <div className="space-y-4">
            <div className="surface-card-muted !p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-foreground/42">
                Статус профиля
              </p>
              <p className="mt-2 text-sm text-foreground/68">
                {client.isActive ? "Врач активен и может работать в системе." : "Доступ врача в систему ограничен."}
              </p>
            </div>

            <div className="surface-card-muted !p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-foreground/42">
                Клиники
              </p>
              <p className="mt-2 text-sm text-foreground/68">{client._count.clinics}</p>
            </div>

            <div className="surface-card-muted !p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-foreground/42">
                Заказы
              </p>
              <p className="mt-2 text-sm text-foreground/68">{client._count.orders}</p>
            </div>

            {inviteLink ? (
              <div className="surface-card-muted !p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-foreground/42">
                  Ссылка приглашения
                </p>
                <p className="mt-2 break-all text-sm text-foreground/68">{inviteLink}</p>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <section className="surface-card">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h3 className="section-heading font-kharkiv">Клиники врача</h3>
            <p className="section-copy">
              Таблица адресов доставки и текущих настроек клиник для этого врача.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="info-pill">{totalClinics} шт.</span>
            <Link href={createClinicHref} className="btn-primary h-12 px-5">
              Добавить клинику
            </Link>
          </div>
        </div>

        <div className="mt-6">
          <AdminClientClinicsDataTable
            rows={clinicRows}
            currentSort={clinicsCurrentSort}
            currentDir={clinicsCurrentDir}
            page={clinicsCurrentPage}
            pageSize={clinicsPageSize}
            totalCount={totalClinics}
          />
        </div>
      </section>

      <section className="surface-card">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h3 className="section-heading font-kharkiv">Заказы врача</h3>
            <p className="section-copy">
              Все текущие заказы врача с быстрым переходом в детальную карточку.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="info-pill">{totalOrders} шт.</span>
            <Link href={`/admin/orders/new?clientId=${client.id}`} className="btn-primary h-12 px-5">
              Создать заказ
            </Link>
          </div>
        </div>

        <div className="mt-6">
          <AdminClientOrdersDataTable
            rows={orderRows}
            currentSort={ordersCurrentSort}
            currentDir={ordersCurrentDir}
            page={ordersCurrentPageSafe}
            pageSize={ordersPageSize}
            totalCount={totalOrders}
          />
        </div>
      </section>

      {createClinicModalOpen ? (
        <CreateClientClinicModal
          closeHref={closeHref}
          clientId={client.id}
          returnPath={closeHref}
        />
      ) : null}

      {editClinic ? (
        <EditClientClinicModal
          closeHref={closeHref}
          clinic={{
            id: editClinic.id,
            clientId: client.id,
            returnPath: closeHref,
            name: editClinic.name,
            address: editClinic.address,
            phone: editClinic.phone ?? "",
            isDefault: editClinic.isDefault
          }}
        />
      ) : null}
    </div>
  );
}
