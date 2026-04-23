"use client";

import * as React from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { updatePatientAction } from "@/actions/patients";
import { Input } from "@/components/ui/input";
import { SelectField } from "@/components/ui/select-field";
import { Textarea } from "@/components/ui/textarea";

const fieldClassName =
  "h-14 rounded-[22px] border-foreground/8 bg-white px-5 text-base shadow-[0_8px_20px_rgba(15,56,53,0.04)] placeholder:text-foreground/40 focus-visible:ring-primary/20";

export function EditPatientModal({
  closeHref,
  patient,
  clients,
  returnPath
}: {
  closeHref: string;
  patient: {
    id: string;
    clientId: string;
    fullName: string;
    birthDate: string;
    gender: "MALE" | "FEMALE";
    notes: string;
  };
  clients: Array<{ id: string; fullName: string }>;
  returnPath?: string;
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
            <h3 className="section-heading font-kharkiv">Редактировать пациента</h3>
          </div>

          <Link
            href={closeHref}
            className="btn-secondary h-11 w-11 shrink-0 rounded-full px-0 py-0 text-lg"
            aria-label="Закрыть"
          >
            ×
          </Link>
        </div>

        <form action={updatePatientAction} className="mt-6 space-y-4">
          <input type="hidden" name="patientId" value={patient.id} />
          <input type="hidden" name="returnPath" value={returnPath ?? "/patients"} />

          {clients.length > 0 ? (
            <SelectField
              name="clientId"
              defaultValue={patient.clientId}
              required
              menuClassName="z-[180]"
              options={clients.map((client) => ({
                value: client.id,
                label: client.fullName
              }))}
            />
          ) : null}

          <Input
            name="fullName"
            defaultValue={patient.fullName}
            placeholder="ФИО пациента"
            required
            className={fieldClassName}
          />

          <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_320px]">
            <SelectField
              name="gender"
              defaultValue={patient.gender}
              required
              menuClassName="z-[180]"
              options={[
                { value: "MALE", label: "Мужской" },
                { value: "FEMALE", label: "Женский" }
              ]}
            />
            <Input
              type="date"
              name="birthDate"
              defaultValue={patient.birthDate}
              required
              className={fieldClassName}
            />
          </div>

          <Textarea
            name="notes"
            defaultValue={patient.notes}
            placeholder="Примечания"
            className="min-h-[132px] rounded-[22px] border-foreground/8 bg-white px-5 py-4 text-base shadow-[0_8px_20px_rgba(15,56,53,0.04)] placeholder:text-foreground/40 focus-visible:ring-primary/20"
          />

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
