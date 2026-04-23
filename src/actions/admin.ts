"use server";

import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { buildAppUrl } from "@/lib/app-url";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { sendInviteEmail } from "@/lib/email";

const createClientSchema = z.object({
  fullName: z.string().min(2, "Введите ФИО"),
  email: z.string().email("Введите корректный email"),
  phone: z.string().optional()
});

const updateClientSchema = z.object({
  clientId: z.string().uuid(),
  fullName: z.string().min(2, "Введите ФИО"),
  email: z.string().email("Введите корректный email"),
  phone: z.string().optional()
});

const passwordSchema = z
  .object({
    password: z.string().min(8, "Минимальная длина пароля — 8 символов"),
    confirmPassword: z.string().min(8, "Минимальная длина пароля — 8 символов")
  })
  .refine(({ password, confirmPassword }) => password === confirmPassword, {
    message: "Пароли должны совпадать",
    path: ["confirmPassword"]
  });

const clinicSchema = z.object({
  clientId: z.string().uuid(),
  clinicId: z.string().uuid().optional(),
  name: z.string().min(2, "Введите название клиники"),
  address: z.string().min(5, "Введите адрес"),
  phone: z.string().optional(),
  isDefault: z.boolean().default(false),
  returnPath: z.string().min(1)
});

export async function createClientInviteAction(formData: FormData) {
  const admin = await requireUser("ADMIN");
  const parsed = createClientSchema.parse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    phone: formData.get("phone") || undefined
  });

  const inviteToken = randomBytes(24).toString("hex");
  const existingUser = await prisma.user.findUnique({
    where: { email: parsed.email.toLowerCase().trim() }
  });

  if (existingUser) {
    redirect("/admin/clients?error=email-taken");
  }

  const client = await prisma.user.create({
    data: {
      tenantId: admin.tenantId,
      email: parsed.email.toLowerCase().trim(),
      role: "CLIENT",
      fullName: parsed.fullName,
      phone: parsed.phone,
      isActive: true,
      inviteToken,
      inviteExpiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7)
    }
  });

  revalidatePath("/admin/clients");

  const inviteUrl = buildAppUrl(`/invite/${inviteToken}`);
  const result = await sendInviteEmail({
    email: client.email,
    fullName: client.fullName,
    inviteUrl
  });

  if (result.sent) {
    redirect(`/admin/clients?notice=invite-sent&email=${encodeURIComponent(client.email)}`);
  }

  redirect(
    `/admin/clients?notice=invite-local-link&email=${encodeURIComponent(
      client.email
    )}&link=${encodeURIComponent(inviteUrl)}`
  );
}

export async function updateClientAction(formData: FormData) {
  const admin = await requireUser("ADMIN");
  const parsed = updateClientSchema.parse({
    clientId: formData.get("clientId"),
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    phone: formData.get("phone") || undefined
  });

  const client = await prisma.user.findFirst({
    where: {
      id: parsed.clientId,
      tenantId: admin.tenantId,
      role: "CLIENT"
    }
  });

  if (!client) {
    throw new Error("Client not found");
  }

  const normalizedEmail = parsed.email.toLowerCase().trim();
  const existingUser = await prisma.user.findUnique({
    where: { email: normalizedEmail }
  });

  if (existingUser && existingUser.id !== client.id) {
    redirect(`/admin/clients/${parsed.clientId}?error=email-taken`);
  }

  await prisma.user.update({
    where: { id: parsed.clientId },
    data: {
      fullName: parsed.fullName,
      email: normalizedEmail,
      phone: parsed.phone
    }
  });

  revalidatePath("/admin/clients");
  revalidatePath(`/admin/clients/${parsed.clientId}`);
  redirect(`/admin/clients/${parsed.clientId}?notice=client-updated`);
}

export async function toggleClientActiveAction(formData: FormData) {
  const admin = await requireUser("ADMIN");
  const clientId = z.string().uuid().parse(formData.get("clientId"));

  const client = await prisma.user.findFirst({
    where: {
      id: clientId,
      tenantId: admin.tenantId,
      role: "CLIENT"
    }
  });

  if (!client) {
    throw new Error("Client not found");
  }

  await prisma.user.update({
    where: { id: clientId },
    data: {
      isActive: !client.isActive
    }
  });

  revalidatePath("/admin/clients");
  revalidatePath(`/admin/clients/${clientId}`);
}

export async function deleteClientAction(formData: FormData) {
  const admin = await requireUser("ADMIN");
  const parsed = z.object({
    clientId: z.string().uuid(),
    returnPath: z.string().min(1).default("/admin/clients")
  }).parse({
    clientId: formData.get("clientId"),
    returnPath: formData.get("returnPath") || "/admin/clients"
  });

  const client = await prisma.user.findFirst({
    where: {
      id: parsed.clientId,
      tenantId: admin.tenantId,
      role: "CLIENT"
    }
  });

  if (!client) {
    throw new Error("Client not found");
  }

  const ordersCount = await prisma.order.count({
    where: {
      tenantId: admin.tenantId,
      clientId: parsed.clientId
    }
  });

  if (ordersCount > 0) {
    redirect(`${parsed.returnPath}${parsed.returnPath.includes("?") ? "&" : "?"}error=client-in-use`);
  }

  await prisma.user.delete({
    where: { id: parsed.clientId }
  });

  revalidatePath("/admin/clients");
  revalidatePath(`/admin/clients/${parsed.clientId}`);
  redirect("/admin/clients?notice=client-deleted");
}

