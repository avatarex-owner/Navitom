import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requestPasswordResetAction } from "@/actions/auth";
import { AuthBrandMark } from "@/components/auth/auth-brand-mark";
import { AuthSubmitButton } from "@/components/auth/auth-submit-button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export default function ForgotPasswordPage({
  searchParams
}: {
  searchParams: { error?: string; notice?: string; link?: string };
}) {
  const errorMessage =
    searchParams.error === "validation" ? "Введите корректный email" : null;

  return (
    <div className="mx-auto w-full max-w-md space-y-7">
      <div className="space-y-5 text-center">
        <AuthBrandMark />
        <div className="space-y-3">
          <p className="font-kharkiv text-sm tracking-[-0.02em] text-clay">
            Восстановление пароля
          </p>
          <p className="text-sm leading-7 text-muted-foreground">
            Введите email, и система отправит ссылку для сброса.
          </p>
        </div>
      </div>

      {errorMessage ? (
        <Alert variant="destructive">
          <AlertTitle>Ошибка</AlertTitle>
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      ) : null}

      {searchParams.notice === "sent" ? (
        <Alert className="border-primary/20 bg-primary/10 text-foreground">
          <AlertTitle>Ссылка отправлена</AlertTitle>
          <AlertDescription>
            Если такой email зарегистрирован, инструкция для сброса уже отправлена.
          </AlertDescription>
        </Alert>
      ) : null}

      {searchParams.notice === "local-link" && searchParams.link ? (
        <Alert className="border-clay/25 bg-clay/10 text-foreground">
          <AlertTitle>Локальная ссылка</AlertTitle>
          <AlertDescription>
            SMTP не настроен. Откройте локальную ссылку для сброса:
            <div className="mt-2 break-all">
              <a href={searchParams.link} className="text-clay underline underline-offset-4">
                {searchParams.link}
              </a>
            </div>
          </AlertDescription>
        </Alert>
      ) : null}

      <Card className="rounded-[30px] border border-border/70 bg-white shadow-[0_24px_70px_rgba(15,41,43,0.08)]">
        <CardContent className="p-6 sm:p-8">
          <form action={requestPasswordResetAction} className="space-y-5">
            <div className="space-y-2.5">
              <label htmlFor="email" className="text-sm font-medium text-foreground">
                Email
              </label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="doctor@example.com"
                autoComplete="email"
                required
              />
            </div>

            <div className="pt-2">
              <AuthSubmitButton
                label="Отправить ссылку"
                pendingLabel="Отправляем ссылку"
                icon="mail"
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
          Вернуться ко входу
        </Link>
      </div>
    </div>
  );
}
