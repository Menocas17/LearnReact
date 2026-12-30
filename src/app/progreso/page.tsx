import Link from "next/link";
import { Suspense } from "react";
import { modules } from "@/content/curriculum";
import { lessons as allLessons } from "@/content/lessons";
import { getDiagnosticQuestion } from "@/content/diagnostic";
import { getCurrentUser } from "@/lib/auth/current-user";
import {
  getCompletedLessons,
  getConceptStatuses,
  getLastCompletedRun,
  getPassedExercises,
  getRunAttempts,
} from "@/lib/data/progress";
import { buildProgressReport } from "@/lib/progress/report";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/status";
import { CopyReport } from "./copy-report";

export const metadata = { title: "Progreso · LearnReact" };

export default function ProgresoPage() {
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Tu progreso</h1>
        <p className="max-w-2xl text-muted">
          Copia este resumen y pégalo en tu conversación con Claude: con él se generan los
          siguientes módulos adaptados a tus huecos y conceptos frágiles.
        </p>
      </header>
      <Suspense fallback={<Card>Preparando el resumen…</Card>}>
        <Report />
      </Suspense>
    </div>
  );
}

async function Report() {
  const user = await getCurrentUser();
  const [statuses, run, lessons, exercises] = await Promise.all([
    getConceptStatuses(user.id),
    getLastCompletedRun(user.id),
    getCompletedLessons(user.id),
    getPassedExercises(user.id),
  ]);
  const attempts = run ? await getRunAttempts(run.id) : [];
  const text = buildProgressReport({
    modules,
    statuses,
    diagnosticDate: run?.completedAt ?? null,
    attempts,
    getQuestion: getDiagnosticQuestion,
    completedLessons: lessons,
    passedExercises: exercises,
  });
  return (
    <div className="space-y-4">
      {!run && (
        <Card className="text-sm text-muted">
          Aún no has hecho el diagnóstico, así que el resumen está casi vacío.{" "}
          <Link href="/diagnostico" className="text-primary underline underline-offset-2">
            Empieza por el diagnóstico
          </Link>
          .
        </Card>
      )}
      {run && <Review statuses={statuses} completed={lessons} />}
      <CopyReport text={text} />
    </div>
  );
}

function Review({
  statuses,
  completed,
}: {
  statuses: Map<string, "dominado" | "fragil" | "hueco">;
  completed: ReadonlySet<string>;
}) {
  const rows = modules.flatMap((m) =>
    m.concepts.flatMap((c) => {
      const status = statuses.get(c.id);
      if (status !== "hueco" && status !== "fragil") return [];
      return [{ concept: c, module: m, status, lesson: allLessons.find((l) => l.concepts.includes(c.id)) }];
    }),
  );
  if (rows.length === 0) {
    return <Card className="text-sm text-muted">No tienes huecos ni conceptos frágiles en lo evaluado.</Card>;
  }
  // Primero los huecos, luego los frágiles; dentro de cada grupo, el orden del currículo.
  const ordered = [...rows.filter((r) => r.status === "hueco"), ...rows.filter((r) => r.status === "fragil")];
  return (
    <section aria-labelledby="repasar" className="space-y-3">
      <h2 id="repasar" className="text-lg font-semibold">
        Qué repasar primero ({ordered.length})
      </h2>
      <ul className="divide-y divide-border rounded-lg border border-border bg-card">
        {ordered.map(({ concept, module: m, status, lesson }) => (
          <li key={concept.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 space-y-0.5">
              <p className="font-medium">{concept.title}</p>
              <p className="text-xs text-muted">
                Módulo {m.number}: {m.title}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <StatusBadge status={status} />
              {lesson ? (
                <Link
                  href={`/modulos/${lesson.id}`}
                  className="inline-flex min-h-11 items-center text-sm text-primary underline underline-offset-2"
                >
                  {completed.has(lesson.id) ? "Repasar" : "Estudiar"}: {lesson.title}
                </Link>
              ) : (
                <Link
                  href={`/modulos/${m.slug}`}
                  className="inline-flex min-h-11 items-center text-sm text-primary underline underline-offset-2"
                >
                  Ver módulo
                </Link>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