export async function acceptInviteAction(token: string, formData: FormData) {
  const parsed = passwordSchema.safeParse({
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword")
  });

  if (!parsed.success) {
    redirect(`/invite/${token}?error=validation`);
  }

  const user = await prisma.user.findFirst({
    where: {
      inviteToken: token,
      inviteExpiresAt: { gt: new Date() }
    }
  });

  if (!user) {
    throw new Error("Ссылка приглашения недействительна или истекла");
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash,
      inviteToken: null,
      inviteExpiresAt: null
    }
  });

  redirect("/login");
}

async function getAdminClient(adminId: string, tenantId: string, clientId: string) {
  const client = await prisma.user.findFirst({
    where: {
      id: clientId,
      tenantId,
      role: "CLIENT"
    }
  });

  if (!client) {
    throw new Error("Client not found");
  }

  if (client.id === adminId) {
    throw new Error("Invalid client");
  }

  return client;
}

export async function createClientClinicAction(formData: FormData) {
  const admin = await requireUser("ADMIN");
  const parsed = clinicSchema.parse({
    clientId: formData.get("clientId"),
    name: formData.get("name"),
    address: formData.get("address"),
    phone: formData.get("phone") || undefined,
    isDefault: formData.get("isDefault") === "on",
    returnPath: formData.get("returnPath")
  });

  await getAdminClient(admin.id, admin.tenantId, parsed.clientId);

  await prisma.$transaction(async (tx) => {
    if (parsed.isDefault) {
      await tx.clinic.updateMany({
        where: { clientId: parsed.clientId },
        data: { isDefault: false }
      });
    }

    await tx.clinic.create({
      data: {
        tenantId: admin.tenantId,
        clientId: parsed.clientId,
        name: parsed.name,
        address: parsed.address,
        phone: parsed.phone,
        isDefault: parsed.isDefault
      }
    });
  });

  revalidatePath(parsed.returnPath);
  redirect(`${parsed.returnPath}?notice=clinic-created`);
}

export async function updateClientClinicAction(formData: FormData) {
  const admin = await requireUser("ADMIN");
  const parsed = clinicSchema.extend({
    clinicId: z.string().uuid()
  }).parse({
    clientId: formData.get("clientId"),
    clinicId: formData.get("clinicId"),
    name: formData.get("name"),
    address: formData.get("address"),
    phone: formData.get("phone") || undefined,
    isDefault: formData.get("isDefault") === "on",
    returnPath: formData.get("returnPath")
  });

  await getAdminClient(admin.id, admin.tenantId, parsed.clientId);

  const clinic = await prisma.clinic.findFirst({
    where: {
      id: parsed.clinicId,
      clientId: parsed.clientId,
      tenantId: admin.tenantId
    }
  });

  if (!clinic) {
    throw new Error("Clinic not found");
  }

  await prisma.$transaction(async (tx) => {
    if (parsed.isDefault) {
      await tx.clinic.updateMany({
        where: { clientId: parsed.clientId },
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

  revalidatePath(parsed.returnPath);
  redirect(`${parsed.returnPath}?notice=clinic-updated`);
}

export async function setClientDefaultClinicAction(formData: FormData) {
  const admin = await requireUser("ADMIN");
  const parsed = z.object({
    clientId: z.string().uuid(),
    clinicId: z.string().uuid(),
    returnPath: z.string().min(1)
  }).parse({
    clientId: formData.get("clientId"),
    clinicId: formData.get("clinicId"),
    returnPath: formData.get("returnPath")
  });

  await getAdminClient(admin.id, admin.tenantId, parsed.clientId);

  const clinic = await prisma.clinic.findFirst({
    where: {
      id: parsed.clinicId,
      clientId: parsed.clientId,
      tenantId: admin.tenantId
    }
  });

  if (!clinic) {
    throw new Error("Clinic not found");
  }

  await prisma.$transaction(async (tx) => {
    await tx.clinic.updateMany({
      where: { clientId: parsed.clientId },
      data: { isDefault: false }
    });

    await tx.clinic.update({
      where: { id: parsed.clinicId },
      data: { isDefault: true }
    });
  });

  revalidatePath(parsed.returnPath);
  redirect(`${parsed.returnPath}?notice=clinic-default`);
}

export async function deleteClientClinicAction(formData: FormData) {
  const admin = await requireUser("ADMIN");
  const parsed = z.object({
    clientId: z.string().uuid(),
    clinicId: z.string().uuid(),
    returnPath: z.string().min(1)
  }).parse({
    clientId: formData.get("clientId"),
    clinicId: formData.get("clinicId"),
    returnPath: formData.get("returnPath")
  });

  await getAdminClient(admin.id, admin.tenantId, parsed.clientId);

  const clinic = await prisma.clinic.findFirst({
    where: {
      id: parsed.clinicId,
      clientId: parsed.clientId,
      tenantId: admin.tenantId
    }
  });

  if (!clinic) {
    throw new Error("Clinic not found");
  }

  const ordersCount = await prisma.order.count({
    where: { clinicId: parsed.clinicId }
  });

  if (ordersCount > 0) {
    redirect(`${parsed.returnPath}?error=clinic-in-use`);
  }

  await prisma.clinic.delete({
    where: { id: parsed.clinicId }
  });

  revalidatePath(parsed.returnPath);
  redirect(`${parsed.returnPath}?notice=clinic-deleted`);
}
