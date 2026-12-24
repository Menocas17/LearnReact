import Link from "next/link";
import { Suspense } from "react";
import { blocks, modules } from "@/content/curriculum";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getConceptStatuses } from "@/lib/data/progress";
import { lessonsForModule } from "@/content/lessons";
import { moduleCounts } from "@/lib/progress/summary";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { StatusDot, StatusLegend, statusLabel } from "@/components/status";

export const metadata = { title: "Mapa · LearnReact" };

const segmentColor = {
  dominado: "bg-dominado",
  fragil: "bg-fragil",
  hueco: "bg-hueco",
  "sin-evaluar": "bg-sin-evaluar/40",
} as const;

export default function MapaPage() {
  return (
    <div className="space-y-6">
      <header className="space-y-3">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Mapa de conceptos</h1>
        <p className="max-w-2xl text-muted">
          Cada módulo muestra cuántos conceptos dominas. Toca «Ver conceptos» para ver el estado de cada uno.
        </p>
        <StatusLegend />
      </header>
      <Suspense fallback={<Card>Cargando tu mapa…</Card>}>
        <ConceptMap />
      </Suspense>
    </div>
  );
}

async function ConceptMap() {
  const user = await getCurrentUser();
  const statuses = await getConceptStatuses(user.id);

  const evaluated = modules.some((m) => m.concepts.some((c) => statuses.has(c.id)));

  return (
    <div className="space-y-8">
      {!evaluated && (
        <Card className="flex flex-col gap-3 border-primary/40 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm">Aún no hay conceptos evaluados: haz el diagnóstico y el mapa se rellenará solo.</p>
          <Link href="/diagnostico" className={buttonClasses("primary", "w-full shrink-0 sm:w-auto")}>
            Hacer el diagnóstico
          </Link>
        </Card>
      )}
      {blocks.map((block) => (
        <section key={block.id} className="space-y-3">
          <h2 className="text-lg font-semibold">
            {block.id}. {block.title}
          </h2>
          <div className="grid gap-3 md:grid-cols-2">
            {modules
              .filter((m) => m.block === block.id)
              .map((m) => {
                const counts = moduleCounts(m, statuses);
                const lessonCount = lessonsForModule(m.id).length;
                const total = m.concepts.length;
                const segments = [
                  { status: "dominado", n: counts.dominado },
                  { status: "fragil", n: counts.fragil },
                  { status: "hueco", n: counts.hueco },
                  { status: "sin-evaluar", n: counts["sin-evaluar"] },
                ] as const;
                return (
                  <Card key={m.id} className="space-y-3 p-4">
                    <div className="space-y-1">
                      <div className="flex items-baseline justify-between gap-3">
                        <Link href={`/modulos/${m.slug}`} className="font-medium hover:underline">
                          {m.number}. {m.title}
                        </Link>
                        <span className="shrink-0 text-xs text-muted">
                          {counts.dominado}/{total} dominados
                        </span>
                      </div>
                      <p className="text-xs text-muted">
                        {lessonCount > 0 ? `${lessonCount} lecciones disponibles` : "Lecciones por generar"}
                      </p>
                    </div>
                    <div
                      className="flex h-2 overflow-hidden rounded-full bg-subtle"
                      role="img"
                      aria-label={`${counts.dominado} dominados, ${counts.fragil} frágiles, ${counts.hueco} huecos, de ${total} conceptos`}
                    >
                      {segments.map(
                        (seg) =>
                          seg.n > 0 && (
                            <span
                              key={seg.status}
                              className={segmentColor[seg.status]}
                              style={{ width: `${(seg.n / total) * 100}%` }}
                            />
                          ),
                      )}
                    </div>
                    <details className="group">
                      <summary className="flex min-h-11 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:min-h-9 list-none items-center gap-1 text-sm text-primary">
                        <span aria-hidden className="transition-transform group-open:rotate-90">›</span>
                        Ver conceptos
                      </summary>
                      <ul className="mt-2 space-y-1.5">
                        {m.concepts.map((c) => {
                          const status = statuses.get(c.id) ?? "sin-evaluar";
                          return (
                            <li key={c.id} className="flex items-center gap-2 text-sm">
                              <StatusDot status={status} />
                              <span className="min-w-0 flex-1">{c.title}</span>
                              <span className="shrink-0 text-xs text-muted">{statusLabel[status]}</span>
                            </li>
                          );
                        })}
                      </ul>
                    </details>
                  </Card>
                );
              })}
          </div>
        </section>
      ))}
    </div>
  );
}
