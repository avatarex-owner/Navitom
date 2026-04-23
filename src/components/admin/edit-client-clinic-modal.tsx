"use client";

import * as React from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { updateClientClinicAction } from "@/actions/admin";
import { Input } from "@/components/ui/input";

const fieldClassName =
  "h-14 rounded-[22px] border-foreground/8 bg-white px-5 text-base shadow-[0_8px_20px_rgba(15,56,53,0.04)] placeholder:text-foreground/40 focus-visible:ring-primary/20";

export function EditClientClinicModal({
  closeHref,
  clinic
}: {
  closeHref: string;
  clinic: {
    id: string;
    clientId: string;
    returnPath: string;
    name: string;
    address: string;
    phone: string;
    isDefault: boolean;
  };
}) {
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  React.useEffect(() => {
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  if (!mounted) {
    return null;
  }

  return createPortal(
    <div className="fixed inset-0 z-[160] flex items-center justify-center bg-[rgba(244,248,246,0.82)] p-4 backdrop-blur-[6px]">
      <div className="surface-card w-full max-w-[760px] !p-6 sm:!p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="section-heading font-kharkiv">Редактировать клинику</h3>
          </div>

          <Link
            href={closeHref}
            className="btn-secondary h-11 w-11 shrink-0 rounded-full px-0 py-0 text-lg"
            aria-label="Закрыть"
          >
            ×
          </Link>
        </div>

        <form action={updateClientClinicAction} className="mt-6 space-y-4">
          <input type="hidden" name="clientId" value={clinic.clientId} />
          <input type="hidden" name="clinicId" value={clinic.id} />
          <input type="hidden" name="returnPath" value={clinic.returnPath} />

          <Input
            name="name"
            defaultValue={clinic.name}
            placeholder="Название клиники"
            className={fieldClassName}
            minLength={2}
            required
          />
          <Input
            name="address"
            defaultValue={clinic.address}
            placeholder="Адрес"
            className={fieldClassName}
            minLength={5}
            required
          />
          <Input
            name="phone"
            defaultValue={clinic.phone}
            placeholder="Телефон"
            className={fieldClassName}
          />

          <label className="flex items-center gap-3 text-sm text-foreground/68">
            <input
              type="checkbox"
              name="isDefault"
              defaultChecked={clinic.isDefault}
              className="size-4 rounded"
            />
            Сделать клиникой по умолчанию
          </label>

          <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:justify-end">
            <Link href={closeHref} className="btn-secondary h-12 px-5">
              Отмена
            </Link>
            <button type="submit" className="btn-primary h-12 px-5">
              Сохранить изменения
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
