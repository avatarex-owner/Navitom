import { requireUser } from "@/lib/auth";
import { AppHeader } from "@/components/layout/app-header";
import { HeaderStateProvider } from "@/components/layout/header-state";
import { MobileAccountBar, MobileNav, Sidebar } from "@/components/layout/sidebar";

export default async function AppLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await requireUser();

  return (
    <div className="relative h-screen overflow-hidden">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-[-8rem] top-[-6rem] h-[24rem] w-[24rem] rounded-full bg-[rgba(28,197,168,0.12)] blur-3xl" />
        <div className="absolute bottom-[-10rem] right-[-8rem] h-[28rem] w-[28rem] rounded-full bg-[rgba(20,160,133,0.1)] blur-3xl" />
      </div>

      <div className="relative flex h-full">
        <HeaderStateProvider>
          <Sidebar role={user.role} fullName={user.fullName} email={user.email} />

          <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto overflow-x-hidden">
              <header className="sticky top-0 z-30 bg-[rgba(255,255,255,0.66)] backdrop-blur-2xl">
                <AppHeader />

                <div className="mx-auto w-full max-w-[1540px] px-4 py-3 sm:px-6 lg:px-8 lg:hidden">
                  <MobileNav role={user.role} />
                  <MobileAccountBar fullName={user.fullName} email={user.email} />
                </div>
              </header>

              <main className="mx-auto w-full max-w-[1540px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
                {children}
              </main>
            </div>
          </div>
        </HeaderStateProvider>
      </div>
    </div>
  );
}
