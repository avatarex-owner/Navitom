import Link from "next/link";
import { Prisma } from "@prisma/client";
import { ListFilter, RotateCcw, SlidersHorizontal } from "lucide-react";
import { AdminOrdersDataTable } from "@/components/admin/admin-orders-data-table";
import { Input } from "@/components/ui/input";
import { SelectField } from "@/components/ui/select-field";
import { requireUser } from "@/lib/auth";
import { buildAdminOrdersWhere, normalizeAdminOrderFilters } from "@/lib/admin-order-filters";
import { buildPageCount, parsePageParam, parseSortDirection } from "@/lib/data-table";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/format";

export default async function AdminOrdersPage({
  searchParams
}: {
  searchParams: {
    status?: string;
    q?: string;
    clientId?: string;
    dateFrom?: string;
    dateTo?: string;
    filters?: string;
    sort?: string;
    dir?: string;
    page?: string;
  };
}) {
  const admin = await requireUser("ADMIN");
  const filters = normalizeAdminOrderFilters(searchParams);
  const showFilters = searchParams.filters === "1";
  const currentSort = searchParams.sort?.trim() || "createdAt";
  const currentDir = parseSortDirection(searchParams.dir, "desc");
  const page = parsePageParam(searchParams.page);
  const pageSize = 12;
  const where = buildAdminOrdersWhere(admin.tenantId, filters);
  const orderBy: Prisma.OrderOrderByWithRelationInput =
    currentSort === "orderNumber"
      ? { orderNumber: currentDir }
      : currentSort === "patientName"
        ? { patient: { fullName: currentDir } }
        : currentSort === "clientName"
          ? { client: { fullName: currentDir } }
          : currentSort === "orderType"
            ? { orderType: currentDir }
            : currentSort === "status"
              ? { status: currentDir }
              : { createdAt: currentDir };

  const [clients, totalCount, newCount, inWorkCount, approvedCount, inProductionCount] = await Promise.all([
    prisma.user.findMany({
      where: { tenantId: admin.tenantId, role: "CLIENT" },
      orderBy: { fullName: "asc" }
    }),
    prisma.order.count({ where }),
    prisma.order.count({ where: { ...where, status: "NEW" } }),
    prisma.order.count({ where: { ...where, status: "IN_WORK" } }),
    prisma.order.count({ where: { ...where, status: "APPROVED" } }),
    prisma.order.count({ where: { ...where, status: "IN_PRODUCTION" } })
  ]);
  const currentPage = Math.min(page, buildPageCount(totalCount, pageSize));
  const orders = await prisma.order.findMany({
    where,
    include: {
      patient: true,
      client: true
    },
    orderBy,
    skip: (currentPage - 1) * pageSize,
    take: pageSize
  });

  const rows = orders.map((order) => ({
    id: order.id,
    orderNumber: order.orderNumber,
    patientName: order.patient.fullName,
    clientName: order.client.fullName,
    orderType: order.orderType,
    status: order.status,
    createdAt: order.createdAt.toISOString(),
    createdAtLabel: formatDate(order.createdAt)
  }));

  const activeFiltersCount = [
    filters.q,
    filters.status,
    filters.clientId,
    filters.dateFrom,
    filters.dateTo
  ].filter(Boolean).length;
  const hasActiveFilters = activeFiltersCount > 0;
  const filterFieldClassName =
    "h-14 rounded-[22px] border-foreground/8 bg-white px-5 text-base shadow-[0_8px_20px_rgba(15,56,53,0.04)] placeholder:text-foreground/40 focus-visible:ring-primary/20";
  const toggleParams = new URLSearchParams();

  if (filters.q) {
    toggleParams.set("q", filters.q);
  }
  if (filters.status) {
    toggleParams.set("status", filters.status);
  }
  if (filters.clientId) {
    toggleParams.set("clientId", filters.clientId);
  }
  if (filters.dateFrom) {
    toggleParams.set("dateFrom", filters.dateFrom);
  }
  if (filters.dateTo) {
    toggleParams.set("dateTo", filters.dateTo);
  }
  if (currentSort) {
    toggleParams.set("sort", currentSort);
  }
  if (currentDir) {
    toggleParams.set("dir", currentDir);
  }
  if (page > 1) {
    toggleParams.set("page", String(currentPage));
  }
  if (!showFilters) {
    toggleParams.set("filters", "1");
  }

  const toggleHref = toggleParams.size ? `/admin/orders?${toggleParams.toString()}` : "/admin/orders";

  return (
    <div className="space-y-6">
      <section className="flex items-start justify-between gap-4">
        <div className="flex flex-wrap gap-2.5">
          <div className="inline-flex items-center gap-3 rounded-[18px] border border-primary/10 bg-primary/5 px-3.5 py-2.5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-foreground/38">
              Всего
            </span>
            <span className="text-lg font-semibold leading-none text-ink">{totalCount}</span>
          </div>
          <div className="inline-flex items-center gap-3 rounded-[18px] border border-primary/10 bg-primary/5 px-3.5 py-2.5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-foreground/38">
              Новые
            </span>
            <span className="text-lg font-semibold leading-none text-ink">{newCount}</span>
          </div>
          <div className="inline-flex items-center gap-3 rounded-[18px] border border-primary/10 bg-primary/5 px-3.5 py-2.5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-foreground/38">
              Активные
            </span>
            <span className="text-lg font-semibold leading-none text-ink">
              {inWorkCount + approvedCount + inProductionCount}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {hasActiveFilters ? <span className="info-pill">Фильтров: {activeFiltersCount}</span> : null}
          <Link
            href={toggleHref}
            className="btn-secondary h-11 w-11 rounded-full px-0 py-0"
            aria-label={showFilters ? "Скрыть фильтры" : "Показать фильтры"}
          >
            <SlidersHorizontal className="h-4.5 w-4.5" />
          </Link>
        </div>
      </section>

      {showFilters ? (
        <section className="surface-card !p-5 sm:!p-6">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-primary/72">
                <ListFilter className="h-4 w-4" />
                <span className="text-xs font-semibold uppercase tracking-[0.16em]">Фильтры</span>
              </div>
              <h3 className="text-[1.7rem] font-kharkiv leading-none tracking-[-0.03em] text-ink">
                Быстрый отбор
              </h3>
            </div>
          </div>

          <form className="mt-5 space-y-3">
            {filters.q ? <input type="hidden" name="q" value={filters.q} /> : null}
            <input type="hidden" name="filters" value="1" />
            {currentSort ? <input type="hidden" name="sort" value={currentSort} /> : null}
            {currentDir ? <input type="hidden" name="dir" value={currentDir} /> : null}
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)_170px_170px]">
              <SelectField
                name="status"
                defaultValue={filters.status ?? ""}
                placeholder="Все статусы"
                menuWidth={380}
                options={[
                  { value: "", label: "Все статусы" },
                  { value: "NEW", label: "Новый" },
                  { value: "IN_WORK", label: "Принят в работу" },
                  { value: "APPROVED", label: "Согласован" },
                  { value: "IN_PRODUCTION", label: "В производстве" },
                  { value: "SHIPPED", label: "Отправлен" },
                  { value: "CANCELLED", label: "Отменён" }
                ]}
              />
              <SelectField
                name="clientId"
                defaultValue={filters.clientId ?? ""}
                placeholder="Все врачи"
                menuWidth={340}
                options={[
                  { value: "", label: "Все врачи" },
                  ...clients.map((client) => ({
                    value: client.id,
                    label: client.fullName
                  }))
                ]}
              />
              <Input
                type="date"
                name="dateFrom"
                defaultValue={filters.dateFrom ?? ""}
                className={filterFieldClassName}
              />
              <Input
                type="date"
                name="dateTo"
                defaultValue={filters.dateTo ?? ""}
                className={filterFieldClassName}
              />
            </div>

            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:justify-end">
              {hasActiveFilters ? (
                <Link href={`/admin/orders?filters=1${currentSort ? `&sort=${currentSort}` : ""}${currentDir ? `&dir=${currentDir}` : ""}`} className="btn-secondary h-12 px-4">
                  <RotateCcw className="h-4 w-4" />
                  Сбросить
                </Link>
              ) : null}
              <button type="submit" className="btn-primary h-12 whitespace-nowrap px-6">
                Применить
              </button>
            </div>
          </form>
        </section>
      ) : null}

      <section className="space-y-3">
        <AdminOrdersDataTable
          rows={rows}
          currentSort={currentSort}
          currentDir={currentDir}
          page={currentPage}
          pageSize={pageSize}
          totalCount={totalCount}
        />
      </section>
    </div>
  );
}
