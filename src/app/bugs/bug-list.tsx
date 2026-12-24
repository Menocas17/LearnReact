"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";

export type BugRow = {
  id: string;
  title: string;
  level: string;
  levelLabel: string;
  moduleId: string;
  lessonTitle?: string;
  solved: ReactNode;
};

function Chip({
  active,
  onClick,
  children,
  label,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
  label?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={label}
      onClick={onClick}
      className={cn(
        "min-h-11 rounded-full border px-3.5 py-1 text-sm transition-colors sm:min-h-8",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
        active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-subtle",
      )}
    >
      {children}
    </button>
  );
}

export function BugList({
  rows,
  levels,
  modules,
}: {
  rows: BugRow[];
  levels: { id: string; label: string }[];
  modules: { id: string; label: string; short: string }[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const level = levels.some((l) => l.id === params.get("nivel")) ? params.get("nivel") : null;
  const moduleId = modules.some((m) => m.id === params.get("modulo")) ? params.get("modulo") : null;
  // Los filtros viven en la URL: se pueden compartir y sobreviven a recargar o volver atrás.
  function setFilter(key: "nivel" | "modulo", value: string | null) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }
  const setLevel = (v: string | null) => setFilter("nivel", v);
  const setModuleId = (v: string | null) => setFilter("modulo", v);
  const visible = rows.filter((r) => (!level || r.level === level) && (!moduleId || r.moduleId === moduleId));
  const groups = modules
    .map((m) => ({ ...m, list: visible.filter((r) => r.moduleId === m.id) }))
    .filter((g) => g.list.length > 0);

  return (
    <div className="space-y-6">
      <div className="space-y-3" role="group" aria-label="Filtros">
        <div className="flex flex-wrap gap-2">
          <Chip active={!level} onClick={() => setLevel(null)}>
            Todos los niveles
          </Chip>
          {levels.map((l) => (
            <Chip key={l.id} active={level === l.id} onClick={() => setLevel(level === l.id ? null : l.id)}>
              {l.label}
            </Chip>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Chip active={!moduleId} onClick={() => setModuleId(null)}>
            Todos los módulos
          </Chip>
          {modules.map((m) => (
            <Chip
              key={m.id}
              active={moduleId === m.id}
              label={m.label}
              onClick={() => setModuleId(moduleId === m.id ? null : m.id)}
            >
              <span className="sm:hidden" aria-hidden>
                {m.short}
              </span>
              <span className="hidden sm:inline" aria-hidden>
                {m.label}
              </span>
            </Chip>
          ))}
        </div>
        <p role="status" className="text-sm text-muted">
          {visible.length} {visible.length === 1 ? "bug" : "bugs"}
        </p>
      </div>
      {groups.map((g) => (
        <section key={g.id} className="space-y-3">
          <h2 className="text-lg font-semibold">
            {g.label} <span className="text-sm font-normal text-muted">({g.list.length})</span>
          </h2>
          <ol className="space-y-2">
            {g.list.map((bug) => (
              <li key={bug.id}>
                <Card className="relative flex items-center justify-between gap-4 p-4 transition-colors focus-within:outline-2 focus-within:outline-primary hover:bg-subtle">
                  <div className="space-y-1">
                    <Link href={`/bugs/${bug.id}`} className="font-medium after:absolute after:inset-0 hover:underline focus-visible:outline-none">
                      {bug.title}
                    </Link>
                    <p className="text-xs text-muted">
                      {bug.levelLabel}
                      {bug.lessonTitle && ` · ${bug.lessonTitle}`}
                    </p>
                  </div>
                  {bug.solved}
                </Card>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
