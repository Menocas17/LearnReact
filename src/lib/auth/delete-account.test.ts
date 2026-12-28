import { beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import type { Database } from "@/db";
import {
  account,
  bookmark,
  conceptStatus,
  diagnosticRun,
  exerciseResult,
  lessonProgress,
  questionAttempt,
  session,
  user,
  verification,
} from "@/db/schema";
import { createTestDb, seedUsers } from "@/test/db";
import { deleteUserData } from "./delete-account";

let db: Database;
beforeAll(async () => {
  db = await createTestDb();
});

async function seedData(id: string) {
  await db.insert(session).values({
    id: `s-${id}`,
    token: `t-${id}`,
    expiresAt: new Date(Date.now() + 1000),
    userId: id,
    ipAddress: "1.2.3.4",
    userAgent: "ua",
  });
  await db.insert(account).values({ id: `a-${id}`, accountId: id, providerId: "github", userId: id });
  await db.insert(diagnosticRun).values({ id: `r-${id}`, userId: id });
  await db.insert(questionAttempt).values({
    id: `q-${id}`,
    userId: id,
    questionId: "q",
    diagnosticRunId: `r-${id}`,
    selectedOption: "a",
    correct: true,
    confident: true,
  });
  await db.insert(conceptStatus).values({ userId: id, conceptId: "c", status: "dominado", source: "leccion" });
  await db.insert(lessonProgress).values({ userId: id, lessonId: "l" });
  await db.insert(exerciseResult).values({ userId: id, exerciseId: "e" });
  await db.insert(bookmark).values({ userId: id, lessonId: "l", block: 1, excerpt: "x" });
  await db.insert(verification).values({
    id: `v-${id}`,
    identifier: `${id}@example.com`,
    value: "x",
    expiresAt: new Date(Date.now() + 1000),
  });
}

describe("deleteUserData", () => {
  it("borra al usuario y todos sus datos sin tocar los de otro", async () => {
    await seedUsers(db, "ana", "beto");
    await seedData("ana");
    await seedData("beto");

    expect(await deleteUserData(db, "ana")).toBe(true);

    for (const table of [session, account, diagnosticRun, questionAttempt, conceptStatus, lessonProgress, exerciseResult, bookmark]) {
      const rows = await db.select().from(table);
      expect(rows).toHaveLength(1);
      expect(JSON.stringify(rows)).not.toContain("ana");
    }
    expect(await db.select().from(user).where(eq(user.id, "ana"))).toHaveLength(0);
    expect(await db.select().from(user).where(eq(user.id, "beto"))).toHaveLength(1);
    expect((await db.select().from(verification)).map((v) => v.id)).toEqual(["v-beto"]);
  });

  it("devuelve false si el usuario no existe", async () => {
    expect(await deleteUserData(db, "nadie")).toBe(false);
  });
});
