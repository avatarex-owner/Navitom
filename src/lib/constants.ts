export const APP_NAME = "Medic LK";
export const SESSION_COOKIE = "mediclk_session";

export const orderStatuses = [
  { value: "NEW", label: "Новый" },
  { value: "IN_WORK", label: "Принят в работу" },
  { value: "APPROVED", label: "Согласован" },
  { value: "IN_PRODUCTION", label: "В производстве" },
  { value: "SHIPPED", label: "Отправлен" },
  { value: "CANCELLED", label: "Отменён" }
] as const;

export const userRoles = [
  { value: "CLIENT", label: "Врач" },
  { value: "ADMIN", label: "Администратор" }
] as const;

export const orderTypes = [
  "Навигационный шаблон",
  "Шаблон пилотного сверления",
  "Полный протокол",
  "All-on-X"
];

export const templateTypes = [
  "Full Protocol",
  "Pilot Drilling",
  "Removable",
  "All-on-X"
];

export const implantSystems = [
  "Nobel",
  "Straumann",
  "Osstem",
  "Astra",
  "Dentium",
  "MIS",
  "Другая"
];

export const genderOptions = [
  { value: "MALE", label: "Мужской" },
  { value: "FEMALE", label: "Женский" }
];
