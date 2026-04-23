export default function AuthLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <main className="auth-brand-shell relative min-h-screen overflow-hidden bg-background text-foreground">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(28,197,168,0.16),transparent_22%),radial-gradient(circle_at_bottom,rgba(31,129,122,0.08),transparent_28%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(rgba(20,68,70,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(20,68,70,0.035)_1px,transparent_1px)] bg-[size:96px_96px]" />
      </div>

      <div className="relative mx-auto flex min-h-screen max-w-5xl items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-[540px]">{children}</div>
      </div>
    </main>
  );
}
