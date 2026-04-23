import { acceptInviteAction } from "@/actions/admin";
import { AuthBrandMark } from "@/components/auth/auth-brand-mark";
import { AuthSubmitButton } from "@/components/auth/auth-submit-button";
import { PasswordInput } from "@/components/auth/password-input";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent } from "@/components/ui/card";
import { prisma } from "@/lib/db";

export default async function InvitePage({
  params,
  searchParams
}: {
  params: { token: string };
  searchParams: { error?: string };
}) {
  const user = await prisma.user.findFirst({
    where: {
      inviteToken: params.token,
      inviteExpiresAt: { gt: new Date() }
    }
  });

  if (!user) {
    return (
      <main className="auth-brand-shell relative min-h-screen overflow-hidden bg-background text-foreground">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(28,197,168,0.16),transparent_22%),radial-gradient(circle_at_bottom,rgba(31,129,122,0.08),transparent_28%)]" />
          <div className="absolute inset-0 bg-[linear-gradient(rgba(20,68,70,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(20,68,70,0.035)_1px,transparent_1px)] bg-[size:96px_96px]" />
        </div>

        <div className="relative mx-auto flex min-h-screen max-w-5xl items-center justify-center px-4 py-10 sm:px-6">
          <div className="mx-auto w-full max-w-md space-y-7 text-center">
            <AuthBrandMark />
            <div className="space-y-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-clay">
                Link Expired
              </p>
              <h1 className="text-4xl font-semibold tracking-[-0.05em] text-foreground sm:text-[3rem]">
                Приглашение недействительно
              </h1>
              <p className="text-sm leading-7 text-muted-foreground">
                Ссылка истекла или уже была использована.
              </p>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const submit = acceptInviteAction.bind(null, params.token);
  const errorMessage =
    searchParams.error === "validation"
      ? "Проверьте пароль и подтверждение"
      : null;

  return (
    <main className="auth-brand-shell relative min-h-screen overflow-hidden bg-background text-foreground">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(28,197,168,0.16),transparent_22%),radial-gradient(circle_at_bottom,rgba(31,129,122,0.08),transparent_28%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(rgba(20,68,70,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(20,68,70,0.035)_1px,transparent_1px)] bg-[size:96px_96px]" />
      </div>

      <div className="relative mx-auto flex min-h-screen max-w-5xl items-center justify-center px-4 py-10 sm:px-6">
        <div className="mx-auto w-full max-w-md space-y-7">
          <div className="space-y-5 text-center">
            <AuthBrandMark />
          </div>

          <Alert className="border-primary/20 bg-primary/10 text-foreground">
            <AlertTitle>Активация аккаунта</AlertTitle>
            <AlertDescription>
              Для {user.email} задайте пароль для входа в кабинет. После установки пароля приглашение
              будет считаться принятым.
            </AlertDescription>
          </Alert>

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
                    Пароль
                  </label>
                  <PasswordInput
                    id="password"
                    name="password"
                    placeholder="Введите пароль"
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
                    placeholder="Повторите пароль"
                    autoComplete="new-password"
                    required
                  />
                </div>

                <div className="pt-2">
                  <AuthSubmitButton
                    label="Активировать аккаунт"
                    pendingLabel="Активируем аккаунт"
                    icon="lock"
                  />
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
