import Link from "next/link";
import { Prisma } from "@prisma/client";
import {
  updateProfileAction
} from "@/actions/profile";
import { CreateProfileClinicModal } from "@/components/profile/create-profile-clinic-modal";
import { EditProfileClinicModal } from "@/components/profile/edit-profile-clinic-modal";
import { ProfileClinicsDataTable } from "@/components/profile/profile-clinics-data-table";
import { Input } from "@/components/ui/input";
import { FlashNotice } from "@/components/ui/flash-notice";
import { InfoModal } from "@/components/ui/info-modal";
import { requireUser } from "@/lib/auth";
import { buildPageCount, parsePageParam, parseSortDirection } from "@/lib/data-table";
import { prisma } from "@/lib/db";

const fieldClassName =
  "h-14 rounded-[22px] border-foreground/8 bg-white px-5 text-base shadow-[0_8px_20px_rgba(15,56,53,0.04)] placeholder:text-foreground/40 focus-visible:ring-primary/20";

export default async function ProfilePage({
  searchParams
}: {
  searchParams: {
    notice?: string;
    error?: string;
    sort?: string;
    dir?: string;
    page?: string;
    createClinic?: string;
    editClinic?: string;
  };
}) {
  const user = await requireUser("CLIENT");
  const clinicsPageSize = 8;
  const clinicsCurrentSort = searchParams.sort?.trim() || "isDefault";
  const clinicsCurrentDir = parseSortDirection(searchParams.dir, "desc");
  const clinicsPage = parsePageParam(searchParams.page);
  const createClinicModalOpen = searchParams.createClinic === "1";
  const editClinicId = searchParams.editClinic?.trim();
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

  const returnPath = "/profile";
  const closeHref = pageParams.size ? `${returnPath}?${pageParams.toString()}` : returnPath;
  const createClinicParams = new URLSearchParams(pageParams.toString());

  createClinicParams.set("createClinic", "1");

  const createClinicHref = `${returnPath}?${createClinicParams.toString()}`;
  const clinicsWhere: Prisma.ClinicWhereInput = {
    clientId: user.id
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
  const clinicRows = clinics.map((clinic) => {
    const editParams = new URLSearchParams(pageParams.toString());

    editParams.set("editClinic", clinic.id);

    return {
      id: clinic.id,
      name: clinic.name,
      address: clinic.address,
      phone: clinic.phone,
      isDefault: clinic.isDefault,
      editHref: `${returnPath}?${editParams.toString()}`,
      returnPath: closeHref
    };
  });
  const editClinic = editClinicId
    ? await prisma.clinic.findFirst({
        where: {
          id: editClinicId,
          clientId: user.id
        }
      })
    : null;

  return (
    <div className="page-stack">
      {searchParams.error === "email-taken" ? (
        <div className="rounded-[24px] border border-rust/20 bg-rust/5 px-4 py-4 text-sm text-rust">
          Такой email уже используется другим пользователем.
        </div>
      ) : null}

      {searchParams.error === "clinic-in-use" ? (
        <InfoModal
          title="Удаление недоступно"
          description="Клинику нельзя удалить, потому что у неё есть связанные заказы."
          closeHref={closeHref}
        />
      ) : null}

      {searchParams.notice ? (
        <FlashNotice className="rounded-[24px] border border-pine/20 bg-pine/10 px-4 py-4 text-sm text-pine">
          {searchParams.notice === "profile-saved"
            ? "Профиль обновлён."
            : searchParams.notice === "clinic-created"
              ? "Клиника добавлена."
              : searchParams.notice === "clinic-updated"
                ? "Клиника обновлена."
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
              Основные данные аккаунта и контактный телефон для связи по заказам.
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-4">
            <form action={updateProfileAction} className="space-y-4">
              <Input
                name="fullName"
                defaultValue={user.fullName}
                className={fieldClassName}
                minLength={2}
                required
              />
              <Input
                name="email"
                type="email"
                defaultValue={user.email}
                className={fieldClassName}
                required
              />
              <Input
                name="phone"
                defaultValue={user.phone ?? ""}
                className={fieldClassName}
                placeholder="Телефон"
              />

              <div className="flex flex-col gap-3 pt-1 sm:flex-row">
                <button type="submit" className="btn-primary h-12 px-5">
                  Сохранить профиль
                </button>
              </div>
            </form>
          </div>

          <div className="space-y-4">
            <div className="surface-card-muted !p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-foreground/42">
                Email как логин
              </p>
              <p className="mt-2 text-sm text-foreground/68">
                Email используется для входа в систему и восстановления доступа.
              </p>
            </div>

            <div className="surface-card-muted !p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-foreground/42">
                Клиники
              </p>
              <p className="mt-2 text-sm text-foreground/68">{totalClinics}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="surface-card">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h3 className="section-heading font-kharkiv">Мои клиники</h3>
            <p className="section-copy">
              Таблица адресов доставки и текущих настроек клиник для ваших заказов.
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
          <ProfileClinicsDataTable
            rows={clinicRows}
            currentSort={clinicsCurrentSort}
            currentDir={clinicsCurrentDir}
            page={clinicsCurrentPage}
            pageSize={clinicsPageSize}
            totalCount={totalClinics}
          />
        </div>
      </section>

      {createClinicModalOpen ? (
        <CreateProfileClinicModal closeHref={closeHref} returnPath={closeHref} />
      ) : null}

      {editClinic ? (
        <EditProfileClinicModal
          closeHref={closeHref}
          clinic={{
            id: editClinic.id,
            name: editClinic.name,
            address: editClinic.address,
            phone: editClinic.phone ?? "",
            isDefault: editClinic.isDefault,
            returnPath: closeHref
          }}
        />
      ) : null}
    </div>
  );
}
