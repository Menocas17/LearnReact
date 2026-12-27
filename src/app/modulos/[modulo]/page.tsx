import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getConcept, getModuleBySlug, modules } from "@/content/curriculum";
import { lessonsForModule } from "@/content/lessons";
import { getProjectGuide } from "@/content/projects";
import type { ConceptStatus, ModuleDef } from "@/content/types";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getCompletedLessons, getConceptStatuses } from "@/lib/data/progress";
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
          <Link href="/mapa" className="inline-block py-1.5 hover:underline">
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
          <ul className="space-y-2.5">
            {lessons.map((l, i) => (
              <li key={l.id}>
                {/* Toda la tarjeta es el enlace: objetivo táctil grande. */}
                <Card className="relative flex items-start gap-3 p-4 transition-colors focus-within:bg-subtle focus-within:ring-2 focus-within:ring-primary hover:bg-subtle sm:items-center sm:gap-4">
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
                    <p className="mt-1 text-xs text-muted">
                      {l.minutes} min · {l.exercises.length} ejercicios · {l.questions.length} preguntas
                      <Suspense fallback={null}>
                        <LessonDone lessonId={l.id} />
                      </Suspense>
                    </p>
                  </div>
                  <span aria-hidden className="self-center text-muted">›</span>
                </Card>
              </li>
            ))}
          </ul>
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

async function LessonDone({ lessonId }: { lessonId: string }) {
  const user = await getCurrentUser();
  const done = await getCompletedLessons(user.id);
  return done.has(lessonId) ? <span className="ml-2 font-medium text-dominado">✓ completada</span> : null;
}

async function ConceptListWithStatus({ mod }: { mod: ModuleDef }) {
  const user = await getCurrentUser();
  return <ConceptList mod={mod} statuses={await getConceptStatuses(user.id)} />;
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
