import bcrypt from "bcryptjs";
import { PrismaClient, Gender, OrderStatus, UserRole } from "@prisma/client";

const prisma = new PrismaClient();

const tenantId =
  process.env.DEFAULT_TENANT_ID ?? "11111111-1111-1111-1111-111111111111";

async function ensureUser(params: {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
  role: UserRole;
}) {
  const passwordHash = await bcrypt.hash(params.password, 10);

  return prisma.user.upsert({
    where: { email: params.email },
    update: {
      fullName: params.fullName,
      phone: params.phone,
      role: params.role,
      isActive: true,
      passwordHash,
      tenantId
    },
    create: {
      tenantId,
      email: params.email,
      role: params.role,
      fullName: params.fullName,
      phone: params.phone,
      isActive: true,
      passwordHash
    }
  });
}

async function main() {
  const admin = await ensureUser({
    email: process.env.SEED_ADMIN_EMAIL ?? "admin@example.com",
    password: process.env.SEED_ADMIN_PASSWORD ?? "ChangeMe123!",
    fullName: "Системный администратор",
    role: UserRole.ADMIN,
    phone: "+7 (900) 000-00-01"
  });

  const client = await ensureUser({
    email: process.env.SEED_CLIENT_EMAIL ?? "doctor@example.com",
    password: process.env.SEED_CLIENT_PASSWORD ?? "ChangeMe123!",
    fullName: "Д-р Илья Морозов",
    role: UserRole.CLIENT,
    phone: "+7 (900) 000-00-02"
  });

  const secondClient = await ensureUser({
    email: "doctor2@example.com",
    password: "ChangeMe123!",
    fullName: "Д-р Анна Воронова",
    role: UserRole.CLIENT,
    phone: "+7 (900) 000-00-03"
  });

  const clinic = await prisma.clinic.upsert({
    where: { id: "22222222-2222-2222-2222-222222222222" },
    update: {
      name: "Клиника Морозова",
      address: "Москва, ул. Лабораторная, 1",
      phone: "+7 (495) 000-00-00",
      isDefault: true
    },
    create: {
      id: "22222222-2222-2222-2222-222222222222",
      tenantId,
      clientId: client.id,
      name: "Клиника Морозова",
      address: "Москва, ул. Лабораторная, 1",
      phone: "+7 (495) 000-00-00",
      isDefault: true
    }
  });

  const patient = await prisma.patient.upsert({
    where: { id: "33333333-3333-3333-3333-333333333333" },
    update: {
      fullName: "Иван Петров",
      birthDate: new Date("1985-06-14"),
      gender: Gender.MALE,
      notes: "Тестовый пациент"
    },
    create: {
      id: "33333333-3333-3333-3333-333333333333",
      tenantId,
      clientId: client.id,
      fullName: "Иван Петров",
      birthDate: new Date("1985-06-14"),
      gender: Gender.MALE,
      notes: "Тестовый пациент"
    }
  });

  const existingOrder = await prisma.order.findFirst({
    where: { orderNumber: "ORD-0001" }
  });

  if (!existingOrder) {
    const order = await prisma.order.create({
      data: {
        tenantId,
        clientId: client.id,
        patientId: patient.id,
        clinicId: clinic.id,
        orderNumber: "ORD-0001",
        orderType: "Навигационный шаблон",
        status: OrderStatus.NEW,
        wizardData: {
          patientMode: "existing",
          selectedTeeth: [{ toothId: 11, templateType: "Full Protocol" }],
          implantSystem: "Straumann",
          implantSku: "ST-001",
          surgeryDate: "2026-05-10",
          notes: "Тестовый заказ"
        }
      }
    });

    await prisma.orderStatusHistory.create({
      data: {
        orderId: order.id,
        fromStatus: null,
        toStatus: OrderStatus.NEW,
        comment: "Начальный статус после сидирования",
        changedById: admin.id
      }
    });
  }

  console.log("Seed completed");
  console.log({
    admin: admin.email,
    client: client.email,
    secondClient: secondClient.email
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

