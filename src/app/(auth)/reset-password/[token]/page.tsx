import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { completeResetPasswordAction } from "@/actions/auth";
import { AuthBrandMark } from "@/components/auth/auth-brand-mark";
import { AuthSubmitButton } from "@/components/auth/auth-submit-button";
import { PasswordInput } from "@/components/auth/password-input";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { prisma } from "@/lib/db";

export default async function ResetPasswordPage({
  params,
  searchParams
}: {
  params: { token: string };
  searchParams: { error?: string };
}) {
  const user = await prisma.user.findFirst({
    where: {
      resetToken: params.token,
      resetExpiresAt: { gt: new Date() }
    }
  });

  if (!user) {
    return (
      <div className="mx-auto w-full max-w-md space-y-7 text-center">
        <AuthBrandMark />
        <div className="space-y-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-clay">
            Link Expired
          </p>
          <h1 className="text-4xl font-semibold tracking-[-0.05em] text-foreground sm:text-[3rem]">
            Ссылка недействительна
          </h1>
          <p className="text-sm leading-7 text-muted-foreground">
            Срок действия ссылки истёк или она уже была использована.
          </p>
        </div>

        <div className="flex justify-center">
          <Link href="/forgot-password" className={buttonVariants({ variant: "outline", size: "lg" })}>
            Запросить новую ссылку
          </Link>
        </div>
      </div>
    );
  }

  const submit = completeResetPasswordAction.bind(null, params.token);
  const errorMessage =
    searchParams.error === "validation"
      ? "Проверьте пароль и подтверждение"
      : searchParams.error === "token"
        ? "Ссылка больше не действительна"
        : null;

  return (
    <div className="mx-auto w-full max-w-md space-y-7">
      <div className="space-y-5 text-center">
        <AuthBrandMark />
        <div className="space-y-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-clay">
            Reset Password
          </p>
          <h1 className="text-4xl font-semibold tracking-[-0.05em] text-foreground sm:text-[3rem]">
            Новый пароль
          </h1>
          <p className="text-sm leading-7 text-muted-foreground">
            Задайте новый пароль для {user.email}.
          </p>
        </div>
      </div>

      {errorMessage ? (
        <Alert variant="destructive">
          <AlertTitle>Ошибка</AlertTitle>
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      ) : null}

      <Card className="rounded-[30px] border border-border/70 bg-white shadow-[0_24px_70px_rgba(15,41,43,0.08)]">
        <CardContent className="p-6 sm:p-8">
          <form action={submit} className="space-y-5">
            <div className="space-y-2.5">
              <label htmlFor="password" className="text-sm font-medium text-foreground">
                Новый пароль
              </label>
              <PasswordInput
                id="password"
                name="password"
                placeholder="Введите новый пароль"
                autoComplete="new-password"
                required
              />
            </div>

            <div className="space-y-2.5">
              <label htmlFor="confirmPassword" className="text-sm font-medium text-foreground">
                Повторите пароль
              </label>
              <PasswordInput
                id="confirmPassword"
                name="confirmPassword"
                placeholder="Повторите новый пароль"
                autoComplete="new-password"
                required
              />
            </div>

            <div className="pt-2">
              <AuthSubmitButton
                label="Сохранить пароль"
                pendingLabel="Сохраняем пароль"
                icon="lock"
              />
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="flex justify-center">
        <Link
          href="/login"
          className={cn(buttonVariants({ variant: "ghost" }), "text-muted-foreground")}
        >
          <ArrowLeft className="h-4 w-4" />
          Ко входу
        </Link>
      </div>
    </div>
  );
}
