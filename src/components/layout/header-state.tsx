"use client";

import * as React from "react";
import type { OrderStatus } from "@prisma/client";

const HeaderStateContext = React.createContext<{
  header: {
    title: string;
    subtitle?: string;
    backHref?: string;
    actionHref?: string;
    actionLabel?: string;
    orderId?: string;
    statusOptions?: Array<{
      value: OrderStatus;
      label: string;
    }>;
  } | null;
  setHeader: React.Dispatch<
    React.SetStateAction<{
      title: string;
      subtitle?: string;
      backHref?: string;
      actionHref?: string;
      actionLabel?: string;
      orderId?: string;
      statusOptions?: Array<{
        value: OrderStatus;
        label: string;
      }>;
    } | null>
  >;
} | null>(null);

export function HeaderStateProvider({ children }: { children: React.ReactNode }) {
  const [header, setHeader] = React.useState<{
    title: string;
    subtitle?: string;
    backHref?: string;
    actionHref?: string;
    actionLabel?: string;
    orderId?: string;
    statusOptions?: Array<{
      value: OrderStatus;
      label: string;
    }>;
  } | null>(null);

  return (
    <HeaderStateContext.Provider value={{ header, setHeader }}>
      {children}
    </HeaderStateContext.Provider>
  );
}

export function useHeaderState() {
  const context = React.useContext(HeaderStateContext);

  if (!context) {
    throw new Error("useHeaderState must be used within HeaderStateProvider");
  }

  return context;
}

export function HeaderConfigBridge({
  title,
  subtitle,
  backHref,
  actionHref,
  actionLabel,
  orderId,
  statusOptions
}: {
  title: string;
  subtitle?: string;
  backHref?: string;
  actionHref?: string;
  actionLabel?: string;
  orderId?: string;
  statusOptions?: Array<{
    value: OrderStatus;
    label: string;
  }>;
}) {
  const { setHeader } = useHeaderState();

  React.useEffect(() => {
    setHeader({ title, subtitle, backHref, actionHref, actionLabel, orderId, statusOptions });

    return () => {
      setHeader(null);
    };
  }, [actionHref, actionLabel, backHref, orderId, setHeader, statusOptions, subtitle, title]);

  return null;
}

export function HeaderTitleBridge({ title }: { title: string }) {
  return <HeaderConfigBridge title={title} />;
}
