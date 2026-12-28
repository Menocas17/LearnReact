import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const session = vi.hoisted(() => ({ value: null as null | Record<string, unknown> }));

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  },
}));
vi.mock("@/db", () => ({ getDb: async () => ({}) }));
vi.mock("react", async (orig) => ({ ...(await orig<typeof import("react")>()), cache: <T,>(fn: T) => fn }));
vi.mock("./server", () => ({ getAuth: () => ({ api: { getSession: async () => session.value } }) }));

import { getCurrentUser, getSessionUser } from "./current-user";

const sessionOf = (email: string, emailVerified = true) => ({
  user: { id: `id-${email}`, name: email, email, emailVerified, image: null },
});

beforeEach(() => {
  vi.stubEnv("AUTH_MODE", "github");
  vi.stubEnv("NODE_ENV", "development");
  vi.stubEnv("OWNER_EMAILS", "duena@example.com");
  vi.stubEnv("ALLOWED_EMAILS", "");
  vi.stubEnv("PUBLIC_SIGNUP", "true");
});
afterEach(() => vi.unstubAllEnvs());

describe("getSessionUser / isOwner", () => {
  it("un usuario normal (registro abierto) no es dueño", async () => {
    session.value = sessionOf("alumno@example.com");
    expect(await getSessionUser()).toMatchObject({ id: "id-alumno@example.com", isOwner: false });
  });

  it("el dueño de OWNER_EMAILS sí lo es, sin importar mayúsculas", async () => {
    session.value = sessionOf("Duena@Example.com");
    expect((await getSessionUser())?.isOwner).toBe(true);
  });

  it("sin sesión o con email sin verificar no hay usuario", async () => {
    session.value = null;
    expect(await getSessionUser()).toBeNull();
    session.value = sessionOf("alumno@example.com", false);
    expect(await getSessionUser()).toBeNull();
    await expect(getCurrentUser()).rejects.toThrow("NEXT_REDIRECT:/login");
  });

  it("con el registro cerrado, un email fuera de las listas no entra", async () => {
    vi.stubEnv("PUBLIC_SIGNUP", "");
    session.value = sessionOf("intruso@example.com");
    expect(await getSessionUser()).toBeNull();
  });
});
