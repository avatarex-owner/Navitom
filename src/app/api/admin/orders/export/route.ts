import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { buildAdminOrdersWhere, normalizeAdminOrderFilters } from "@/lib/admin-order-filters";
import { prisma } from "@/lib/db";
import { formatDate, orderStatusLabel } from "@/lib/format";

function escapeCsvValue(value: string | number | null | undefined) {
  const normalized = value == null ? "" : String(value);

  if (/[;"\n\r]/.test(normalized)) {
    return `"${normalized.replace(/"/g, "\"\"")}"`;
  }

  return normalized;
}

export async function GET(request: Request) {
  const user = await getCurrentUser();

  if (!user || !user.isActive || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const filters = normalizeAdminOrderFilters({
    status: searchParams.get("status") ?? undefined,
    q: searchParams.get("q") ?? undefined,
    clientId: searchParams.get("clientId") ?? undefined,
    dateFrom: searchParams.get("dateFrom") ?? undefined,
    dateTo: searchParams.get("dateTo") ?? undefined
  });

  const orders = await prisma.order.findMany({
    where: buildAdminOrdersWhere(user.tenantId, filters),
    include: {
      patient: true,
      client: true,
      clinic: true
    },
    orderBy: {
      createdAt: "desc"
    }
  });

  const rows = [
    [
      "Номер заказа",
      "Пациент",
      "Врач",
      "Тип заказа",
      "Статус",
      "Дата создания",
      "Клиника",
      "Адрес клиники"
    ],
    ...orders.map((order) => [
      order.orderNumber,
      order.patient.fullName,
      order.client.fullName,
      order.orderType,
      orderStatusLabel(order.status),
      formatDate(order.createdAt),
      order.clinic.name,
      order.clinic.address
    ])
  ];

  const csv = `\uFEFF${rows
    .map((row) => row.map((cell) => escapeCsvValue(cell)).join(";"))
    .join("\n")}`;

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="admin-orders-${new Date()
        .toISOString()
        .slice(0, 10)}.csv"`,
      "Cache-Control": "no-store"
    }
  });
}
