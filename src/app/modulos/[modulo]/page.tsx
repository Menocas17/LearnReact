import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getConcept, getModuleBySlug, modules } from "@/content/curriculum";
import { lessonsForModule } from "@/content/lessons";
import { getProjectGuide } from "@/content/projects";
import type { ConceptStatus, LessonDef, ModuleDef } from "@/content/types";
import { cn } from "@/lib/cn";
import { lessonState, type LessonState } from "@/lib/progress/study";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getBookmark, getCompletedLessons, getConceptStatuses, getStartedLessons } from "@/lib/data/progress";
import { Card } from "@/components/ui/card";
import { StatusBadge, StatusLegend } from "@/components/status";
import { ProjectGuideView } from "@/components/project-guide";

export function generateStaticParams() {
  return modules.map((m) => ({ modulo: m.slug }));
}

export async function generateMetadata({ params }: PageProps<"/modulos/[modulo]">) {
  const mod = getModuleBySlug((await params).modulo);
  return { title: mod ? `${mod.title} · LearnReact` : "Módulo" };
}

export default function ModulePage({ params }: PageProps<"/modulos/[modulo]">) {
  // params se lee dentro de Suspense para que el App Shell no dependa de la URL.
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-lg bg-subtle" />}>
      <Module params={params} />
    </Suspense>
  );
}

async function Module({ params }: Pick<PageProps<"/modulos/[modulo]">, "params">) {
  const mod = getModuleBySlug((await params).modulo);
  if (!mod) notFound();
  const lessons = lessonsForModule(mod.id);

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <nav aria-label="Migas de pan" className="text-sm text-muted">
          <Link href="/mapa" className="hover:underline">
            Mapa
          </Link>
          <span aria-hidden> / </span>
          Módulo {mod.number} · Bloque {mod.block}
        </nav>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{mod.title}</h1>
        <p className="max-w-2xl text-muted">{mod.summary}</p>
      </header>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Lecciones</h2>
        {lessons.length === 0 ? (
          <Card className="text-sm text-muted">
            Las lecciones de este módulo se generan cuando llegues a él, adaptadas a tu diagnóstico.
          </Card>
        ) : (
          <Suspense fallback={<LessonList mod={mod} lessons={lessons} />}>
            <LessonListWithState mod={mod} lessons={lessons} />
          </Suspense>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold">Conceptos ({mod.concepts.length})</h2>
          <StatusLegend />
        </div>
        <Suspense fallback={<ConceptList mod={mod} />}>
          <ConceptListWithStatus mod={mod} />
        </Suspense>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Proyecto</h2>
        {mod.projects.map((p) => (
          <Card key={p.id} className="space-y-1">
            <h3 className="font-medium">{p.title}</h3>
            <p className="text-sm text-muted">{p.description}</p>
            {(() => {
              const guide = getProjectGuide(p.id);
              return guide ? (
                <details>
                  <summary className="cursor-pointer pt-2 text-sm font-medium">Ver guía y rúbrica</summary>
                  <ProjectGuideView guide={guide} />
                </details>
              ) : (
                <p className="pt-1 text-xs text-muted">La guía de este proyecto llega con el módulo.</p>
              );
            })()}
          </Card>
        ))}
      </section>
    </div>
  );
}

const stateInfo: Record<LessonState, { icon: string; label: string; className: string }> = {
  completada: { icon: "✓", label: "Completada", className: "text-dominado" },
  "en-curso": { icon: "◐", label: "En curso", className: "text-primary" },
  pendiente: { icon: "○", label: "Pendiente", className: "text-muted" },
};

async function LessonListWithState({ mod, lessons }: { mod: ModuleDef; lessons: readonly LessonDef[] }) {
  const user = await getCurrentUser();
  const [completed, started, saved] = await Promise.all([
    getCompletedLessons(user.id),
    getStartedLessons(user.id),
    getBookmark(user.id),
  ]);
  const states = new Map(lessons.map((l) => [l.id, lessonState(l.id, completed, started, saved?.lessonId)]));
  const nextId =
    lessons.find((l) => states.get(l.id) === "en-curso")?.id ??
    lessons.find((l) => states.get(l.id) === "pendiente")?.id;
  const done = lessons.filter((l) => states.get(l.id) === "completada").length;
  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <div
          role="progressbar"
          aria-label="Progreso del módulo"
          aria-valuemin={0}
          aria-valuemax={lessons.length}
          aria-valuenow={done}
          aria-valuetext={`${done} de ${lessons.length} lecciones completadas`}
          className="h-2 overflow-hidden rounded-full bg-subtle"
        >
          <div className="h-full bg-primary" style={{ width: `${(done / lessons.length) * 100}%` }} />
        </div>
        <p className="text-sm text-muted">
          {done}/{lessons.length} lecciones completadas
        </p>
      </div>
      <LessonList mod={mod} lessons={lessons} states={states} nextId={nextId} />
    </div>
  );
}

