"use client";

import { LoaderCircle, LockKeyhole, Mail } from "lucide-react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";

type AuthSubmitButtonProps = {
  label: string;
  pendingLabel: string;
  icon?: "mail" | "lock";
};

export function AuthSubmitButton({
  label,
  pendingLabel,
  icon
}: AuthSubmitButtonProps) {
  const { pending } = useFormStatus();
  const Icon = icon === "mail" ? Mail : icon === "lock" ? LockKeyhole : null;

  return (
    <Button type="submit" size="lg" className="w-full" disabled={pending}>
      {pending ? (
        <>
          <LoaderCircle className="h-4 w-4 animate-spin" />
          {pendingLabel}
        </>
      ) : (
        <>
          {Icon ? <Icon className="h-4 w-4" /> : null}
          {label}
        </>
      )}
    </Button>
  );
}
