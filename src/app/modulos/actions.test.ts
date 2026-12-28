import { beforeAll, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { exerciseResult, lessonProgress } from "@/db/schema";
import { lessons } from "@/content/lessons";
import { createTestDb, seedUsers } from "@/test/db";
import { ctx } from "@/test/server-mocks";
import { answerLessonQuestion, completeLesson, recordExercisePassed, revealSolution } from "./actions";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ refresh: vi.fn() }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  },
}));
vi.mock("@/db", async () => ({ getDb: async () => (await import("@/test/server-mocks")).ctx.db }));
vi.mock("@/lib/auth/current-user", async () => ({
  getCurrentUser: async () => {
    const { ctx } = await import("@/test/server-mocks");
    return { id: ctx.userId, name: ctx.userId, image: null, isOwner: false };
  },
}));

const lesson = lessons.find((l) => l.questions.length >= 2 && l.exercises.length >= 1)!;

beforeAll(async () => {
  ctx.db = await createTestDb();
  await seedUsers(ctx.db, "ana", "beto");
});

describe("integridad del progreso", () => {
  it("no completa una lección sin respuestas registradas en el servidor", async () => {
    ctx.userId = "ana";
    const result = await completeLesson(lesson.id);
    expect(result.ok).toBe(false);
    expect(await ctx.db.select().from(lessonProgress)).toHaveLength(0);
  });

  it("la completa tras responder las preguntas necesarias", async () => {
    ctx.userId = "ana";
    const needed = Math.ceil(lesson.questions.length / 2);
    for (const q of lesson.questions.slice(0, needed)) {
      await answerLessonQuestion({ questionId: q.id, optionId: q.options[0].id, confident: true });
    }
    expect(await completeLesson(lesson.id)).toEqual({ ok: true });
    const rows = await ctx.db.select().from(lessonProgress);
    expect(rows).toEqual([expect.objectContaining({ userId: "ana", lessonId: lesson.id })]);
  });

  it("las respuestas de un usuario no desbloquean la lección de otro", async () => {
    ctx.userId = "beto";
    expect((await completeLesson(lesson.id)).ok).toBe(false);
  });

  it("rechaza ids inválidos", async () => {
    ctx.userId = "ana";
    await expect(completeLesson("no-existe")).rejects.toThrow();
    await expect(recordExercisePassed("no-existe")).rejects.toThrow();
    await expect(revealSolution("no-existe")).rejects.toThrow();
  });

  it("recordExercisePassed escribe siempre con el usuario de la sesión y es idempotente", async () => {
    ctx.userId = "beto";
    const ex = lesson.exercises[0];
    await recordExercisePassed(ex.id);
    await recordExercisePassed(ex.id);
    const rows = await ctx.db.select().from(exerciseResult);
    expect(rows).toEqual([expect.objectContaining({ userId: "beto", exerciseId: ex.id })]);
    expect(await ctx.db.select().from(exerciseResult).where(eq(exerciseResult.userId, "ana"))).toHaveLength(0);
  });
});

describe("rate limiting de las acciones", () => {
  it("corta a un usuario que llama a la acción en bucle sin afectar a otro", async () => {
    const ex = lesson.exercises[0];
    ctx.userId = "limitado";
    await seedUsers(ctx.db, "limitado", "otro");
    let rejected = 0;
    for (let i = 0; i < 40; i++) {
      await revealSolution(ex.id).catch(() => rejected++);
    }
    expect(rejected).toBeGreaterThan(0);
    ctx.userId = "otro";
    await expect(revealSolution(ex.id)).resolves.toBeTruthy();
  });
});
