import Link from "next/link";
import { loginAction, registerAction } from "@/actions/auth";
import { AuthSubmitButton } from "@/components/auth/auth-submit-button";
import { LoginSubmitButton } from "@/components/auth/login-submit-button";
import { PasswordInput } from "@/components/auth/password-input";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function LoginPage({
  searchParams
}: {
  searchParams: {
    error?: string;
    reset?: string;
    register?: string;
    mode?: string;
  };
}) {
  const mode = searchParams.mode === "register" ? "register" : "login";
  const errorMessage =
    searchParams.error === "auth"
      ? "Неверный email, пароль или пользователь заблокирован"
      : searchParams.error === "validation"
        ? "Проверьте корректность email и пароля"
        : null;
  const registerMessage =
    searchParams.register === "email-taken"
      ? "Пользователь с таким email уже существует"
      : searchParams.register === "validation"
        ? "Проверьте корректность данных регистрации"
        : null;
  const resetMessage =
    searchParams.reset === "success"
      ? "Пароль обновлён. Теперь можно войти с новым паролем."
      : null;

  return (
    <div className="mx-auto w-full max-w-[32rem] space-y-7">
      <div className="flex flex-col items-center text-center">
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-[22px] border border-primary/15 bg-primary/10 shadow-[0_16px_40px_hsl(var(--primary)/0.12)]">
          <span className="text-[1.65rem] font-light leading-none tracking-[-0.06em] text-primary">
            ML
          </span>
        </div>

        <p className="text-[11px] font-medium uppercase tracking-[0.34em] text-primary/80">
          Medic LK
        </p>
        <h1 className="font-kharkiv mt-4 text-[2.35rem] leading-none tracking-[-0.035em] text-foreground sm:text-[2.6rem]">
          С возвращением
        </h1>
      </div>

      {errorMessage ? (
        <Alert variant="destructive" className="bg-destructive/12">
          <AlertTitle>Ошибка входа</AlertTitle>
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      ) : null}

      {resetMessage ? (
        <Alert className="border-primary/20 bg-primary/10 text-foreground">
          <AlertTitle>Пароль обновлён</AlertTitle>
          <AlertDescription>{resetMessage}</AlertDescription>
        </Alert>
      ) : null}

      {registerMessage ? (
        <Alert variant="destructive" className="bg-destructive/12">
          <AlertTitle>Ошибка регистрации</AlertTitle>
          <AlertDescription>{registerMessage}</AlertDescription>
        </Alert>
      ) : null}

      <div className="flex rounded-[24px] border border-border/70 bg-white/85 p-1 shadow-[0_16px_40px_rgba(15,41,43,0.06)]">
        <Link
          href="/login"
          className={`flex-1 rounded-[18px] px-4 py-3 text-center text-sm font-medium transition ${
            mode === "login"
              ? "bg-primary text-primary-foreground shadow-[0_12px_28px_rgba(17,132,110,0.18)]"
              : "text-foreground/62 hover:text-foreground"
          }`}
        >
          Вход
        </Link>
        <Link
          href="/login?mode=register"
          className={`flex-1 rounded-[18px] px-4 py-3 text-center text-sm font-medium transition ${
            mode === "register"
              ? "bg-primary text-primary-foreground shadow-[0_12px_28px_rgba(17,132,110,0.18)]"
              : "text-foreground/62 hover:text-foreground"
          }`}
        >
          Регистрация
        </Link>
      </div>

      {mode === "login" ? (
        <div className="rounded-[30px] border border-border/70 bg-white px-6 py-7 shadow-[0_24px_70px_rgba(15,41,43,0.08)] sm:px-8">
          <form action={loginAction} className="space-y-5">
            <div className="space-y-1">
              <h2 className="font-kharkiv text-[1.5rem] leading-none tracking-[-0.03em] text-foreground">
                Вход
              </h2>
            </div>

            <div className="space-y-2.5">
              <Label htmlFor="login-email">Email</Label>
              <Input
                id="login-email"
                name="email"
                type="email"
                placeholder="doctor@example.com"
                autoComplete="email"
                required
              />
            </div>

            <div className="space-y-2.5">
              <Label htmlFor="login-password">Пароль</Label>
              <PasswordInput
                id="login-password"
                name="password"
                placeholder="Введите пароль"
                autoComplete="current-password"
                required
              />
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <Link
                href="/forgot-password"
                className="text-sm font-medium text-primary underline-offset-4 hover:underline"
              >
                Нужен новый пароль
              </Link>
              <Link
                href="/login?mode=register"
                className="text-sm font-medium text-foreground/62 transition hover:text-foreground"
              >
                Нет аккаунта?
              </Link>
            </div>

            <div className="pt-2">
              <LoginSubmitButton />
            </div>
          </form>
        </div>
      ) : (
        <div className="rounded-[30px] border border-border/70 bg-white px-6 py-7 shadow-[0_24px_70px_rgba(15,41,43,0.08)] sm:px-8">
          <form action={registerAction} className="space-y-5">
            <div className="space-y-1">
              <h2 className="font-kharkiv text-[1.5rem] leading-none tracking-[-0.03em] text-foreground">
                Регистрация врача
              </h2>
            </div>

            <div className="space-y-2.5">
              <Label htmlFor="register-full-name">ФИО</Label>
              <Input
                id="register-full-name"
                name="fullName"
                type="text"
                placeholder="Иван Иванов"
                autoComplete="name"
                required
              />
            </div>

            <div className="space-y-2.5">
              <Label htmlFor="register-email">Email</Label>
              <Input
                id="register-email"
                name="email"
                type="email"
                placeholder="doctor@example.com"
                autoComplete="email"
                required
              />
            </div>

            <div className="space-y-2.5">
              <Label htmlFor="register-phone">Телефон</Label>
              <Input
                id="register-phone"
                name="phone"
                type="tel"
                placeholder="+7 (900) 000-00-00"
                autoComplete="tel"
              />
            </div>

            <div className="space-y-2.5">
              <Label htmlFor="register-password">Пароль</Label>
              <PasswordInput
                id="register-password"
                name="password"
                placeholder="Минимум 8 символов"
                autoComplete="new-password"
                required
              />
            </div>

            <div className="space-y-2.5">
              <Label htmlFor="register-confirm-password">Подтверждение пароля</Label>
              <PasswordInput
                id="register-confirm-password"
                name="confirmPassword"
                placeholder="Повторите пароль"
                autoComplete="new-password"
                required
              />
            </div>

            <div className="flex justify-end pt-1">
              <Link
                href="/login"
                className="text-sm font-medium text-foreground/62 transition hover:text-foreground"
              >
                Уже есть аккаунт?
              </Link>
            </div>

            <div className="pt-2">
              <AuthSubmitButton label="Зарегистрироваться" pendingLabel="Создаём аккаунт" />
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
