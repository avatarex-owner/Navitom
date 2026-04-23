"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { Input } from "@/components/ui/input";
import { SelectField } from "@/components/ui/select-field";
import { Textarea } from "@/components/ui/textarea";
import type { PatientOption } from "@/lib/order-draft";

const fieldClassName =
  "h-14 rounded-[22px] border-foreground/8 bg-white px-5 text-base shadow-[0_8px_20px_rgba(15,56,53,0.04)] placeholder:text-foreground/40 focus-visible:ring-primary/20";

export function CreateOrderPatientModal({
  targetClientId,
  onClose,
  onCreated
}: {
  targetClientId?: string;
  onClose: () => void;
  onCreated: (patient: PatientOption) => void;
}) {
  const [mounted, setMounted] = React.useState(false);
  const [fullName, setFullName] = React.useState("");
  const [birthDate, setBirthDate] = React.useState("");
  const [gender, setGender] = React.useState<"MALE" | "FEMALE">("MALE");
  const [notes, setNotes] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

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

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!fullName.trim() || !birthDate) {
      setError("Заполните ФИО и дату рождения.");
      return;
    }

    setPending(true);
    setError(null);

    try {
      const response = await fetch("/api/patients", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          fullName,
          birthDate,
          gender,
          notes,
          targetClientId
        })
      });
      const result = (await response.json()) as {
        error?: string;
        patient?: PatientOption;
      };

      if (!response.ok || !result.patient) {
        throw new Error(result.error || "Не удалось создать пациента");
      }

      onCreated(result.patient);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Не удалось создать пациента");
    } finally {
      setPending(false);
    }
  }

  if (!mounted) {
    return null;
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[160] flex items-center justify-center bg-[rgba(244,248,246,0.82)] p-4 backdrop-blur-[6px]"
      onClick={onClose}
    >
      <div className="surface-card w-full max-w-[760px] !p-6 sm:!p-7" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="section-heading font-kharkiv">Добавить пациента</h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="btn-secondary h-11 w-11 shrink-0 rounded-full px-0 py-0 text-lg"
            aria-label="Закрыть"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <Input
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            placeholder="ФИО пациента"
            aria-invalid={!fullName.trim() && Boolean(error)}
            required
            className={fieldClassName}
          />

          <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_320px]">
            <SelectField
              name="gender"
              value={gender}
              required
              menuClassName="z-[180]"
              onValueChange={(value) => setGender(value as "MALE" | "FEMALE")}
              options={[
                { value: "MALE", label: "Мужской" },
                { value: "FEMALE", label: "Женский" }
              ]}
            />
            <Input
              type="date"
              value={birthDate}
              onChange={(event) => setBirthDate(event.target.value)}
              aria-invalid={!birthDate && Boolean(error)}
              required
              className={fieldClassName}
            />
          </div>

          <Textarea
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Примечания"
            className="min-h-[132px] rounded-[22px] border-foreground/8 bg-white px-5 py-4 text-base shadow-[0_8px_20px_rgba(15,56,53,0.04)] placeholder:text-foreground/40 focus-visible:ring-primary/20"
          />

          {error ? (
            <div className="rounded-[24px] border border-rust/20 bg-rust/5 px-4 py-4 text-sm text-rust">
              {error}
            </div>
          ) : null}

          <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary h-12 px-5"
            >
              Отмена
            </button>
            <button type="submit" disabled={pending} className="btn-primary h-12 px-5 disabled:opacity-70">
              {pending ? "Создаём пациента..." : "Добавить пациента"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
