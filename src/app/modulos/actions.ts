"use server";

import { randomUUID } from "node:crypto";
import { refresh } from "next/cache";
import { and, count, eq, gte } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { exerciseResult, questionAttempt } from "@/db/schema";
import { getBug } from "@/content/bugs";
import { findLessonExercise, findLessonQuestion, lessons } from "@/content/lessons";
import { getCurrentUser } from "@/lib/auth/current-user";
import { answerInput, type AnswerInput } from "@/lib/questions/answer-input";
import { gradeAnswer, type AnswerResult } from "@/lib/questions/public";
import { checkLessonCompletable, markLessonComplete } from "@/lib/progress/integrity";
import { enforceRateLimit } from "@/lib/rate-limit-server";

/** Respuestas de lección que se guardan por usuario y día (uso normal: decenas). */
const MAX_ATTEMPTS_PER_DAY = 500;

export async function answerLessonQuestion(raw: AnswerInput): Promise<AnswerResult> {
  const input = answerInput.parse(raw);
  const user = await getCurrentUser();
  await enforceRateLimit("answer", user.id);
  const found = findLessonQuestion(input.questionId);
  if (!found) throw new Error("Pregunta no válida");

  const result = gradeAnswer(found.question, input.optionId);
  const db = await getDb();
  // Tope diario por usuario: evita llenar la tabla en bucle. La respuesta se corrige igual.
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [{ n }] = await db
    .select({ n: count() })
    .from(questionAttempt)
    .where(and(eq(questionAttempt.userId, user.id), gte(questionAttempt.createdAt, since)));
  if (n < MAX_ATTEMPTS_PER_DAY) {
    await db.insert(questionAttempt).values({
      id: randomUUID(),
      userId: user.id,
      questionId: found.question.id,
      lessonId: found.lesson.id,
      selectedOption: input.optionId,
      correct: result.correct,
      confident: input.confident,
    });
  }
  return result;
}

const exerciseId = z.string().min(1).max(200);

/** Los bugs comparten la tabla de resultados con los ejercicios de las lecciones. */
function findExercise(id: string) {
  return findLessonExercise(id)?.exercise ?? getBug(id);
}

/**
 * Se llama cuando todos los tests del ejercicio pasan en el navegador.
 *
 * Integridad débil: el código del alumno solo se ejecuta en su navegador, así que el servidor no
 * puede comprobar que los tests pasaron de verdad; quien llame a la acción a mano puede marcar un
 * ejercicio como aprobado. Se limita el abuso (id válido, ritmo por usuario, una fila por
 * ejercicio: la tabla no puede crecer más que el número de ejercicios), pero este dato no debe
 * usarse para rankings ni para nada con valor económico. Ver docs/seguridad.md.
 */
export async function recordExercisePassed(rawId: string) {
  const id = exerciseId.parse(rawId);
  const user = await getCurrentUser();
  await enforceRateLimit("exercise", user.id);
  if (!findExercise(id)) throw new Error("Ejercicio no válido");
  const db = await getDb();
  await db.insert(exerciseResult).values({ userId: user.id, exerciseId: id }).onConflictDoNothing();
  refresh();
}

/** La solución no viaja al navegador hasta que la pides. */
export async function revealSolution(rawId: string): Promise<Record<string, string>> {
  const id = exerciseId.parse(rawId);
  const user = await getCurrentUser();
  await enforceRateLimit("reveal", user.id);
  const found = findExercise(id);
  if (!found) throw new Error("Ejercicio no válido");
  return { ...found.solution };
}

export type CompleteLessonResult = { ok: true } | { ok: false; message: string };

/**
 * Marca la lección como completada solo si el servidor tiene registradas respuestas suficientes
 * a sus preguntas (lo único que puede verificar; los ejercicios corren en el navegador).
 */
export async function completeLesson(rawId: string): Promise<CompleteLessonResult> {
  const id = z.string().max(200).parse(rawId);
  const user = await getCurrentUser();
  await enforceRateLimit("complete", user.id);
  const lesson = lessons.find((l) => l.id === id);
  if (!lesson) throw new Error("Lección no válida");
  const db = await getDb();
  const check = await checkLessonCompletable(db, user.id, lesson);
  if (!check.ok) return check;
  await markLessonComplete(db, user.id, id);
  refresh();
  return { ok: true };
}
