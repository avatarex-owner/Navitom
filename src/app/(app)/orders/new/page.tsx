import { HeaderConfigBridge } from "@/components/layout/header-state";
import { OrderWizard } from "@/components/orders/order-wizard";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export default async function NewOrderPage({
  searchParams
}: {
  searchParams: { patientId?: string };
}) {
  const user = await requireUser("CLIENT");
  const preferredPatientId = searchParams.patientId?.trim();

  const [patients, clinics] = await Promise.all([
    prisma.patient.findMany({
      where: { clientId: user.id },
      orderBy: { createdAt: "desc" }
    }),
    prisma.clinic.findMany({
      where: { clientId: user.id },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }]
    })
  ]);
  const preferredPatient = preferredPatientId
    ? patients.find((patient) => patient.id === preferredPatientId)
    : null;

  return (
    <>
      <HeaderConfigBridge title="Новый заказ" backHref="/orders" />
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
        preferredPatientId={preferredPatient?.id}
      />
    </>
  );
}
