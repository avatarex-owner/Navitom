"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, CirclePlus, Download, PencilLine, Search } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AppPageHeader } from "@/components/layout/app-page-header";
import { OrderStatusMenu } from "@/components/layout/order-status-menu";
import { useHeaderState } from "@/components/layout/header-state";
import { Input } from "@/components/ui/input";

function getHeaderTitle(pathname: string) {
  if (pathname === "/dashboard") return "Обзор";
  if (pathname === "/profile") return "Профиль и клиники";
  if (pathname === "/patients") return "Пациенты";
  if (pathname === "/orders") return "Заказы";
  if (pathname === "/orders/new") return "Новый заказ";
  if (/^\/orders\/[^/]+\/edit$/.test(pathname)) return "Редактирование заказа";
  if (/^\/orders\/[^/]+$/.test(pathname)) return "Заказ";
  if (pathname === "/admin/clients") return "Клиенты";
  if (/^\/admin\/clients\/[^/]+$/.test(pathname)) return "Клиент";
  if (pathname === "/admin/orders") return "Заказы";
  if (pathname === "/admin/orders/new") return "Новый заказ";
  if (/^\/admin\/orders\/[^/]+\/edit$/.test(pathname)) return "Редактирование заказа";
  if (/^\/admin\/orders\/[^/]+$/.test(pathname)) return "Заказ";

  return null;
}

function HeaderSearchForm({
  pathname,
  searchValue,
  preservedSearch,
  placeholder = "Поиск по номеру или пациенту"
}: {
  pathname: string;
  searchValue: string;
  preservedSearch: string;
  placeholder?: string;
}) {
  const router = useRouter();
  const [value, setValue] = React.useState(searchValue);

  React.useEffect(() => {
    setValue(searchValue);
  }, [searchValue]);

  function buildHref(nextValue: string) {
    const params = new URLSearchParams(preservedSearch);
    const trimmed = nextValue.trim();

    params.delete("page");
    params.delete("create");
    params.delete("edit");
    params.delete("notice");
    params.delete("error");

    if (trimmed) {
      params.set("q", trimmed);
    } else {
      params.delete("q");
    }

    return params.size ? `${pathname}?${params.toString()}` : pathname;
  }

  function applySearch(nextValue: string) {
    router.replace(buildHref(nextValue));
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        applySearch(value);
      }}
      className="relative"
    >
      <Search className="pointer-events-none absolute left-5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-foreground/36" />
      <Input
        type="search"
        name="q"
        value={value}
        onChange={(event) => {
          const nextValue = event.target.value;

          setValue(nextValue);

          if (!nextValue.trim() && searchValue) {
            applySearch("");
          }
        }}
        placeholder={placeholder}
        className="h-14 rounded-[22px] border-foreground/8 bg-white pl-12 pr-5 text-base shadow-[0_8px_20px_rgba(15,56,53,0.04)] placeholder:text-foreground/40 focus-visible:ring-primary/20"
      />
    </form>
  );
}

export function AppHeader() {
  const pathname = usePathname() ?? "";
  const searchParams = useSearchParams();
  const { header } = useHeaderState();
  const title = header?.title ?? getHeaderTitle(pathname);
  const subtitle = header?.subtitle ?? null;

  if (!title) {
    return null;
  }

  let leading: React.ReactNode = header?.backHref ? (
    <Link
      href={header.backHref}
      className="flex h-11 w-11 items-center justify-center rounded-full border border-foreground/8 bg-white text-foreground/62 transition hover:border-primary/12 hover:bg-primary/6 hover:text-primary"
      aria-label="Назад"
    >
      <ArrowLeft className="h-4.5 w-4.5" />
    </Link>
  ) : null;
  let actions: React.ReactNode = null;
  let content: React.ReactNode = null;

  if (header?.actionHref && header.actionLabel) {
    actions = (
      <>
        <Link href={header.actionHref} className="btn-primary px-4 py-2.5">
          <PencilLine className="h-4 w-4" />
          {header.actionLabel}
        </Link>
        {header.orderId && header.statusOptions?.length ? (
          <OrderStatusMenu orderId={header.orderId} options={header.statusOptions} />
        ) : null}
      </>
    );
  } else if (header?.orderId && header.statusOptions?.length) {
    actions = <OrderStatusMenu orderId={header.orderId} options={header.statusOptions} />;
  }

  if (
    pathname === "/admin/orders" ||
    pathname === "/admin/clients" ||
    pathname === "/patients" ||
    pathname === "/orders"
  ) {
    const currentSearchParams = new URLSearchParams(searchParams?.toString() ?? "");
    const exportSearchParams = new URLSearchParams(currentSearchParams.toString());
    const clientId = searchParams?.get("clientId");
    const searchValue = searchParams?.get("q") ?? "";
    const preservedSearchParams = new URLSearchParams(currentSearchParams.toString());

    preservedSearchParams.delete("q");

    const placeholder =
      pathname === "/admin/clients"
        ? "Поиск по врачу или email"
        : pathname === "/patients"
          ? "Поиск по пациенту"
          : "Поиск по номеру или пациенту";

    content = (
      <HeaderSearchForm
        pathname={pathname}
        searchValue={searchValue}
        preservedSearch={preservedSearchParams.toString()}
      />
    );

    if (pathname === "/admin/orders" || pathname === "/orders") {
      content = (
        <HeaderSearchForm
          pathname={pathname}
          searchValue={searchValue}
          preservedSearch={preservedSearchParams.toString()}
        />
      );

      actions =
        pathname === "/admin/orders" ? (
          <>
            <a
              href={`/api/admin/orders/export${exportSearchParams.size ? `?${exportSearchParams.toString()}` : ""}`}
              className="btn-secondary px-4 py-2.5"
            >
              <Download className="h-4 w-4" />
              Экспорт CSV
            </a>
            <Link
              href={clientId ? `/admin/orders/new?clientId=${clientId}` : "/admin/orders/new"}
              className="btn-primary px-4 py-2.5"
            >
              <CirclePlus className="h-4 w-4" />
              Создать заказ
            </Link>
          </>
        ) : (
          <Link href="/orders/new" className="btn-primary px-4 py-2.5">
            <CirclePlus className="h-4 w-4" />
            Создать заказ
          </Link>
        );
    } else {
      const actionHref =
        pathname === "/admin/clients"
          ? (() => {
              const modalParams = new URLSearchParams(currentSearchParams.toString());

              modalParams.set("create", "1");

              return `/admin/clients${modalParams.size ? `?${modalParams.toString()}` : ""}`;
            })()
          : (() => {
              const modalParams = new URLSearchParams(currentSearchParams.toString());

              modalParams.set("create", "1");

              return `/patients${modalParams.size ? `?${modalParams.toString()}` : ""}`;
            })();

      content = (
        <HeaderSearchForm
          pathname={pathname}
          searchValue={searchValue}
          preservedSearch={preservedSearchParams.toString()}
          placeholder={placeholder}
        />
      );

      actions = (
        <Link
          href={actionHref}
          className="btn-primary px-4 py-2.5"
        >
          <CirclePlus className="h-4 w-4" />
          {pathname === "/admin/clients" ? "Добавить врача" : "Добавить пациента"}
        </Link>
      );
    }
  }

  return (
    <div className="border-b border-foreground/6">
      <div className="mx-auto w-full max-w-[1540px] px-4 sm:px-6 lg:px-8">
        <AppPageHeader
          leading={leading}
          title={title}
          subtitle={subtitle}
          content={content}
          actions={actions}
        />
      </div>
    </div>
  );
}
