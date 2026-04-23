"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { OrderStatus } from "@prisma/client";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

const statusSchema = z.object({
  orderId: z.string().uuid(),
  nextStatus: z.nativeEnum(OrderStatus),
  comment: z.string().min(3, "Комментарий обязателен")
});

export async function changeOrderStatusAction(formData: FormData) {
  const user = await requireUser();
  const parsed = statusSchema.parse({
    orderId: formData.get("orderId"),
    nextStatus: formData.get("nextStatus"),
    comment: formData.get("comment")
  });

  const order = await prisma.order.findFirst({
    where: {
      id: parsed.orderId,
      tenantId: user.tenantId,
      ...(user.role === "ADMIN" ? {} : { clientId: user.id })
    }
  });

  if (!order) {
    throw new Error("Order not found");
  }

  if (user.role === "CLIENT") {
    if (order.status !== "NEW" || parsed.nextStatus !== "CANCELLED") {
      throw new Error("Врач может отменить только новый заказ");
    }
  } else if (order.status === parsed.nextStatus) {
    throw new Error("Заказ уже находится в этом статусе");
  }

  await prisma.$transaction(async (tx) => {
    await tx.order.update({
      where: { id: order.id },
      data: { status: parsed.nextStatus }
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId: order.id,
        fromStatus: order.status,
        toStatus: parsed.nextStatus,
        comment: parsed.comment,
        changedById: user.id
      }
    });
  });

  const basePath = user.role === "ADMIN" ? `/admin/orders/${order.id}` : `/orders/${order.id}`;

  revalidatePath(basePath);
  revalidatePath(user.role === "ADMIN" ? "/admin/orders" : "/orders");
}
