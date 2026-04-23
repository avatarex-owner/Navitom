import Link from "next/link";
import { notFound } from "next/navigation";
import { HeaderConfigBridge } from "@/components/layout/header-state";
import { OrderWizard } from "@/components/orders/order-wizard";
import { SelectField } from "@/components/ui/select-field";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export default async function AdminNewOrderPage({
  searchParams
}: {
  searchParams: { clientId?: string; patientId?: string };
}) {
  const admin = await requireUser("ADMIN");

  const clients = await prisma.user.findMany({
    where: { tenantId: admin.tenantId, role: "CLIENT" },
    orderBy: { fullName: "asc" }
  });

  const selectedClientId = searchParams.clientId?.trim();
  const selectedClient = selectedClientId
    ? clients.find((client) => client.id === selectedClientId)
    : null;

  if (selectedClientId && !selectedClient) {
    notFound();
  }

  if (!selectedClient) {
    return (
      <div className="page-stack">
        <HeaderConfigBridge title="Новый заказ" backHref="/admin/orders" />
        <section className="surface-card">
          <h2 className="font-kharkiv text-[2rem] leading-none tracking-[-0.035em] text-ink">
            Новый заказ от имени врача
          </h2>
          <p className="mt-2 text-sm text-black/60">
            Сначала выберите врача, для которого будет создан заказ.
          </p>

          <form className="mt-6 grid gap-4 md:grid-cols-[1fr_auto]">
            <SelectField
              name="clientId"
              defaultValue=""
              className="h-14 rounded-[22px] border-foreground/8 bg-white px-5 text-base shadow-[0_8px_20px_rgba(15,56,53,0.04)]"
              placeholder="Выберите врача"
              menuWidth={420}
              options={[
                { value: "", label: "Выберите врача" },
                ...clients.map((client) => ({
                  value: client.id,
                  label: client.fullName
                }))
              ]}
            />
            <button
              type="submit"
              className="btn-primary h-14 px-6"
            >
              Продолжить
            </button>
          </form>
        </section>
      </div>
    );
  }

  const [patients, clinics] = await Promise.all([
    prisma.patient.findMany({
      where: { clientId: selectedClient.id },
      orderBy: { createdAt: "desc" }
    }),
    prisma.clinic.findMany({
      where: { clientId: selectedClient.id },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }]
    })
  ]);
  const preferredPatientId = searchParams.patientId?.trim();
  const preferredPatient = preferredPatientId
    ? patients.find((patient) => patient.id === preferredPatientId)
    : null;

  return (
    <div className="space-y-5">
      <HeaderConfigBridge title="Новый заказ" backHref="/admin/orders" />
      <section className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2.5">
          <span className="info-pill">Врач: {selectedClient.fullName}</span>
          <span className="info-pill">Пациентов: {patients.length}</span>
          <span className="info-pill">Клиник: {clinics.length}</span>
        </div>
        <Link
          href={`/admin/clients/${selectedClient.id}`}
          className="btn-secondary h-11 px-4 py-2"
        >
          Карточка врача
        </Link>
      </section>
      <OrderWizard
        patients={patients.map((patient) => ({
          id: patient.id,
          fullName: patient.fullName,
          birthDate: patient.birthDate.toISOString().slice(0, 10),
          gender: patient.gender,
          notes: patient.notes
        }))}
        clinics={clinics.map((clinic) => ({
          id: clinic.id,
          name: clinic.name,
          address: clinic.address,
          isDefault: clinic.isDefault
        }))}
        targetClientId={selectedClient.id}
        preferredPatientId={preferredPatient?.id}
        detailsBasePath="/admin/orders"
        title={`Новый заказ для ${selectedClient.fullName}`}
        subtitle="Заказ будет создан администратором, но закреплён за выбранным врачом."
      />
    </div>
  );
}