function LessonList({
  mod,
  lessons,
  states,
  nextId,
}: {
  mod: ModuleDef;
  lessons: readonly LessonDef[];
  states?: Map<string, LessonState>;
  nextId?: string;
}) {
  return (
    <ul className="space-y-2.5">
      {lessons.map((l, i) => {
        const state = states?.get(l.id);
        const info = state && stateInfo[state];
        const isNext = l.id === nextId;
        return (
          <li key={l.id}>
            {/* Toda la tarjeta es el enlace: objetivo táctil grande. */}
            <Card
              className={cn(
                "relative flex items-start gap-3 p-4 transition-colors focus-within:bg-subtle hover:bg-subtle sm:items-center sm:gap-4",
                isNext && "border-primary/60",
              )}
            >
              <span
                aria-hidden
                className="grid size-8 shrink-0 place-items-center rounded-full bg-subtle text-sm font-medium text-muted"
              >
                {i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <Link
                  href={`/modulos/${mod.slug}/${l.slug}`}
                  className="font-medium after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
                >
                  {l.title}
                </Link>
                <p className="text-sm text-muted">{l.summary}</p>
                <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted">
                  <span>
                    {l.minutes} min · {l.exercises.length} ejercicios · {l.questions.length} preguntas
                  </span>
                  {info && (
                    <span className={cn("font-medium", info.className)}>
                      <span aria-hidden>{info.icon}</span> {info.label}
                    </span>
                  )}
                  {isNext && (
                    <span className="rounded-full bg-primary/10 px-2 py-0.5 font-medium text-primary">
                      Siguiente
                    </span>
                  )}
                </p>
              </div>
              <span aria-hidden className="self-center text-muted">›</span>
            </Card>
          </li>
        );
      })}
    </ul>
  );
}

async function ConceptListWithStatus({ mod }: { mod: ModuleDef }) {
  const user = await getCurrentUser();
  const statuses = await getConceptStatuses(user.id);
  const evaluated = mod.concepts.some((c) => statuses.has(c.id));
  return (
    <div className="space-y-3">
      {!evaluated && (
        <p className="text-sm text-muted">
          Aún no evaluado.{" "}
          <Link href="/diagnostico" className="text-primary underline underline-offset-2">
            Haz el diagnóstico
          </Link>{" "}
          para ver tu estado en estos conceptos.
        </p>
      )}
      <ConceptList mod={mod} statuses={statuses} />
    </div>
  );
}

function ConceptList({ mod, statuses }: { mod: ModuleDef; statuses?: Map<string, ConceptStatus> }) {
  return (
    <ul className="divide-y divide-border rounded-lg border border-border bg-card">
      {mod.concepts.map((c) => (
        <li key={c.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 space-y-1">
            <p className="font-medium">{c.title}</p>
            <p className="text-sm text-muted">{c.description}</p>
            {c.prereqs.length > 0 && (
              <p className="text-xs text-muted">
                Requiere: {c.prereqs.map((p) => getConcept(p)?.title ?? p).join(", ")}
              </p>
            )}
          </div>
          {statuses && (
            <span className="self-start">
              <StatusBadge status={statuses.get(c.id) ?? "sin-evaluar"} />
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
