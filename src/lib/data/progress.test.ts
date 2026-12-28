import { beforeAll, describe, expect, it, vi } from "vitest";
import { bookmark, conceptStatus, exerciseResult, lessonProgress, questionAttempt } from "@/db/schema";
import { createTestDb, seedUsers } from "@/test/db";
import { ctx } from "@/test/server-mocks";
import {
  getBookmark,
  getCompletedLessons,
  getConceptStatuses,
  getLessonAttempts,
  getPassedExercises,
} from "./progress";

vi.mock("server-only", () => ({}));
vi.mock("@/db", async () => ({ getDb: async () => (await import("@/test/server-mocks")).ctx.db }));

beforeAll(async () => {
  ctx.db = await createTestDb();
  await seedUsers(ctx.db, "ana", "beto");
  await ctx.db.insert(lessonProgress).values({ userId: "ana", lessonId: "secreta-de-ana" });
  await ctx.db.insert(exerciseResult).values({ userId: "ana", exerciseId: "ej-de-ana" });
  await ctx.db.insert(conceptStatus).values({ userId: "ana", conceptId: "c-ana", status: "hueco", source: "leccion" });
  await ctx.db.insert(bookmark).values({ userId: "ana", lessonId: "l", block: 3, excerpt: "privado" });
  await ctx.db.insert(questionAttempt).values({
    id: "qa",
    userId: "ana",
    questionId: "q",
    lessonId: "l",
    selectedOption: "a",
    correct: false,
    confident: true,
  });
});

describe("aislamiento entre usuarios", () => {
  it("un usuario no ve el progreso de otro, pero el dueño de los datos sí", async () => {
    expect(await getCompletedLessons("beto")).toEqual(new Set());
    expect(await getPassedExercises("beto")).toEqual(new Set());
    expect((await getConceptStatuses("beto")).size).toBe(0);
    expect(await getBookmark("beto")).toBeUndefined();
    expect(await getLessonAttempts("beto", "l")).toEqual([]);

    expect(await getCompletedLessons("ana")).toEqual(new Set(["secreta-de-ana"]));
    expect(await getLessonAttempts("ana", "l")).toHaveLength(1);
  });
});
