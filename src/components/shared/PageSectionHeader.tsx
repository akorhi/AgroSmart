import { type ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

type SectionHeaderProps = {
  title: string;
  description?: string;
  badge?: string;
  icon?: LucideIcon;
  actions?: ReactNode;
  className?: string;
  align?: "left" | "center";
};

export const SectionHeader = ({
  title,
  description,
  badge,
  icon: Icon,
  actions,
  className,
  align = "center",
}: SectionHeaderProps) => {
  const isCentered = align === "center";

  return (
    <div
      className={cn(
        "relative mb-6 overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/10 via-background to-primary/5 p-5 md:p-7",
        isCentered ? "text-center" : "text-left",
        className,
      )}
    >
      <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-primary/10 blur-2xl" />
      <div className="pointer-events-none absolute -left-10 -bottom-10 h-32 w-32 rounded-full bg-primary/10 blur-2xl" />

      {badge && (
        <Badge
          variant="secondary"
          className={cn(
            "mb-3 border border-primary/25 bg-primary/15 text-primary",
            !isCentered && "inline-flex",
          )}
        >
          {badge}
        </Badge>
      )}

      {Icon && (
        <div
          className={cn(
            "mb-3 flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-primary/80 text-primary-foreground shadow-lg shadow-primary/25",
            isCentered ? "mx-auto" : "mx-0",
          )}
        >
          <Icon className="h-7 w-7" />
        </div>
      )}

      <div
        className={cn(
          "flex gap-4",
          isCentered ? "flex-col items-center" : "items-start justify-between",
        )}
      >
        <div className={cn(!isCentered && "max-w-3xl")}>
          <h1 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl">{title}</h1>
          {description && (
            <p className="mt-3 text-muted-foreground md:text-lg">{description}</p>
          )}
        </div>
        {actions && <div className={cn(isCentered ? "mt-1" : "shrink-0")}>{actions}</div>}
      </div>
    </div>
  );
};
