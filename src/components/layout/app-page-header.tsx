import { cn } from "@/lib/utils";

export function AppPageHeader({
  leading,
  title,
  subtitle,
  content,
  actions,
  className
}: {
  leading?: React.ReactNode;
  title: string;
  subtitle?: React.ReactNode;
  content?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  if (content) {
    return (
      <div
        className={cn(
          "grid gap-4 py-4 lg:grid-cols-[auto_minmax(360px,1fr)_auto] lg:items-center lg:gap-6",
          className
        )}
      >
        <div className={cn("flex gap-3", subtitle ? "items-start" : "items-center")}>
          {leading}
          <div className="min-w-0">
            <h1 className="font-kharkiv text-[1.7rem] leading-none tracking-[-0.03em] text-ink sm:text-[2rem]">
              {title}
            </h1>
            {subtitle ? (
              <div className="mt-2 text-sm font-medium text-foreground/54">{subtitle}</div>
            ) : null}
          </div>
        </div>

        <div className="min-w-0 lg:mx-auto lg:w-full lg:max-w-[680px]">{content}</div>

        {actions ? <div className="flex flex-wrap gap-2.5 lg:justify-end">{actions}</div> : null}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between",
        className
      )}
    >
      <div className={cn("flex gap-3", subtitle ? "items-start" : "items-center")}>
        {leading}
        <div className="min-w-0">
          <h1 className="font-kharkiv text-[1.7rem] leading-none tracking-[-0.03em] text-ink sm:text-[2rem]">
            {title}
          </h1>
          {subtitle ? (
            <div className="mt-2 text-sm font-medium text-foreground/54">{subtitle}</div>
          ) : null}
        </div>
      </div>

      {actions ? <div className="flex flex-wrap gap-2.5">{actions}</div> : null}
    </div>
  );
}
