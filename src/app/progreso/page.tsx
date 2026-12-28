import Link from "next/link";
import { Suspense } from "react";
import { modules } from "@/content/curriculum";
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
import { CopyReport } from "./copy-report";

export const metadata = { title: "Progreso · LearnReact" };

export default function ProgresoPage() {
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Tu progreso</h1>
        <p className="max-w-2xl text-muted">
          Resumen de tu avance para pegar en una conversación con Claude y generar los siguientes
          módulos adaptados a tus huecos. Función reservada al dueño por ahora.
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
  if (!user.isOwner) {
    return (
      <Card className="max-w-2xl space-y-2">
        <h2 className="font-semibold">Función reservada por ahora</h2>
        <p className="text-sm text-muted">
          El informe para adaptar el curso con IA es una función del dueño de la plataforma. Tu
          avance se guarda igualmente: sigue por el mapa, las lecciones y el diagnóstico.
        </p>
        <Link href="/mapa" className="text-sm font-medium text-primary underline underline-offset-4">
          Ir al mapa de módulos
        </Link>
      </Card>
    );
  }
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
  return <CopyReport text={text} />;
}
