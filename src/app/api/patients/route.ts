import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

const createPatientPayloadSchema = z.object({
  fullName: z.string().min(2, "Введите ФИО пациента"),
  birthDate: z.string().min(1, "Укажите дату рождения"),
  gender: z.enum(["MALE", "FEMALE"]),
  notes: z.string().optional(),
  targetClientId: z.string().uuid().optional()
});

export async function POST(request: Request) {
  const user = await getCurrentUser();

  if (!user || !user.isActive) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const payload = createPatientPayloadSchema.parse(await request.json());

    let clientId = user.id;

    if (user.role === "ADMIN") {
      if (!payload.targetClientId) {
        return NextResponse.json({ error: "Не выбран врач" }, { status: 400 });
      }

      const client = await prisma.user.findFirst({
        where: {
          id: payload.targetClientId,
          tenantId: user.tenantId,
          role: "CLIENT"
        }
      });

      if (!client) {
        return NextResponse.json({ error: "Врач не найден" }, { status: 400 });
      }

      clientId = client.id;
    } else if (user.role !== "CLIENT") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const patient = await prisma.patient.create({
      data: {
        tenantId: user.tenantId,
        clientId,
        fullName: payload.fullName.trim(),
        birthDate: new Date(payload.birthDate),
        gender: payload.gender,
        notes: payload.notes?.trim() || undefined
      }
    });

    return NextResponse.json(
      {
        patient: {
          id: patient.id,
          fullName: patient.fullName,
          birthDate: patient.birthDate.toISOString().slice(0, 10),
          gender: patient.gender,
          notes: patient.notes
        }
      },
      { status: 201 }
    );
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Не удалось создать пациента"
      },
      { status: 400 }
    );
  }
}
