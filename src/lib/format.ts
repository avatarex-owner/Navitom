import { Gender, OrderStatus, UserRole } from "@prisma/client";

export function formatDate(value: Date | string | null | undefined) {
  if (!value) {
    return "—";
  }

  const date = typeof value === "string" ? new Date(value) : value;

  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  }).format(date);
}

export function formatDateTime(value: Date | string | null | undefined) {
  if (!value) {
    return "—";
  }

  const date = typeof value === "string" ? new Date(value) : value;

  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(date);
}

export function orderStatusLabel(status: OrderStatus) {
  switch (status) {
    case "NEW":
      return "Новый";
    case "IN_WORK":
      return "Принят в работу";
    case "APPROVED":
      return "Согласован";
    case "IN_PRODUCTION":
      return "В производстве";
    case "SHIPPED":
      return "Отправлен";
    case "CANCELLED":
      return "Отменён";
  }
}

export function roleLabel(role: UserRole) {
  return role === "ADMIN" ? "Администратор" : "Врач";
}

export function genderLabel(gender: Gender) {
  return gender === "MALE" ? "Мужской" : "Женский";
}
