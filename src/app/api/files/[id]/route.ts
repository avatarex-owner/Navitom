import { OrderStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { deleteUploadedFile, readUploadedFile } from "@/lib/storage";

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const user = await getCurrentUser();

  if (!user) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const file = await prisma.orderFile.findUnique({
    where: { id: params.id },
    include: {
      order: true
    }
  });

  if (
    !file ||
    file.order.tenantId !== user.tenantId ||
    (user.role !== "ADMIN" && file.order.clientId !== user.id)
  ) {
    return new NextResponse("Not found", { status: 404 });
  }

  const bytes = await readUploadedFile(file.storagePath);

  return new NextResponse(bytes, {
    headers: {
      "Content-Type": file.mimeType,
      "Content-Disposition": `attachment; filename="${encodeURIComponent(file.originalName)}"`
    }
  });
}

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const file = await prisma.orderFile.findUnique({
    where: { id: params.id },
    include: {
      order: true
    }
  });

  if (
    !file ||
    file.order.tenantId !== user.tenantId ||
    (user.role !== "ADMIN" && file.order.clientId !== user.id)
  ) {
    return NextResponse.json({ error: "Файл не найден" }, { status: 404 });
  }

  if (file.order.status !== OrderStatus.NEW) {
    return NextResponse.json(
      { error: "Удаление файлов доступно только для новых заказов" },
      { status: 400 }
    );
  }

  await prisma.orderFile.delete({
    where: { id: file.id }
  });
  await deleteUploadedFile(file.storagePath);

  return NextResponse.json({ ok: true }, { status: 200 });
}
