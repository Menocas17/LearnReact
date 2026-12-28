import { and, count, eq, gte } from "drizzle-orm";
import type { Database } from "@/db";
import { diagnosticRun, lessonProgress, questionAttempt } from "@/db/schema";

/** Diagnósticos nuevos por usuario y día (uso normal: 1 o 2). */
export const MAX_DIAGNOSTIC_RUNS_PER_DAY = 10;

/**
 * Preguntas de una lección que hay que haber respondido (de verdad, en el servidor) para poder
 * marcarla como completada: la mitad, redondeando hacia arriba. Es lo único verificable de la
 * lección; los ejercicios se ejecutan en el navegador y no se pueden comprobar aquí.
 */
export function requiredAnswers(totalQuestions: number): number {
  return Math.ceil(totalQuestions / 2);
}

export type CompletionCheck = { ok: true } | { ok: false; message: string };

/** Comprueba, con las respuestas guardadas en la base de datos, si la lección se puede completar. */
export async function checkLessonCompletable(
  db: Database,
  userId: string,
  lesson: { id: string; questions: readonly { id: string }[] },
): Promise<CompletionCheck> {
  const needed = requiredAnswers(lesson.questions.length);
  if (needed === 0) return { ok: true };
  const rows = await db
    .selectDistinct({ questionId: questionAttempt.questionId })
    .from(questionAttempt)
    .where(and(eq(questionAttempt.userId, userId), eq(questionAttempt.lessonId, lesson.id)));
  const valid = new Set(lesson.questions.map((q) => q.id));
  const answered = rows.filter((r) => valid.has(r.questionId)).length;
  if (answered >= needed) return { ok: true };
  return {
    ok: false,
    message: `Responde al menos ${needed} de las ${lesson.questions.length} preguntas de la lección antes de completarla (llevas ${answered}).`,
  };
}

/** Registra la lección como completada (idempotente). */
export async function markLessonComplete(db: Database, userId: string, lessonId: string) {
  await db.insert(lessonProgress).values({ userId, lessonId }).onConflictDoNothing();
}

/** Diagnósticos que el usuario ha empezado en las últimas 24 horas. */
export async function countRecentRuns(db: Database, userId: string): Promise<number> {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [{ n }] = await db
    .select({ n: count() })
    .from(diagnosticRun)
    .where(and(eq(diagnosticRun.userId, userId), gte(diagnosticRun.startedAt, since)));
  return n;
}
