"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

const profileSchema = z.object({
  fullName: z.string().min(2, "Введите ФИО"),
  email: z.string().email("Введите корректный email"),
  phone: z.string().optional()
});

const clinicSchema = z.object({
  clinicId: z.string().uuid().optional(),
  name: z.string().min(2, "Введите название клиники"),
  address: z.string().min(5, "Введите адрес"),
  phone: z.string().optional(),
  isDefault: z.boolean().default(false),
  returnPath: z.string().min(1).optional()
});

function appendQuery(path: string, key: string, value: string) {
  return `${path}${path.includes("?") ? "&" : "?"}${key}=${encodeURIComponent(value)}`;
}

export async function updateProfileAction(formData: FormData) {
  const user = await requireUser("CLIENT");
  const parsed = profileSchema.parse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    phone: formData.get("phone") || undefined
  });

  const existingUser = await prisma.user.findUnique({
    where: { email: parsed.email.toLowerCase().trim() }
  });

  if (existingUser && existingUser.id !== user.id) {
    redirect("/profile?error=email-taken");
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      fullName: parsed.fullName,
      email: parsed.email.toLowerCase().trim(),
      phone: parsed.phone
    }
  });

  revalidatePath("/profile");
  redirect("/profile?notice=profile-saved");
}

export async function createClinicAction(formData: FormData) {
  const user = await requireUser("CLIENT");
  const parsed = clinicSchema.parse({
    name: formData.get("name"),
    address: formData.get("address"),
    phone: formData.get("phone") || undefined,
    isDefault: formData.get("isDefault") === "on",
    returnPath: formData.get("returnPath") || "/profile"
  });

  await prisma.$transaction(async (tx) => {
    if (parsed.isDefault) {
      await tx.clinic.updateMany({
        where: { clientId: user.id },
        data: { isDefault: false }
      });
    }

    await tx.clinic.create({
      data: {
        tenantId: user.tenantId,
        clientId: user.id,
        name: parsed.name,
        address: parsed.address,
        phone: parsed.phone,
        isDefault: parsed.isDefault
      }
    });
  });

  revalidatePath("/profile");
  redirect(appendQuery(parsed.returnPath ?? "/profile", "notice", "clinic-created"));
}

export async function updateClinicAction(formData: FormData) {
  const user = await requireUser("CLIENT");
  const parsed = clinicSchema.extend({
    clinicId: z.string().uuid()
  }).parse({
    clinicId: formData.get("clinicId"),
    name: formData.get("name"),
    address: formData.get("address"),
    phone: formData.get("phone") || undefined,
    isDefault: formData.get("isDefault") === "on",
    returnPath: formData.get("returnPath") || "/profile"
  });

  const clinic = await prisma.clinic.findFirst({
    where: { id: parsed.clinicId, clientId: user.id }
  });

  if (!clinic) {
    throw new Error("Clinic not found");
  }

  await prisma.$transaction(async (tx) => {
    if (parsed.isDefault) {
      await tx.clinic.updateMany({
        where: { clientId: user.id },
        data: { isDefault: false }
      });
    }

    await tx.clinic.update({
      where: { id: parsed.clinicId },
      data: {
        name: parsed.name,
        address: parsed.address,
        phone: parsed.phone,
        isDefault: parsed.isDefault
      }
    });
  });

  revalidatePath("/profile");
  redirect(appendQuery(parsed.returnPath ?? "/profile", "notice", "clinic-updated"));
}

export async function setDefaultClinicAction(formData: FormData) {
  const user = await requireUser("CLIENT");
  const clinicId = z.string().uuid().parse(formData.get("clinicId"));

  const clinic = await prisma.clinic.findFirst({
    where: { id: clinicId, clientId: user.id }
  });

  if (!clinic) {
    throw new Error("Clinic not found");
  }

  await prisma.$transaction(async (tx) => {
    await tx.clinic.updateMany({
      where: { clientId: user.id },
      data: { isDefault: false }
    });

    await tx.clinic.update({
      where: { id: clinicId },
      data: { isDefault: true }
    });
  });

  revalidatePath("/profile");
  redirect("/profile?notice=clinic-default");
}

export async function deleteClinicAction(formData: FormData) {
  const user = await requireUser("CLIENT");
  const parsed = z.object({
    clinicId: z.string().uuid(),
    returnPath: z.string().min(1).default("/profile")
  }).parse({
    clinicId: formData.get("clinicId"),
    returnPath: formData.get("returnPath") || "/profile"
  });

  const clinic = await prisma.clinic.findFirst({
    where: { id: parsed.clinicId, clientId: user.id }
  });

  if (!clinic) {
    throw new Error("Clinic not found");
  }

  const ordersCount = await prisma.order.count({
    where: { clinicId: parsed.clinicId }
  });

  if (ordersCount > 0) {
    redirect(appendQuery(parsed.returnPath, "error", "clinic-in-use"));
  }

  await prisma.clinic.delete({
    where: { id: parsed.clinicId }
  });

  revalidatePath("/profile");
  redirect(appendQuery(parsed.returnPath, "notice", "clinic-deleted"));
}
