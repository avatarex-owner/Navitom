import { OrderStatus, type Prisma } from "@prisma/client";

export type AdminOrderFilters = {
  status?: OrderStatus;
  q?: string;
  clientId?: string;
  dateFrom?: string;
  dateTo?: string;
};

function normalizeString(value?: string) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function normalizeStatus(value?: string) {
  if (!value) {
    return undefined;
  }

  return Object.values(OrderStatus).includes(value as OrderStatus)
    ? (value as OrderStatus)
    : undefined;
}

function parseBoundaryDate(value: string | undefined, endOfDay: boolean) {
  if (!value) {
    return undefined;
  }

  const date = new Date(`${value}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}Z`);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export function normalizeAdminOrderFilters(
  input: Partial<Record<keyof AdminOrderFilters, string | undefined>>
): AdminOrderFilters {
  return {
    status: normalizeStatus(input.status),
    q: normalizeString(input.q),
    clientId: normalizeString(input.clientId),
    dateFrom: normalizeString(input.dateFrom),
    dateTo: normalizeString(input.dateTo)
  };
}

export function buildAdminOrdersWhere(
  tenantId: string,
  filters: AdminOrderFilters
): Prisma.OrderWhereInput {
  const createdAt: Prisma.DateTimeFilter = {};
  const dateFrom = parseBoundaryDate(filters.dateFrom, false);
  const dateTo = parseBoundaryDate(filters.dateTo, true);

  if (dateFrom) {
    createdAt.gte = dateFrom;
  }

  if (dateTo) {
    createdAt.lte = dateTo;
  }

  return {
    tenantId,
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.clientId ? { clientId: filters.clientId } : {}),
    ...(dateFrom || dateTo ? { createdAt } : {}),
    ...(filters.q
      ? {
          OR: [
            { orderNumber: { contains: filters.q, mode: "insensitive" } },
            { patient: { fullName: { contains: filters.q, mode: "insensitive" } } }
          ]
        }
      : {})
  };
}
