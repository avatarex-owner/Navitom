import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { orderPayloadSchema } from "@/lib/order-schema";
import { saveUploadedFile } from "@/lib/storage";

export async function POST(request: Request) {
  const user = await getCurrentUser();

  if (!user || !user.isActive) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const payload = orderPayloadSchema.parse(
      JSON.parse(String(formData.get("payload") ?? "{}"))
    );
    const attachment = formData.get("attachment");
    const requestedClientId = String(formData.get("targetClientId") ?? "");

    let targetClientId = user.id;

    if (user.role === "ADMIN") {
      if (!requestedClientId) {
        return NextResponse.json({ error: "Не выбран врач" }, { status: 400 });
      }

      const targetClient = await prisma.user.findFirst({
        where: {
          id: requestedClientId,
          tenantId: user.tenantId,
          role: "CLIENT"
        }
      });

      if (!targetClient) {
        return NextResponse.json({ error: "Врач не найден" }, { status: 400 });
      }

      targetClientId = targetClient.id;
    } else if (user.role !== "CLIENT") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const clinic = await prisma.clinic.findFirst({
      where: { id: payload.clinicId, clientId: targetClientId }
    });

    if (!clinic) {
      return NextResponse.json({ error: "Клиника не найдена" }, { status: 400 });
    }

    let patientId = payload.patientId;

    if (payload.patientMode === "new") {
      if (!payload.newPatient.fullName || !payload.newPatient.birthDate || !payload.newPatient.gender) {
        return NextResponse.json(
          { error: "Новый пациент заполнен не полностью" },
          { status: 400 }
        );
      }

      const patient = await prisma.patient.create({
        data: {
          tenantId: user.tenantId,
          clientId: targetClientId,
          fullName: payload.newPatient.fullName,
          birthDate: new Date(payload.newPatient.birthDate),
          gender: payload.newPatient.gender,
          notes: payload.newPatient.notes
        }
      });

      patientId = patient.id;
    } else {
      const patient = await prisma.patient.findFirst({
        where: { id: patientId, clientId: targetClientId }
      });

      if (!patient) {
        return NextResponse.json({ error: "Пациент не найден" }, { status: 400 });
      }
    }

    const count = await prisma.order.count({
      where: { tenantId: user.tenantId }
    });

    const orderNumber = `ORD-${String(count + 1).padStart(4, "0")}`;

    const order = await prisma.order.create({
      data: {
        tenantId: user.tenantId,
        clientId: targetClientId,
        patientId: patientId!,
        clinicId: clinic.id,
        orderNumber,
        orderType: payload.orderType,
        wizardData: payload
      }
    });

    await prisma.orderStatusHistory.create({
      data: {
        orderId: order.id,
        fromStatus: null,
        toStatus: "NEW",
        comment: user.role === "ADMIN" ? "Заказ создан администратором" : "Заказ создан врачом",
        changedById: user.id
      }
    });

    if (attachment instanceof File && attachment.size > 0) {
      const uploadedFile = await saveUploadedFile(attachment);

      await prisma.orderFile.create({
        data: {
          orderId: order.id,
          originalName: uploadedFile.originalName,
          fileName: uploadedFile.fileName,
          mimeType: uploadedFile.mimeType,
          sizeBytes: uploadedFile.sizeBytes,
          storagePath: uploadedFile.storagePath
        }
      });
    }

    return NextResponse.json({ id: order.id }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Не удалось создать заказ"
      },
      { status: 400 }
    );
  }
}
