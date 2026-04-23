import { Users2 } from "lucide-react";
import { Prisma } from "@prisma/client";
import { AdminClientsDataTable } from "@/components/admin/admin-clients-data-table";
import { CreateClientModal } from "@/components/admin/create-client-modal";
import { DismissibleNotice } from "@/components/ui/dismissible-notice";
import { FlashNotice } from "@/components/ui/flash-notice";
import { requireUser } from "@/lib/auth";
import { buildPageCount, parsePageParam, parseSortDirection } from "@/lib/data-table";
import { prisma } from "@/lib/db";

export default async function AdminClientsPage({
  searchParams
}: {
  searchParams: {
    q?: string;
    create?: string;
    notice?: string;
    error?: string;
    email?: string;
    link?: string;
    sort?: string;
    dir?: string;
    page?: string;
  };
}) {
  const admin = await requireUser("ADMIN");
  const pageSize = 10;
  const q = searchParams.q?.trim();
  const createModalOpen = searchParams.create === "1";
  const currentSort = searchParams.sort?.trim() || "fullName";
  const currentDir = parseSortDirection(searchParams.dir, "asc");
  const page = parsePageParam(searchParams.page);
  const closeParams = new URLSearchParams();

  if (q) {
    closeParams.set("q", q);
  }

  const closeHref = closeParams.size ? `/admin/clients?${closeParams.toString()}` : "/admin/clients";
  const where: Prisma.UserWhereInput = {
    tenantId: admin.tenantId,
    role: "CLIENT",
    ...(q
      ? {
          OR: [
            { fullName: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } }
          ]
        }
      : {})
  };
  const orderBy: Prisma.UserOrderByWithRelationInput =
    currentSort === "email"
      ? { email: currentDir }
      : currentSort === "phone"
        ? { phone: currentDir }
        : currentSort === "ordersCount"
          ? { orders: { _count: currentDir } }
          : currentSort === "isActive"
            ? { isActive: currentDir }
            : currentSort === "inviteToken"
              ? { inviteToken: currentDir }
              : { fullName: currentDir };

  const totalCount = await prisma.user.count({ where });
  const currentPage = Math.min(page, buildPageCount(totalCount, pageSize));
  const clients = await prisma.user.findMany({
    where,
    include: {
      _count: {
        select: {
          orders: true
        }
      }
    },
    orderBy,
    skip: (currentPage - 1) * pageSize,
    take: pageSize
  });

  const rows = clients.map((client) => ({
    id: client.id,
    fullName: client.fullName,
    email: client.email,
    phone: client.phone,
    ordersCount: client._count.orders,
    isActive: client.isActive,
    inviteToken: client.inviteToken
  }));

  return (
    <div className="page-stack">
      {searchParams.error === "email-taken" ? (
        <div className="rounded-[24px] border border-rust/20 bg-rust/5 px-4 py-4 text-sm text-rust">
          Пользователь с таким email уже существует.
        </div>
      ) : null}

      {searchParams.notice === "invite-sent" && searchParams.email ? (
        <div className="rounded-[24px] border border-pine/20 bg-pine/10 px-4 py-4 text-sm text-pine">
          Приглашение отправлено на {searchParams.email}.
        </div>
      ) : null}

      {searchParams.notice === "invite-local-link" && searchParams.email && searchParams.link ? (
        <DismissibleNotice className="rounded-[24px] border border-sand bg-sand/35 px-4 py-4 text-sm text-black/70">
          SMTP не настроен. Пользователь {searchParams.email} создан, используйте локальную ссылку:
          <div className="mt-2 break-all">
            <a href={searchParams.link} className="text-rust underline">
              {searchParams.link}
            </a>
          </div>
        </DismissibleNotice>
      ) : null}

      {searchParams.notice === "client-deleted" ? (
        <FlashNotice className="rounded-[24px] border border-pine/20 bg-pine/10 px-4 py-4 text-sm text-pine">
          Врач удалён.
        </FlashNotice>
      ) : null}

      <section className="flex flex-wrap gap-2.5">
        <span className="info-pill">
          <Users2 className="h-3.5 w-3.5" />
          Врачей: {totalCount}
        </span>
        {q ? <span className="info-pill">Поиск: {q}</span> : null}
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.84fr_1.16fr]">
        <div className="space-y-4 xl:col-span-2">
          <AdminClientsDataTable
            rows={rows}
            currentSort={currentSort}
            currentDir={currentDir}
            page={currentPage}
            pageSize={pageSize}
            totalCount={totalCount}
          />
        </div>
      </section>

      {createModalOpen ? <CreateClientModal closeHref={closeHref} /> : null}
    </div>
  );
}
