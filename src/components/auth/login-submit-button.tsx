"use client";

import { AuthSubmitButton } from "@/components/auth/auth-submit-button";

export function LoginSubmitButton() {
  return (
    <AuthSubmitButton label="Войти" pendingLabel="Проверяем доступ" />
  );
}
