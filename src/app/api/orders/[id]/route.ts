import { NextResponse } from "next/server";
import { OrderStatus } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { orderPayloadSchema } from "@/lib/order-schema";
import { saveUploadedFile } from "@/lib/storage";

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const user = await getCurrentUser();

  if (!user || !user.isActive) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const order = await prisma.order.findFirst({
      where: {
        id: params.id,
        tenantId: user.tenantId,
        ...(user.role === "ADMIN" ? {} : { clientId: user.id })
      },
      include: {
        patient: true
      }
    });

    if (!order) {
      return NextResponse.json({ error: "Заказ не найден" }, { status: 404 });
    }

    if (order.status !== OrderStatus.NEW) {
      return NextResponse.json(
        { error: "Редактирование доступно только для новых заказов" },
        { status: 400 }
      );
    }

    const formData = await request.formData();
    const payload = orderPayloadSchema.parse(
      JSON.parse(String(formData.get("payload") ?? "{}"))
    );
    const attachment = formData.get("attachment");

    const clinic = await prisma.clinic.findFirst({
      where: { id: payload.clinicId, clientId: order.clientId }
    });

    if (!clinic) {
      return NextResponse.json({ error: "Клиника не найдена" }, { status: 400 });
    }

    let patientId = payload.patientId;
    const previousWizardData = (order.wizardData ?? {}) as { patientMode?: string };

    if (payload.patientMode === "new") {
      if (!payload.newPatient.fullName || !payload.newPatient.birthDate || !payload.newPatient.gender) {
        return NextResponse.json(
          { error: "Новый пациент заполнен не полностью" },
          { status: 400 }
        );
      }

      if (previousWizardData.patientMode === "new") {
        const usages = await prisma.order.count({
          where: { patientId: order.patientId }
        });

        if (usages <= 1) {
          await prisma.patient.update({
            where: { id: order.patientId },
            data: {
              fullName: payload.newPatient.fullName,
              birthDate: new Date(payload.newPatient.birthDate),
              gender: payload.newPatient.gender,
              notes: payload.newPatient.notes
            }
          });

          patientId = order.patientId;
        } else {
          const patient = await prisma.patient.create({
            data: {
              tenantId: user.tenantId,
              clientId: order.clientId,
              fullName: payload.newPatient.fullName,
              birthDate: new Date(payload.newPatient.birthDate),
              gender: payload.newPatient.gender,
              notes: payload.newPatient.notes
            }
          });

          patientId = patient.id;
        }
      } else {
        const patient = await prisma.patient.create({
          data: {
            tenantId: user.tenantId,
            clientId: order.clientId,
            fullName: payload.newPatient.fullName,
            birthDate: new Date(payload.newPatient.birthDate),
            gender: payload.newPatient.gender,
            notes: payload.newPatient.notes
          }
        });

        patientId = patient.id;
      }
    } else {
      const patient = await prisma.patient.findFirst({
        where: { id: patientId, clientId: order.clientId }
      });

      if (!patient) {
        return NextResponse.json({ error: "Пациент не найден" }, { status: 400 });
      }
    }

    await prisma.order.update({
      where: { id: order.id },
      data: {
        patientId: patientId!,
        clinicId: clinic.id,
        orderType: payload.orderType,
        wizardData: payload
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

    return NextResponse.json({ id: order.id }, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Не удалось обновить заказ"
      },
      { status: 400 }
    );
  }
}
