import { describe, expect, it } from "vitest";
import { createRateLimiter } from "./rate-limit";

describe("createRateLimiter", () => {
  it("rechaza al superar el límite dentro de la ventana", () => {
    const l = createRateLimiter({ limit: 3, windowMs: 1000 });
    expect([1, 2, 3, 4].map(() => l.hit("a", 0))).toEqual([true, true, true, false]);
  });

  it("cuenta cada clave por separado y reinicia al acabar la ventana", () => {
    const l = createRateLimiter({ limit: 1, windowMs: 1000 });
    expect(l.hit("a", 0)).toBe(true);
    expect(l.hit("a", 10)).toBe(false);
    expect(l.hit("b", 10)).toBe(true);
    expect(l.hit("a", 1000)).toBe(true);
  });

  it("acota la memoria descartando ventanas caducadas", () => {
    const l = createRateLimiter({ limit: 1, windowMs: 100, maxKeys: 3 });
    for (const k of ["a", "b", "c"]) l.hit(k, 0);
    l.hit("d", 500);
    expect(l.size()).toBe(1);
  });
});
