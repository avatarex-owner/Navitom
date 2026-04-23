import { notFound, redirect } from "next/navigation";
import { OrderStatus } from "@prisma/client";
import { HeaderConfigBridge } from "@/components/layout/header-state";
import { OrderWizard } from "@/components/orders/order-wizard";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import type { OrderDraft } from "@/lib/order-draft";

export default async function AdminEditOrderPage({
  params
}: {
  params: { id: string };
}) {
  const admin = await requireUser("ADMIN");
  const order = await prisma.order.findFirst({
    where: { id: params.id, tenantId: admin.tenantId },
    include: {
      patient: true,
      client: true,
      files: {
        orderBy: { createdAt: "desc" }
      }
    }
  });

  if (!order) {
    notFound();
  }

  if (order.status !== OrderStatus.NEW) {
    redirect(`/admin/orders/${order.id}`);
  }

  const [patients, clinics] = await Promise.all([
    prisma.patient.findMany({
      where: { clientId: order.clientId },
      orderBy: { createdAt: "desc" }
    }),
    prisma.clinic.findMany({
      where: { clientId: order.clientId },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }]
    })
  ]);

  const wizardData = (order.wizardData ?? {}) as {
    patientMode?: "existing" | "new";
    patientId?: string;
    newPatient?: {
      fullName?: string;
      birthDate?: string;
      gender?: "MALE" | "FEMALE";
      notes?: string;
    };
    clinicId?: string;
    selectedTeeth?: Array<{ toothId: number; templateType?: string | null }>;
    implantSystem?: string;
    implantSku?: string;
    surgeryDate?: string;
    notes?: string;
  };

  const initialDraft: OrderDraft = {
    patientMode: wizardData.patientMode === "new" ? "new" : "existing",
    patientId: wizardData.patientId ?? order.patientId,
    newPatient: {
      fullName: wizardData.newPatient?.fullName ?? order.patient.fullName,
      birthDate:
        wizardData.newPatient?.birthDate ??
        order.patient.birthDate.toISOString().slice(0, 10),
      gender: wizardData.newPatient?.gender ?? order.patient.gender,
      notes: wizardData.newPatient?.notes ?? order.patient.notes ?? ""
    },
    clinicId: wizardData.clinicId ?? order.clinicId,
    orderType: order.orderType,
    selectedTeeth: (wizardData.selectedTeeth ?? []).map((item) => ({
      toothId: item.toothId,
      templateType: item.templateType ?? ""
    })),
    implantSystem: wizardData.implantSystem ?? "",
    implantSku: wizardData.implantSku ?? "",
    surgeryDate: wizardData.surgeryDate ?? "",
    notes: wizardData.notes ?? ""
  };

  return (
    <>
      <HeaderConfigBridge
        title={order.orderNumber}
        backHref={`/admin/orders/${order.id}`}
      />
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
        initialDraft={initialDraft}
        mode="edit"
        orderId={order.id}
        existingFiles={order.files.map((file) => ({
          id: file.id,
          originalName: file.originalName
        }))}
        targetClientId={order.clientId}
        detailsBasePath="/admin/orders"
        title="Редактирование заказа"
      />
    </>
  );
}
