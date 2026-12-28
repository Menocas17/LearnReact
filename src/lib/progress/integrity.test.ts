import { beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import type { Database } from "@/db";
import { lessonProgress, questionAttempt } from "@/db/schema";
import { createTestDb, seedUsers } from "@/test/db";
import { checkLessonCompletable, markLessonComplete, requiredAnswers } from "./integrity";

const lesson = { id: "l1", questions: [{ id: "q1" }, { id: "q2" }, { id: "q3" }] };

let db: Database;
beforeAll(async () => {
  db = await createTestDb();
  await seedUsers(db, "ana", "beto");
});

async function answer(userId: string, questionId: string, lessonId = "l1") {
  await db.insert(questionAttempt).values({
    id: crypto.randomUUID(),
    userId,
    questionId,
    lessonId,
    selectedOption: "a",
    correct: true,
    confident: true,
  });
}

describe("completar lección", () => {
  it("exige la mitad de las preguntas (redondeando hacia arriba)", () => {
    expect([0, 1, 2, 3, 4].map(requiredAnswers)).toEqual([0, 1, 1, 2, 2]);
  });

  it("rechaza sin respuestas registradas y acepta con las suficientes", async () => {
    expect((await checkLessonCompletable(db, "ana", lesson)).ok).toBe(false);
    await answer("ana", "q1");
    expect((await checkLessonCompletable(db, "ana", lesson)).ok).toBe(false);
    await answer("ana", "q2");
    expect((await checkLessonCompletable(db, "ana", lesson)).ok).toBe(true);
  });

  it("no cuenta respuestas repetidas, de otro usuario ni de preguntas ajenas a la lección", async () => {
    await answer("beto", "q1");
    await answer("beto", "q1");
    await answer("beto", "otra-pregunta");
    await answer("ana", "q3", "otra-leccion");
    expect((await checkLessonCompletable(db, "beto", lesson)).ok).toBe(false);
  });

  it("una lección sin preguntas siempre se puede completar", async () => {
    expect((await checkLessonCompletable(db, "beto", { id: "l0", questions: [] })).ok).toBe(true);
  });

  it("marcar como completada es idempotente y solo afecta al usuario indicado", async () => {
    await markLessonComplete(db, "ana", "l1");
    await markLessonComplete(db, "ana", "l1");
    expect(await db.select().from(lessonProgress).where(eq(lessonProgress.userId, "ana"))).toHaveLength(1);
    expect(await db.select().from(lessonProgress).where(eq(lessonProgress.userId, "beto"))).toHaveLength(0);
  });
});
