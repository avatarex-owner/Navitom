import { Building2, ClipboardList, Stethoscope } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export default async function DashboardPage() {
  const user = await requireUser();

  const [clinicCount, patientCount, orderCount] = await Promise.all([
    prisma.clinic.count({
      where: user.role === "ADMIN" ? { tenantId: user.tenantId } : { clientId: user.id }
    }),
    prisma.patient.count({
      where: user.role === "ADMIN" ? { tenantId: user.tenantId } : { clientId: user.id }
    }),
    prisma.order.count({
      where: user.role === "ADMIN" ? { tenantId: user.tenantId } : { clientId: user.id }
    })
  ]);

  const stats = [
    {
      label: "Клиники",
      value: clinicCount,
      caption: user.role === "ADMIN" ? "Точки доставки по всем врачам" : "Ваши адреса доставки",
      icon: Building2
    },
    {
      label: "Пациенты",
      value: patientCount,
      caption: user.role === "ADMIN" ? "Карточки пациентов лаборатории" : "Пациенты для новых заказов",
      icon: Stethoscope
    },
    {
      label: "Заказы",
      value: orderCount,
      caption: user.role === "ADMIN" ? "Весь производственный поток" : "Ваш текущий портфель заказов",
      icon: ClipboardList
    }
  ];

  return (
    <div className="page-stack">
      <section className="grid gap-4 md:grid-cols-3">
        {stats.map((item) => {
          const Icon = item.icon;
          return (
            <article key={item.label} className="metric-card">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="metric-label">{item.label}</p>
                  <p className="metric-value">{item.value}</p>
                </div>
                <span className="flex h-12 w-12 items-center justify-center rounded-[18px] border border-white/60 bg-white/84 text-black/66">
                  <Icon className="h-5 w-5" />
                </span>
              </div>
              <p className="metric-caption">{item.caption}</p>
            </article>
          );
        })}
      </section>
    </div>
  );
}
