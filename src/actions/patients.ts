"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

const patientSchema = z.object({
  patientId: z.string().uuid().optional(),
  clientId: z.string().uuid().optional(),
  fullName: z.string().min(2, "Введите ФИО пациента"),
  birthDate: z.string().min(1, "Укажите дату рождения"),
  gender: z.enum(["MALE", "FEMALE"]),
  notes: z.string().optional()
});

function appendQuery(path: string, key: string, value: string) {
  return `${path}${path.includes("?") ? "&" : "?"}${key}=${encodeURIComponent(value)}`;
}

async function resolveClientId(formData: FormData) {
  const user = await requireUser();

  if (user.role === "ADMIN") {
    const clientId = z.string().uuid().parse(formData.get("clientId"));
    const client = await prisma.user.findFirst({
      where: { id: clientId, tenantId: user.tenantId, role: "CLIENT" }
    });

    if (!client) {
      throw new Error("Врач не найден");
    }

    return { user, clientId };
  }

  return { user, clientId: user.id };
}

export async function createPatientAction(formData: FormData) {
  const { user, clientId } = await resolveClientId(formData);
  const parsed = patientSchema.parse({
    clientId,
    fullName: formData.get("fullName"),
    birthDate: formData.get("birthDate"),
    gender: formData.get("gender"),
    notes: formData.get("notes") || undefined
  });

  await prisma.patient.create({
    data: {
      tenantId: user.tenantId,
      clientId,
      fullName: parsed.fullName,
      birthDate: new Date(parsed.birthDate),
      gender: parsed.gender,
      notes: parsed.notes
    }
  });

  revalidatePath("/patients");
  redirect("/patients?notice=patient-created");
}

export async function updatePatientAction(formData: FormData) {
  const { user, clientId } = await resolveClientId(formData);
  const parsed = patientSchema.extend({
    patientId: z.string().uuid(),
    returnPath: z.string().min(1).optional()
  }).parse({
    patientId: formData.get("patientId"),
    clientId,
    fullName: formData.get("fullName"),
    birthDate: formData.get("birthDate"),
    gender: formData.get("gender"),
    notes: formData.get("notes") || undefined,
    returnPath: formData.get("returnPath") || "/patients"
  });

  const patient = await prisma.patient.findFirst({
    where: {
      id: parsed.patientId,
      tenantId: user.tenantId,
      ...(user.role === "ADMIN" ? {} : { clientId: user.id })
    }
  });

  if (!patient) {
    throw new Error("Patient not found");
  }

  await prisma.patient.update({
    where: { id: parsed.patientId },
    data: {
      clientId,
      fullName: parsed.fullName,
      birthDate: new Date(parsed.birthDate),
      gender: parsed.gender,
      notes: parsed.notes
    }
  });

  revalidatePath("/patients");
  revalidatePath(`/patients/${parsed.patientId}`);
  redirect(appendQuery(parsed.returnPath ?? "/patients", "notice", "patient-updated"));
}

export async function deletePatientAction(formData: FormData) {
  const user = await requireUser();
  const parsed = z.object({
    patientId: z.string().uuid(),
    returnPath: z.string().min(1).default("/patients")
  }).parse({
    patientId: formData.get("patientId"),
    returnPath: formData.get("returnPath") || "/patients"
  });

  const patient = await prisma.patient.findFirst({
    where: {
      id: parsed.patientId,
      tenantId: user.tenantId,
      ...(user.role === "ADMIN" ? {} : { clientId: user.id })
    }
  });

  if (!patient) {
    throw new Error("Patient not found");
  }

  const ordersCount = await prisma.order.count({
    where: { patientId: parsed.patientId }
  });

  if (ordersCount > 0) {
    redirect(`${parsed.returnPath}${parsed.returnPath.includes("?") ? "&" : "?"}error=patient-in-use`);
  }

  await prisma.patient.delete({
    where: { id: parsed.patientId }
  });

  revalidatePath("/patients");
  redirect("/patients?notice=patient-deleted");
}
