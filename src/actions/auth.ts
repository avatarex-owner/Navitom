"use server";

import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { UserRole } from "@prisma/client";
import { z } from "zod";
import {
  authenticateByPassword,
  clearSessionCookie,
  setSessionCookie
} from "@/lib/auth";
import { buildAppUrl } from "@/lib/app-url";
import { prisma } from "@/lib/db";
import { sendResetPasswordEmail } from "@/lib/email";

const loginSchema = z.object({
  email: z.string().email("Введите корректный email"),
  password: z.string().min(8, "Пароль должен содержать минимум 8 символов")
});

const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, "Введите ФИО"),
    email: z.string().email("Введите корректный email"),
    phone: z
      .string()
      .trim()
      .optional()
      .transform((value) => value ?? ""),
    password: z.string().min(8, "Пароль должен содержать минимум 8 символов"),
    confirmPassword: z.string().min(8, "Подтвердите пароль")
  })
  .refine((value) => value.password === value.confirmPassword, {
    message: "Пароли не совпадают",
    path: ["confirmPassword"]
  });

const forgotPasswordSchema = z.object({
  email: z.string().email("Введите корректный email")
});

const resetPasswordSchema = z
  .object({
    password: z.string().min(8, "Пароль должен содержать минимум 8 символов"),
    confirmPassword: z.string().min(8, "Подтвердите пароль")
  })
  .refine((value) => value.password === value.confirmPassword, {
    message: "Пароли не совпадают",
    path: ["confirmPassword"]
  });

export async function loginAction(formData: FormData) {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password")
  });

  if (!parsed.success) {
    redirect("/login?error=validation");
  }

  const user = await authenticateByPassword(parsed.data.email, parsed.data.password);

  if (!user) {
    redirect("/login?error=auth");
  }

  await setSessionCookie({
    userId: user.id,
    tenantId: user.tenantId,
    role: user.role
  });

  redirect(user.role === "ADMIN" ? "/admin/clients" : "/dashboard");
}

export async function registerAction(formData: FormData) {
  const parsed = registerSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword")
  });

  if (!parsed.success) {
    redirect("/login?mode=register&register=validation");
  }

  const email = parsed.data.email.toLowerCase().trim();
  const existingUser = await prisma.user.findUnique({
    where: { email }
  });

  if (existingUser) {
    redirect("/login?mode=register&register=email-taken");
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  const user = await prisma.user.create({
    data: {
      tenantId:
        process.env.DEFAULT_TENANT_ID ?? "11111111-1111-1111-1111-111111111111",
      email,
      role: UserRole.CLIENT,
      fullName: parsed.data.fullName.trim(),
      phone: parsed.data.phone.trim() || null,
      isActive: true,
      passwordHash
    }
  });

  await setSessionCookie({
    userId: user.id,
    tenantId: user.tenantId,
    role: user.role
  });

  redirect("/dashboard");
}

export async function logoutAction() {
  clearSessionCookie();
  redirect("/login");
}

export async function requestPasswordResetAction(formData: FormData) {
  const parsed = forgotPasswordSchema.safeParse({
    email: formData.get("email")
  });

  if (!parsed.success) {
    redirect("/forgot-password?error=validation");
  }

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email.toLowerCase().trim() }
  });

  if (!user || !user.isActive) {
    redirect("/forgot-password?notice=sent");
  }

  const resetToken = randomBytes(24).toString("hex");
  const resetUrl = buildAppUrl(`/reset-password/${resetToken}`);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      resetToken,
      resetExpiresAt: new Date(Date.now() + 1000 * 60 * 60)
    }
  });

  const result = await sendResetPasswordEmail({
    email: user.email,
    fullName: user.fullName,
    resetUrl
  });

  if (result.sent) {
    redirect("/forgot-password?notice=sent");
  }

  redirect(`/forgot-password?notice=local-link&link=${encodeURIComponent(resetUrl)}`);
}

export async function completeResetPasswordAction(token: string, formData: FormData) {
  const parsed = resetPasswordSchema.safeParse({
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword")
  });

  if (!parsed.success) {
    redirect(`/reset-password/${token}?error=validation`);
  }

  const user = await prisma.user.findFirst({
    where: {
      resetToken: token,
      resetExpiresAt: { gt: new Date() }
    }
  });

  if (!user) {
    redirect(`/reset-password/${token}?error=token`);
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash,
      resetToken: null,
      resetExpiresAt: null
    }
  });

  redirect("/login?reset=success");
}
