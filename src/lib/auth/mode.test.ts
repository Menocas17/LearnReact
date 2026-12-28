import { afterEach, describe, expect, it, vi } from "vitest";
import { getAuthMode, isEmailAllowed, isOwnerEmail, isPublicSignup } from "./mode";

afterEach(() => vi.unstubAllEnvs());

describe("getAuthMode", () => {
  it("usa local por defecto en desarrollo", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("AUTH_MODE", "");
    expect(getAuthMode()).toBe("local");
  });

  it("en producción exige GitHub salvo local explícito sin DATABASE_URL", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("AUTH_MODE", "");
    expect(getAuthMode()).toBe("github");
    vi.stubEnv("AUTH_MODE", "local");
    vi.stubEnv("DATABASE_URL", "");
    expect(getAuthMode()).toBe("local");
    vi.stubEnv("DATABASE_URL", "postgres://x");
    expect(getAuthMode()).toBe("github");
  });

  it("en Vercel siempre exige GitHub, aunque pidan local", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("AUTH_MODE", "local");
    vi.stubEnv("DATABASE_URL", "");
    vi.stubEnv("VERCEL", "1");
    expect(getAuthMode()).toBe("github");
  });
});

describe("isEmailAllowed", () => {
  it("compara sin distinguir mayúsculas", () => {
    vi.stubEnv("ALLOWED_EMAILS", "Yo@Ejemplo.com, otro@x.com");
    expect(isEmailAllowed("yo@ejemplo.com")).toBe(true);
    expect(isEmailAllowed("nadie@x.com")).toBe(false);
  });
});

describe("OWNER_EMAILS y registro abierto", () => {
  it("el dueño entra aunque no esté en ALLOWED_EMAILS", () => {
    vi.stubEnv("ALLOWED_EMAILS", "otro@x.com");
    vi.stubEnv("OWNER_EMAILS", "Yo@Ejemplo.com");
    vi.stubEnv("PUBLIC_SIGNUP", "");
    expect(isOwnerEmail("yo@ejemplo.com")).toBe(true);
    expect(isEmailAllowed("yo@ejemplo.com")).toBe(true);
    expect(isOwnerEmail("otro@x.com")).toBe(false);
  });

  it("un permitido no es dueño", () => {
    vi.stubEnv("ALLOWED_EMAILS", "otro@x.com");
    vi.stubEnv("OWNER_EMAILS", "yo@ejemplo.com");
    expect(isEmailAllowed("otro@x.com")).toBe(true);
    expect(isOwnerEmail("otro@x.com")).toBe(false);
  });

  it("sin PUBLIC_SIGNUP nadie ajeno entra; solo 'true' lo abre", () => {
    vi.stubEnv("ALLOWED_EMAILS", "");
    vi.stubEnv("OWNER_EMAILS", "");
    for (const v of ["", "1", "TRUE", "yes", "false"]) {
      vi.stubEnv("PUBLIC_SIGNUP", v);
      expect(isPublicSignup()).toBe(false);
      expect(isEmailAllowed("cualquiera@x.com")).toBe(false);
    }
    vi.stubEnv("PUBLIC_SIGNUP", "true");
    expect(isPublicSignup()).toBe(true);
    expect(isEmailAllowed("cualquiera@x.com")).toBe(true);
    expect(isOwnerEmail("cualquiera@x.com")).toBe(false);
  });
});
