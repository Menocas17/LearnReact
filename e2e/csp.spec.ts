import { expect, test } from "@playwright/test";

// Contra el build de producción (puerto 3101, ver playwright.config.ts): la CSP debe ir
// en modo enforcing y las rutas principales no deben provocar ninguna violación.
const BASE = "http://localhost:3101";

const rutas = [
  "/",
  "/login",
  "/mapa",
  "/modulos/js-profundo",
  "/modulos/js-profundo/closures", // vídeo de YouTube + ejercicio JS
  "/modulos/typescript-fundamentos/uniones-y-narrowing", // ejercicio TS
  "/modulos/react-fundamentos/eventos-y-usestate", // ejercicio React (tsx)
  "/bugs",
  "/bugs/bug-carrito-suma-texto",
  "/diagnostico",
  "/progreso",
];

test("producción: CSP enforcing y sin violaciones", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __csp: string[] };
    w.__csp = [];
    document.addEventListener("securitypolicyviolation", (e) =>
      w.__csp.push(`${e.effectiveDirective} ${e.blockedURI}`),
    );
  });

  for (const ruta of rutas) {
    const res = await page.goto(BASE + ruta);
    const headers = res!.headers();
    expect(headers["content-security-policy"], ruta).toContain("default-src 'self'");
    expect(headers["content-security-policy-report-only"], ruta).toBeUndefined();
    expect(headers["content-security-policy"]).not.toContain("unsafe-eval");

    const ejecutar = page.getByRole("button", { name: /Ejecutar tests/ }).first();
    if (await ejecutar.count()) {
      await ejecutar.scrollIntoViewIfNeeded();
      await ejecutar.click();
      await expect(page.getByRole("status").first()).toContainText("tests aprobados");
    }
    await page.waitForTimeout(1500);
    const violaciones = await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp);
    expect(violaciones, ruta).toEqual([]);
  }
});
