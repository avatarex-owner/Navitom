"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FileText, FileUp, Layers3, LoaderCircle, MapPinned, NotebookPen, Trash2 } from "lucide-react";
import { ConfirmSubmitButton } from "@/components/forms/confirm-submit-button";
import { CreateOrderPatientModal } from "@/components/orders/create-order-patient-modal";
import { Input } from "@/components/ui/input";
import { SelectField } from "@/components/ui/select-field";
import { Textarea } from "@/components/ui/textarea";
import { implantSystems, orderTypes, templateTypes } from "@/lib/constants";
import type {
  ClinicOption,
  ExistingOrderFile,
  OrderDraft,
  PatientOption
} from "@/lib/order-draft";
import { ToothMap } from "@/components/orders/tooth-map";

const STORAGE_KEY = "medic-lk-order-draft";
const EMPTY_EXISTING_FILES: ExistingOrderFile[] = [];

const steps = [
  "Пациент и клиника",
  "Карта зубов",
  "Параметры",
  "Подтверждение"
];

const fieldClassName =
  "h-14 rounded-[22px] border-foreground/8 bg-white px-5 text-base shadow-[0_8px_20px_rgba(15,56,53,0.04)] placeholder:text-foreground/40 focus-visible:ring-primary/20";
const cardClassName = "surface-card";
const sectionTitleClassName = "section-heading font-kharkiv";

type StoredOrderWizardState = {
  step?: number;
  draft?: Partial<OrderDraft>;
};

type WizardMessageTone = "success" | "error";

function normalizeDraft(
  value: Partial<OrderDraft> | undefined,
  fallback: OrderDraft,
  preferredPatientId?: string
): OrderDraft {
  const selectedTeeth = Array.isArray(value?.selectedTeeth)
    ? value.selectedTeeth.reduce<OrderDraft["selectedTeeth"]>((accumulator, item) => {
        if (!item || typeof item.toothId !== "number") {
          return accumulator;
        }

        accumulator.push({
          toothId: item.toothId,
          templateType: typeof item.templateType === "string" ? item.templateType : ""
        });

        return accumulator;
      }, [])
    : fallback.selectedTeeth;

  return {
    ...fallback,
    ...value,
    patientMode: "existing",
    ...(preferredPatientId ? { patientId: preferredPatientId } : {}),
    orderType:
      typeof value?.orderType === "string" && value.orderType.trim()
        ? value.orderType
        : fallback.orderType,
    newPatient: {
      ...fallback.newPatient,
      fullName: "",
      birthDate: "",
      gender: "MALE" as const,
      notes: ""
    },
    selectedTeeth
  };
}

