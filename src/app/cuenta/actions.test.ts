import { beforeAll, describe, expect, it, vi } from "vitest";
import { lessonProgress, user } from "@/db/schema";
import { createTestDb, seedUsers } from "@/test/db";
import { ctx } from "@/test/server-mocks";
import { deleteAccount } from "./actions";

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

beforeAll(async () => {
  ctx.db = await createTestDb();
  await seedUsers(ctx.db, "ana", "beto");
  await ctx.db.insert(lessonProgress).values([
    { userId: "ana", lessonId: "l" },
    { userId: "beto", lessonId: "l" },
  ]);
});

describe("deleteAccount", () => {
  it("exige la confirmación escrita y no borra nada sin ella", async () => {
    ctx.userId = "ana";
    expect((await deleteAccount({ confirmation: "borrar ya" })).ok).toBe(false);
    expect(await ctx.db.select().from(user)).toHaveLength(2);
  });

  it("borra solo al usuario de la sesión y redirige al login", async () => {
    ctx.userId = "ana";
    await expect(deleteAccount({ confirmation: "BORRAR" })).rejects.toThrow("NEXT_REDIRECT:/login");
    expect((await ctx.db.select().from(user)).map((u) => u.id)).toEqual(["beto"]);
    expect(await ctx.db.select().from(lessonProgress)).toEqual([expect.objectContaining({ userId: "beto" })]);
  });
});
