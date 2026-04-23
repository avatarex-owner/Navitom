"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { UserRole } from "@prisma/client";
import type { LucideIcon } from "lucide-react";
import {
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Settings2,
  Stethoscope,
  Users2
} from "lucide-react";
import { logoutAction } from "@/actions/auth";
import { cn } from "@/lib/utils";

const baseLinks: Array<{
  href: string;
  label: string;
  roles: UserRole[];
  icon: LucideIcon;
}> = [
  {
    href: "/dashboard",
    label: "Обзор",
    roles: ["CLIENT", "ADMIN"],
    icon: LayoutDashboard
  },
  {
    href: "/profile",
    label: "Профиль и клиники",
    roles: ["CLIENT"],
    icon: Settings2
  },
  {
    href: "/patients",
    label: "Пациенты",
    roles: ["CLIENT", "ADMIN"],
    icon: Stethoscope
  },
  {
    href: "/orders",
    label: "Заказы",
    roles: ["CLIENT"],
    icon: ClipboardList
  },
  {
    href: "/admin/clients",
    label: "Клиенты",
    roles: ["ADMIN"],
    icon: Users2
  },
  {
    href: "/admin/orders",
    label: "Все заказы",
    roles: ["ADMIN"],
    icon: ClipboardList
  }
];

function NavigationLink({
  href,
  label,
  icon: Icon,
  active,
  compact = false
}: {
  href: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
  compact?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group relative flex items-center gap-3 overflow-hidden rounded-[20px] border px-3.5 py-3 transition-all duration-200",
        active
          ? "border-primary/12 bg-primary/10 text-foreground shadow-[0_14px_28px_rgba(17,132,110,0.08)]"
          : "border-transparent bg-transparent text-foreground/66 hover:border-primary/10 hover:bg-primary/5 hover:text-foreground",
        compact && "min-w-[168px]"
      )}
    >
      <span
        className={cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border transition",
          active
            ? "border-primary/12 bg-primary/12 text-primary"
            : "border-foreground/8 bg-white text-foreground/58 group-hover:border-primary/10 group-hover:bg-primary/8 group-hover:text-primary"
        )}
      >
        <Icon className="h-[18px] w-[18px]" />
      </span>

      <span className="min-w-0 truncate text-sm font-semibold">{label}</span>
    </Link>
  );
}

function getInitials(fullName: string) {
  return fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function AccountFooter({
  fullName,
  email
}: {
  fullName: string;
  email: string;
}) {
  return (
    <div className="rounded-[24px] border border-foreground/6 bg-white/92 p-3 shadow-[0_18px_42px_rgba(15,56,53,0.08)]">
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-primary/10 bg-primary/8 text-base font-semibold text-primary">
          {getInitials(fullName)}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-foreground">{fullName}</p>
          <p className="truncate text-sm text-foreground/52">{email}</p>
        </div>
        <form action={logoutAction}>
          <button
            type="submit"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-foreground/8 bg-white text-foreground/58 transition hover:border-primary/12 hover:bg-primary/6 hover:text-primary"
            aria-label="Выйти"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}

export function Sidebar({
  role,
  fullName,
  email
}: {
  role: UserRole;
  fullName: string;
  email: string;
}) {
  const pathname = usePathname() ?? "";
  const links = baseLinks.filter((link) => link.roles.includes(role));

  return (
    <aside className="sticky top-0 hidden h-screen w-[292px] shrink-0 border-r border-foreground/6 bg-[rgba(255,255,255,0.78)] px-4 py-4 text-foreground backdrop-blur-2xl lg:flex lg:flex-col">
      <div className="flex items-center gap-3 px-2 pb-5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[18px] border border-primary/12 bg-primary/10 text-sm font-semibold text-primary shadow-[0_14px_34px_rgba(17,132,110,0.12)]">
          ML
        </div>
        <div className="min-w-0">
          <p className="font-kharkiv truncate text-[1.15rem] tracking-[-0.03em] text-foreground">
            Medic LK
          </p>
          <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-foreground/42">
            {role === "ADMIN" ? "Админ-панель" : "Кабинет врача"}
          </p>
        </div>
      </div>

      <nav className="space-y-2">
        {links.map((link) => {
          const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
          return <NavigationLink key={link.href} {...link} active={active} />;
        })}
      </nav>

      <div className="mt-auto px-2 pt-5">
        <AccountFooter fullName={fullName} email={email} />
      </div>
    </aside>
  );
}

export function MobileNav({ role }: { role: UserRole }) {
  const pathname = usePathname() ?? "";
  const links = baseLinks.filter((link) => link.roles.includes(role));

  return (
    <nav className="lg:hidden">
      <div className="flex gap-2 overflow-x-auto pb-1">
        {links.map((link) => {
          const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
          return <NavigationLink key={link.href} {...link} active={active} compact />;
        })}
      </div>
    </nav>
  );
}

export function MobileAccountBar({
  fullName,
  email
}: {
  fullName: string;
  email: string;
}) {
  return (
    <div className="mt-3 lg:hidden">
      <AccountFooter fullName={fullName} email={email} />
    </div>
  );
}
