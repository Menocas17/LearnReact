import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

// Icono + etiqueta (no solo color) para que el tipo no dependa del tono; el color del título
// usa foreground para mantener contraste AA en claro y oscuro.
const styles = {
  clave: { label: "Clave", icon: "★", className: "border-primary/60 bg-primary/5", iconClass: "text-primary" },
  cuidado: { label: "Cuidado", icon: "⚠", className: "border-fragil/70 bg-fragil/10", iconClass: "text-fragil" },
  nota: { label: "Nota", icon: "ℹ", className: "border-border bg-subtle", iconClass: "text-muted" },
} as const;

export function Callout({ type = "nota", children }: { type?: keyof typeof styles; children: ReactNode }) {
  const style = styles[type];
  return (
    <aside className={cn("rounded-md border-l-4 p-3.5 text-sm leading-relaxed sm:p-4 [&>p]:m-0", style.className)}>
      <p className="mb-1 flex items-center gap-1.5 font-semibold">
        <span aria-hidden className={style.iconClass}>
          {style.icon}
        </span>
        {style.label}
      </p>
      {children}
    </aside>
  );
}