export function OrderWizard({
  patients,
  clinics,
  initialDraft,
  mode = "create",
  orderId,
  existingFiles = EMPTY_EXISTING_FILES,
  targetClientId,
  preferredPatientId,
  detailsBasePath = "/orders",
  title,
  subtitle
}: {
  patients: PatientOption[];
  clinics: ClinicOption[];
  initialDraft?: OrderDraft;
  mode?: "create" | "edit";
  orderId?: string;
  existingFiles?: ExistingOrderFile[];
  targetClientId?: string;
  preferredPatientId?: string;
  detailsBasePath?: string;
  title?: string;
  subtitle?: string;
}) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [showStepValidation, setShowStepValidation] = useState(false);
  const [attachment, setAttachment] = useState<File | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [messageTone, setMessageTone] = useState<WizardMessageTone>("error");
  const [restored, setRestored] = useState(false);
  const [storageReady, setStorageReady] = useState(false);
  const [patientModalOpen, setPatientModalOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [isDeletingFile, startDeleteTransition] = useTransition();
  const [patientOptions, setPatientOptions] = useState(patients);
  const [currentExistingFiles, setCurrentExistingFiles] = useState(existingFiles);
  const [deletingFileId, setDeletingFileId] = useState<string | null>(null);
  const defaultClinic = clinics.find((clinic) => clinic.isDefault) ?? clinics[0];
  const firstPatientId = patients[0]?.id ?? "";
  const defaultClinicId = defaultClinic?.id ?? "";
  const patientsSignature = patients
    .map((patient) => `${patient.id}:${patient.fullName}:${patient.birthDate}:${patient.gender}`)
    .join("|");
  const existingFilesSignature = existingFiles
    .map((file) => `${file.id}:${file.originalName}`)
    .join("|");
  const storageKey =
    mode === "edit" && orderId ? `${STORAGE_KEY}-${orderId}` : STORAGE_KEY;
  const initialState = useMemo<OrderDraft>(
    () =>
      initialDraft ?? {
        patientMode: "existing",
        patientId: preferredPatientId ?? firstPatientId,
        newPatient: {
          fullName: "",
          birthDate: "",
          gender: "MALE",
          notes: ""
        },
        clinicId: defaultClinicId,
        orderType: orderTypes[0] ?? "",
        selectedTeeth: [],
        implantSystem: implantSystems[0] ?? "",
        implantSku: "",
        surgeryDate: "",
        notes: ""
      },
    [defaultClinicId, firstPatientId, initialDraft, preferredPatientId]
  );
  const clearedCreateState = useMemo<OrderDraft>(
    () => ({
      patientMode: "existing",
      patientId: "",
      newPatient: {
        fullName: "",
        birthDate: "",
        gender: "MALE",
        notes: ""
      },
      clinicId: "",
      orderType: orderTypes[0] ?? "",
      selectedTeeth: [],
      implantSystem: "",
      implantSku: "",
      surgeryDate: "",
      notes: ""
    }),
    []
  );
  const [draft, setDraft] = useState<OrderDraft>(initialState);

  useEffect(() => {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) {
      setStorageReady(true);
      return;
    }

    try {
      const parsed = JSON.parse(raw) as Partial<OrderDraft> | StoredOrderWizardState;

      if (
        parsed &&
        typeof parsed === "object" &&
        "draft" in parsed &&
        parsed.draft &&
        typeof parsed.draft === "object"
      ) {
        setDraft(normalizeDraft(parsed.draft, initialState, preferredPatientId));
        setStep(
          typeof parsed.step === "number"
            ? Math.min(Math.max(parsed.step, 0), steps.length - 1)
            : 0
        );
      } else {
        setDraft(normalizeDraft(parsed as Partial<OrderDraft>, initialState, preferredPatientId));
      }

      setRestored(true);
    } catch {
      window.localStorage.removeItem(storageKey);
    } finally {
      setStorageReady(true);
    }
  }, [initialState, preferredPatientId, storageKey]);

  useEffect(() => {
    if (!storageReady) {
      return;
    }

    window.localStorage.setItem(
      storageKey,
      JSON.stringify({
        step,
        draft
      } satisfies StoredOrderWizardState)
    );
  }, [draft, step, storageKey, storageReady]);

  const selectedTeeth = useMemo(
    () => [...draft.selectedTeeth].sort((left, right) => left.toothId - right.toothId),
    [draft.selectedTeeth]
  );
  const currentStepError = validateCurrentStep();
  const isAdminFlow = detailsBasePath.startsWith("/admin");

  useEffect(() => {
    setPatientOptions((current) => {
      const currentSignature = current
        .map((patient) => `${patient.id}:${patient.fullName}:${patient.birthDate}:${patient.gender}`)
        .join("|");

      return currentSignature === patientsSignature ? current : patients;
    });
  }, [patients, patientsSignature]);

  useEffect(() => {
    if (!message || messageTone !== "success") {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setMessage(null);
    }, 3000);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [message, messageTone]);

  function showErrorMessage(nextMessage: string) {
    setMessageTone("error");
    setMessage(nextMessage);
  }

  function showSuccessMessage(nextMessage: string) {
    setMessageTone("success");
    setMessage(nextMessage);
  }

  useEffect(() => {
    setCurrentExistingFiles((current) => {
      const currentSignature = current
        .map((file) => `${file.id}:${file.originalName}`)
        .join("|");

      return currentSignature === existingFilesSignature ? current : existingFiles;
    });
  }, [existingFiles, existingFilesSignature]);

  function toggleTooth(toothId: number) {
    setDraft((current) => {
      const existing = current.selectedTeeth.find((item) => item.toothId === toothId);

      if (existing) {
        return {
          ...current,
          selectedTeeth: current.selectedTeeth.filter((item) => item.toothId !== toothId)
        };
      }

      return {
        ...current,
        selectedTeeth: [...current.selectedTeeth, { toothId, templateType: "" }]
      };
    });
  }

  function setTemplateType(toothId: number, templateType: string) {
    setDraft((current) => ({
      ...current,
      selectedTeeth: current.selectedTeeth.map((item) =>
        item.toothId === toothId ? { ...item, templateType } : item
      )
    }));
  }

  function applyTemplateToAll(templateType: string) {
    setDraft((current) => ({
      ...current,
      selectedTeeth: current.selectedTeeth.map((item) => ({ ...item, templateType }))
    }));
  }

  function clearSelection() {
    setDraft((current) => ({
      ...current,
      selectedTeeth: []
    }));
  }

  function handleDeleteExistingFile(fileId: string) {
    setDeletingFileId(fileId);

    startDeleteTransition(async () => {
      try {
        const response = await fetch(`/api/files/${fileId}`, {
          method: "DELETE"
        });
        const result = (await response.json()) as { error?: string };

        if (!response.ok) {
          throw new Error(result.error || "Не удалось удалить файл");
        }

        setCurrentExistingFiles((current) => current.filter((file) => file.id !== fileId));
        showSuccessMessage("Файл удалён");
      } catch (deleteError) {
        showErrorMessage(
          deleteError instanceof Error ? deleteError.message : "Не удалось удалить файл"
        );
      } finally {
        setDeletingFileId(null);
      }
    });
  }

  function validateCurrentStep() {
    if (step === 0) {
      if (!draft.clinicId) {
        return "Выберите клинику";
      }

      if (!draft.patientId) {
        return "Выберите пациента";
      }
    }

    if (step === 1) {
      if (draft.selectedTeeth.length === 0) {
        return "Выберите хотя бы один зуб";
      }

      if (draft.selectedTeeth.some((item) => !item.templateType)) {
        return "Назначьте тип шаблона для каждого выбранного зуба";
      }
    }

    if (step === 2 && !draft.implantSystem) {
      return "Выберите имплантационную систему";
    }

    return null;
  }

  function handleNext() {
    const error = validateCurrentStep();
    if (error) {
      setShowStepValidation(true);
      showErrorMessage(error);
      return;
    }

    setShowStepValidation(false);
    setMessage(null);
    setStep((current) => Math.min(current + 1, steps.length - 1));
  }

  function handlePrev() {
    setShowStepValidation(false);
    setMessage(null);
    setStep((current) => Math.max(current - 1, 0));
  }

  function clearDraft() {
    window.localStorage.removeItem(storageKey);
    showSuccessMessage("Черновик очищен");
    setRestored(false);
    setAttachment(null);
    setStep(0);
    setDraft(mode === "create" ? clearedCreateState : initialState);
  }

  function handleSubmit() {
    const error = validateCurrentStep();

    if (error) {
      setShowStepValidation(true);
      showErrorMessage(error);
      return;
    }

    setShowStepValidation(false);
    startTransition(async () => {
      setMessage(null);

      try {
        const formData = new FormData();
        formData.set("payload", JSON.stringify(draft));
        if (targetClientId) {
          formData.set("targetClientId", targetClientId);
        }

        if (attachment) {
          formData.set("attachment", attachment);
        }

        const endpoint = mode === "edit" && orderId ? `/api/orders/${orderId}` : "/api/orders";
        const response = await fetch(endpoint, {
          method: mode === "edit" ? "PATCH" : "POST",
          body: formData
        });

        const result = (await response.json()) as { error?: string; id?: string };

        if (!response.ok || !result.id) {
          throw new Error(result.error || "Не удалось создать заказ");
        }

        window.localStorage.removeItem(storageKey);
        router.push(`${detailsBasePath}/${result.id}`);
      } catch (submitError) {
        showErrorMessage(
          submitError instanceof Error
            ? submitError.message
            : mode === "edit"
              ? "Ошибка обновления заказа"
              : "Ошибка создания заказа"
        );
      }
    });
  }

  return (
    <div className="space-y-6">
      <section className={`${cardClassName} !p-6 sm:!p-7`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            {isAdminFlow ? (
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-rust">
                Админ-режим
              </p>
            ) : null}
            <h2 className="mt-2 font-kharkiv text-[1.8rem] leading-none tracking-[-0.03em] text-ink sm:text-[2rem]">
              {title ?? (mode === "edit" ? "Редактирование заказа" : "Новый заказ")}
            </h2>
            {subtitle ? (
              <p className="mt-2 max-w-3xl text-sm leading-6 text-foreground/58">{subtitle}</p>
            ) : null}
          </div>

          <button
            type="button"
            onClick={clearDraft}
            className="btn-secondary h-11 px-4 py-2"
          >
            Очистить черновик
          </button>
        </div>

        <div className="mt-6 grid gap-3 md:grid-cols-4">
          {steps.map((label, index) => (
            <div
              key={label}
              className={`rounded-[24px] border px-4 py-3.5 text-sm transition ${
                index === step
                  ? "border-primary/10 bg-primary text-primary-foreground shadow-[0_18px_34px_rgba(17,132,110,0.18)]"
                  : index < step
                    ? "border-primary/8 bg-primary/8 text-primary"
                    : "border-foreground/6 bg-secondary/45 text-foreground/52"
              }`}
            >
              <span className="font-semibold">{index + 1}.</span> {label}
            </div>
          ))}
        </div>

        {restored ? (
          <div className="mt-6 rounded-[24px] border border-primary/10 bg-primary/5 px-4 py-4 text-sm text-foreground/64">
            Найден сохранённый черновик. Поля автоматически восстановлены.
          </div>
        ) : null}

        {message ? (
          <div
            className={`mt-6 rounded-[24px] border px-4 py-4 text-sm ${
              messageTone === "success"
                ? "border-primary/16 bg-primary/6 text-primary"
                : "border-rust/20 bg-rust/5 text-rust"
            }`}
          >
            {message}
          </div>
        ) : null}
      </section>

      {step === 0 ? (
        <section className="grid gap-6 xl:grid-cols-2">
          <article className={cardClassName}>
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-[18px] bg-primary/8 text-primary">
                <NotebookPen className="h-5 w-5" />
              </div>
              <div>
                <h3 className={sectionTitleClassName}>Пациент</h3>
                <p className="section-copy">Выберите готовую карточку пациента или добавьте новую через модальное окно.</p>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setPatientModalOpen(true)}
                className="btn-primary h-11 px-4 py-2"
              >
                Добавить пациента
              </button>
            </div>

            <div className="mt-4">
              <SelectField
                name="patientId"
                value={draft.patientId}
                required
                invalid={showStepValidation && !draft.patientId}
                onValueChange={(value) =>
                  setDraft((current) => ({
                    ...current,
                    patientMode: "existing",
                    patientId: value
                  }))
                }
                className={fieldClassName}
                placeholder="Выберите пациента"
                menuWidth={420}
                options={[
                  { value: "", label: "Выберите пациента" },
                  ...patientOptions.map((patient) => ({
                    value: patient.id,
                    label: patient.fullName
                  }))
                ]}
              />
            </div>
          </article>

          <article className={cardClassName}>
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-[18px] bg-primary/8 text-primary">
                <MapPinned className="h-5 w-5" />
              </div>
              <div>
                <h3 className={sectionTitleClassName}>Клиника доставки</h3>
                <p className="section-copy">Укажите адрес доставки для заказа.</p>
              </div>
            </div>
            <div className="mt-4 space-y-4">
              <SelectField
                name="clinicId"
                value={draft.clinicId}
                required
                invalid={showStepValidation && !draft.clinicId}
                onValueChange={(value) =>
                  setDraft((current) => ({ ...current, clinicId: value }))
                }
                className={fieldClassName}
                placeholder="Выберите клинику доставки"
                menuWidth={440}
                options={[
                  { value: "", label: "Выберите клинику доставки" },
                  ...clinics.map((clinic) => ({
                    value: clinic.id,
                    label: clinic.name
                  }))
                ]}
              />
            </div>
          </article>
        </section>
      ) : null}

      {step === 1 ? (
        <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
          <article className={cardClassName}>
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-[18px] bg-primary/8 text-primary">
                <Layers3 className="h-5 w-5" />
              </div>
              <div>
                <h3 className={sectionTitleClassName}>Карта зубов</h3>
                <p className="section-copy">
                  Серый — не выбран, красный — выбран, зелёный — тип шаблона назначен.
                </p>
              </div>
            </div>
            <div className="mt-6">
              <ToothMap selections={selectedTeeth} onToggleTooth={toggleTooth} />
            </div>
          </article>

          <article className={cardClassName}>
            <div className="flex items-center justify-between">
              <h3 className={sectionTitleClassName}>Типы шаблонов</h3>
              <button
                type="button"
                onClick={clearSelection}
                className="btn-danger h-11 px-4 py-2"
              >
                Очистить выбор
              </button>
            </div>

            {selectedTeeth.length > 0 ? (
              <div className="mt-4 space-y-4">
                <SelectField
                  name="templateTypeAll"
                  defaultValue=""
                  onValueChange={(value) => {
                    if (value) {
                      applyTemplateToAll(value);
                    }
                  }}
                  className={fieldClassName}
                  placeholder="Применить тип ко всем выбранным зубам"
                  menuWidth={360}
                  options={[
                    { value: "", label: "Применить тип ко всем выбранным зубам" },
                    ...templateTypes.map((type) => ({
                      value: type,
                      label: type
                    }))
                  ]}
                />

                {selectedTeeth.map((item) => (
                  <div
                    key={item.toothId}
                    className="surface-card-muted !p-4"
                  >
                    <p className="mb-3 text-sm font-medium">Зуб {item.toothId}</p>
                    <SelectField
                      name={`templateType-${item.toothId}`}
                      value={item.templateType}
                      required
                      invalid={!item.templateType}
                      onValueChange={(value) => setTemplateType(item.toothId, value)}
                      className={fieldClassName}
                      placeholder="Выберите тип шаблона"
                      menuWidth={320}
                      options={[
                        { value: "", label: "Выберите тип шаблона" },
                        ...templateTypes.map((type) => ({
                          value: type,
                          label: type
                        }))
                      ]}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-4 rounded-[24px] border border-dashed border-foreground/10 bg-secondary/35 p-6 text-sm text-foreground/56">
                Выберите хотя бы один зуб на схеме.
              </div>
            )}
          </article>
        </section>
      ) : null}

      {step === 2 ? (
        <section className="grid gap-6 xl:grid-cols-2">
          <article className={cardClassName}>
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-[18px] bg-primary/8 text-primary">
                <NotebookPen className="h-5 w-5" />
              </div>
              <div>
                <h3 className={sectionTitleClassName}>Параметры заказа</h3>
                <p className="section-copy">Заполните систему имплантов, артикул, дату операции и клинические примечания.</p>
              </div>
            </div>
            <div className="mt-4 space-y-4">
              <SelectField
                name="implantSystem"
                value={draft.implantSystem}
                required
                invalid={showStepValidation && !draft.implantSystem}
                onValueChange={(value) =>
                  setDraft((current) => ({ ...current, implantSystem: value }))
                }
                className={fieldClassName}
                menuWidth={320}
                options={implantSystems.map((system) => ({
                  value: system,
                  label: system
                }))}
              />
              <Input
                value={draft.implantSku}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, implantSku: event.target.value }))
                }
                placeholder="Артикул импланта"
                className={fieldClassName}
              />
              <Input
                type="date"
                value={draft.surgeryDate}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, surgeryDate: event.target.value }))
                }
                className={fieldClassName}
              />
              <Textarea
                value={draft.notes}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, notes: event.target.value }))
                }
                placeholder="Клинические примечания"
                className="min-h-32 rounded-[22px] border-foreground/8 bg-white text-base shadow-[0_8px_20px_rgba(15,56,53,0.04)] placeholder:text-foreground/40 focus-visible:ring-primary/20"
              />
            </div>
          </article>

          <article className={cardClassName}>
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-[18px] bg-primary/8 text-primary">
                <FileUp className="h-5 w-5" />
              </div>
              <div>
                <h3 className={sectionTitleClassName}>Файлы</h3>
                <p className="section-copy">При необходимости приложите документы к заказу.</p>
              </div>
            </div>
            <p className="mt-2 text-sm text-black/60">
              Файл будет сохранён во внутреннем storage volume контейнера.
            </p>
            <div className="mt-4 space-y-4">
              <label className="surface-card-muted flex cursor-pointer items-center justify-between gap-4 !p-4 transition hover:border-primary/16 hover:bg-primary/5">
                <div>
                  <p className="text-sm font-semibold text-ink">
                    {attachment ? attachment.name : "Выбрать файл"}
                  </p>
                  <p className="mt-1 text-sm text-foreground/56">
                    PDF, сканы, снимки или иные сопроводительные материалы.
                  </p>
                </div>
                <span className="btn-secondary h-11 px-4 py-2">Обзор</span>
                <input
                  type="file"
                  onChange={(event) => setAttachment(event.target.files?.[0] ?? null)}
                  className="hidden"
                />
              </label>
              {attachment ? (
                <p className="text-sm text-black/55">
                  Выбран файл: {attachment.name}
                </p>
              ) : null}

              {currentExistingFiles.length > 0 ? (
                <div className="mt-4 space-y-2">
                  <p className="text-sm font-medium text-black/65">
                    Уже приложенные файлы
                  </p>
                  {currentExistingFiles.map((file) => (
                    <div
                      key={file.id}
                      className="detail-item flex items-center justify-between gap-3"
                    >
                      <a
                        href={`/api/files/${file.id}`}
                        className="flex min-w-0 items-center gap-3 text-sm transition hover:text-primary"
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[rgba(124,183,189,0.14)] text-black/72">
                          <FileText className="h-4 w-4" />
                        </span>
                        <span className="truncate">{file.originalName}</span>
                      </a>
                      {mode === "edit" ? (
                        <ConfirmSubmitButton
                          type="button"
                          confirmMessage="Удалить приложенный файл из заказа?"
                          disabled={isDeletingFile}
                          onClick={() => handleDeleteExistingFile(file.id)}
                          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-foreground/8 bg-white text-foreground/54 transition hover:border-destructive/18 hover:bg-destructive/6 hover:text-destructive disabled:cursor-not-allowed disabled:opacity-50"
                          aria-label={`Удалить файл ${file.originalName}`}
                        >
                          {isDeletingFile && deletingFileId === file.id ? (
                            <LoaderCircle className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </ConfirmSubmitButton>
                      ) : null}
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </article>
        </section>
      ) : null}

      {step === 3 ? (
        <section className="grid gap-6 xl:grid-cols-2">
          <article className={cardClassName}>
            <h3 className={sectionTitleClassName}>Сводка</h3>
            <div className="mt-4 grid gap-3">
              <div className="detail-item">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-black/36">Пациент</p>
                <p className="mt-2 text-sm text-black/68">
                  {patientOptions.find((patient) => patient.id === draft.patientId)?.fullName || "—"}
                </p>
              </div>
              <div className="detail-item">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-black/36">Клиника</p>
                <p className="mt-2 text-sm text-black/68">{clinics.find((clinic) => clinic.id === draft.clinicId)?.name || "—"}</p>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <div className="detail-item">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-black/36">Система</p>
                  <p className="mt-2 text-sm text-black/68">{draft.implantSystem || "—"}</p>
                </div>
                <div className="detail-item">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-black/36">Артикул</p>
                  <p className="mt-2 text-sm text-black/68">{draft.implantSku || "—"}</p>
                </div>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <div className="detail-item">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-black/36">Дата операции</p>
                  <p className="mt-2 text-sm text-black/68">{draft.surgeryDate || "—"}</p>
                </div>
                <div className="detail-item">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-black/36">Файл</p>
                  <p className="mt-2 text-sm text-black/68">{attachment?.name || "Не приложен"}</p>
                </div>
              </div>
              <div className="detail-item">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-black/36">Примечания</p>
                <p className="mt-2 text-sm leading-6 text-black/68">{draft.notes || "—"}</p>
              </div>
            </div>
          </article>

          <article className={cardClassName}>
            <h3 className={sectionTitleClassName}>Выбранные зубы</h3>
            <div className="mt-4 space-y-4">
              <ToothMap selections={selectedTeeth} className="bg-transparent" />
              <div className="grid gap-3 sm:grid-cols-2">
                {selectedTeeth.map((item) => (
                  <div
                    key={item.toothId}
                    className="detail-item text-sm"
                  >
                    <p className="font-medium">Зуб {item.toothId}</p>
                    <p className="mt-1 text-black/60">{item.templateType}</p>
                  </div>
                ))}
              </div>
            </div>
          </article>
        </section>
      ) : null}

      <section className="flex items-center justify-between pt-2">
        <button
          type="button"
          onClick={handlePrev}
          disabled={step === 0 || isPending}
          className="btn-secondary h-12 px-5 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Назад
        </button>

        {step < steps.length - 1 ? (
          <button
            type="button"
            onClick={handleNext}
            disabled={isPending || Boolean(currentStepError)}
            className="btn-primary h-12 px-5 disabled:cursor-not-allowed disabled:opacity-70"
          >
            Далее
          </button>
        ) : (
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isPending || Boolean(currentStepError)}
            className="btn-primary h-12 px-5 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isPending
              ? mode === "edit"
                ? "Сохранение..."
                : "Создание..."
              : mode === "edit"
                ? "Сохранить изменения"
                : "Создать заказ"}
          </button>
        )}
      </section>

      {patientModalOpen ? (
        <CreateOrderPatientModal
          targetClientId={targetClientId}
          onClose={() => setPatientModalOpen(false)}
          onCreated={(patient) => {
            setPatientOptions((current) => [patient, ...current]);
            setDraft((current) => ({
              ...current,
              patientMode: "existing",
              patientId: patient.id,
              newPatient: {
                fullName: "",
                birthDate: "",
                gender: "MALE",
                notes: ""
              }
            }));
            setPatientModalOpen(false);
            setMessage(null);
          }}
        />
      ) : null}
    </div>
  );
}
