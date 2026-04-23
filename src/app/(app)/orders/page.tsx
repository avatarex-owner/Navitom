import Link from "next/link";
import { Prisma } from "@prisma/client";
import { ListFilter, RotateCcw, SlidersHorizontal } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { Input } from "@/components/ui/input";
import { SelectField } from "@/components/ui/select-field";
import { prisma } from "@/lib/db";
import { buildPageCount, parsePageParam, parseSortDirection } from "@/lib/data-table";
import { formatDate } from "@/lib/format";
import { OrdersDataTable } from "@/components/orders/orders-data-table";

export default async function OrdersPage({
  searchParams
}: {
  searchParams: {
    status?: string;
    patientId?: string;
    dateFrom?: string;
    dateTo?: string;
    q?: string;
    sort?: string;
    dir?: string;
    page?: string;
    filters?: string;
  };
}) {
  const user = await requireUser("CLIENT");
  const pageSize = 10;

  const q = searchParams.q?.trim();
  const status = searchParams.status?.trim();
  const patientId = searchParams.patientId?.trim();
  const dateFrom = searchParams.dateFrom?.trim();
  const dateTo = searchParams.dateTo?.trim();
  const showFilters = searchParams.filters === "1";
  const currentSort = searchParams.sort?.trim() || "createdAt";
  const currentDir = parseSortDirection(searchParams.dir, "desc");
  const page = parsePageParam(searchParams.page);
  const where: Prisma.OrderWhereInput = {
    clientId: user.id,
    ...(status ? { status: status as never } : {}),
    ...(patientId ? { patientId } : {}),
    ...(dateFrom || dateTo
      ? {
          createdAt: {
            ...(dateFrom ? { gte: new Date(`${dateFrom}T00:00:00.000Z`) } : {}),
            ...(dateTo ? { lte: new Date(`${dateTo}T23:59:59.999Z`) } : {})
          }
        }
      : {}),
    ...(q
      ? {
          OR: [
            { orderNumber: { contains: q, mode: "insensitive" } },
            { patient: { fullName: { contains: q, mode: "insensitive" } } }
          ]
        }
      : {})
  };
  const orderBy: Prisma.OrderOrderByWithRelationInput =
    currentSort === "orderNumber"
      ? { orderNumber: currentDir }
      : currentSort === "patientName"
        ? { patient: { fullName: currentDir } }
        : currentSort === "orderType"
          ? { orderType: currentDir }
          : currentSort === "status"
            ? { status: currentDir }
            : { createdAt: currentDir };

  const [patients, totalCount, newCount, activeCount] = await Promise.all([
    prisma.patient.findMany({
      where: { clientId: user.id },
      orderBy: { fullName: "asc" }
    }),
    prisma.order.count({ where }),
    prisma.order.count({
      where: {
        ...where,
        status: "NEW"
      }
    }),
    prisma.order.count({
      where: {
        ...where,
        status: {
          in: ["NEW", "IN_WORK", "APPROVED", "IN_PRODUCTION"]
        }
      }
    })
  ]);
  const currentPage = Math.min(page, buildPageCount(totalCount, pageSize));
  const orders = await prisma.order.findMany({
    where,
    include: {
      patient: true
    },
    orderBy,
    skip: (currentPage - 1) * pageSize,
    take: pageSize
  });

  const rows = orders.map((order) => ({
    id: order.id,
    orderNumber: order.orderNumber,
    patientName: order.patient.fullName,
    orderType: order.orderType,
    status: order.status,
    createdAt: order.createdAt.toISOString(),
    createdAtLabel: formatDate(order.createdAt)
  }));
  const activeFiltersCount = [q, status, patientId, dateFrom, dateTo].filter(Boolean).length;
  const hasActiveFilters = activeFiltersCount > 0;
  const toggleParams = new URLSearchParams();

  if (q) {
    toggleParams.set("q", q);
  }
  if (status) {
    toggleParams.set("status", status);
  }
  if (patientId) {
    toggleParams.set("patientId", patientId);
  }
  if (dateFrom) {
    toggleParams.set("dateFrom", dateFrom);
  }
  if (dateTo) {
    toggleParams.set("dateTo", dateTo);
  }
  if (currentSort) {
    toggleParams.set("sort", currentSort);
  }
  if (currentDir) {
    toggleParams.set("dir", currentDir);
  }
  if (currentPage > 1) {
    toggleParams.set("page", String(currentPage));
  }
  if (!showFilters) {
    toggleParams.set("filters", "1");
  }

  const toggleHref = toggleParams.size ? `/orders?${toggleParams.toString()}` : "/orders";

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
            <span className="text-lg font-semibold leading-none text-ink">{activeCount}</span>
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
            <input type="hidden" name="filters" value="1" />
            {q ? <input type="hidden" name="q" value={q} /> : null}
            {currentSort ? <input type="hidden" name="sort" value={currentSort} /> : null}
            {currentDir ? <input type="hidden" name="dir" value={currentDir} /> : null}
            <div className="grid gap-3 md:grid-cols-[240px_280px_170px_170px] md:justify-end">
              <SelectField
                name="status"
                defaultValue={status ?? ""}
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
                name="patientId"
                defaultValue={patientId ?? ""}
                placeholder="Все пациенты"
                menuWidth={340}
                options={[
                  { value: "", label: "Все пациенты" },
                  ...patients.map((patient) => ({
                    value: patient.id,
                    label: patient.fullName
                  }))
                ]}
              />
              <Input
                type="date"
                name="dateFrom"
                defaultValue={dateFrom ?? ""}
                className="h-14 rounded-[22px] border-foreground/8 bg-white px-5 text-base shadow-[0_8px_20px_rgba(15,56,53,0.04)] placeholder:text-foreground/40 focus-visible:ring-primary/20"
              />
              <Input
                type="date"
                name="dateTo"
                defaultValue={dateTo ?? ""}
                className="h-14 rounded-[22px] border-foreground/8 bg-white px-5 text-base shadow-[0_8px_20px_rgba(15,56,53,0.04)] placeholder:text-foreground/40 focus-visible:ring-primary/20"
              />
            </div>

            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:justify-end">
              {hasActiveFilters ? (
                <Link
                  href={`/orders?filters=1${currentSort ? `&sort=${currentSort}` : ""}${currentDir ? `&dir=${currentDir}` : ""}`}
                  className="btn-secondary h-12 px-4"
                >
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

      <OrdersDataTable
        rows={rows}
        currentSort={currentSort}
        currentDir={currentDir}
        page={currentPage}
        pageSize={pageSize}
        totalCount={totalCount}
      />
    </div>
  );
}
