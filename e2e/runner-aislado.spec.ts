import { expect, test, type Locator, type Page } from "@playwright/test";
import { once } from "../src/content/lessons/js-profundo/closures/ejercicios";
import { ejercicios as eventos } from "../src/content/lessons/react-fundamentos/eventos-y-usestate/ejercicios";
import { ejercicios as tiposProps } from "../src/content/lessons/react-ts-y-patrones/tipar-props-y-eventos/ejercicios";
import type { ExerciseDef } from "../src/content/types";

// El runner ejecuta el código del alumno en un iframe con origen opaco (ver docs/seguridad.md).

const sandboxOf = (page: Page, ex: ExerciseDef): Locator =>
  page.locator("section", { has: page.getByRole("heading", { name: ex.title, level: 3 }) }).last();

/** Sustituye el contenido del editor activo (el primer archivo del ejercicio). */
async function setCode(section: Locator, code: string, file?: string) {
  if (file) await section.getByText(file.slice(1), { exact: true }).first().click();
  const editor = section.locator(".cm-content").first();
  await editor.click();
  await section.page().keyboard.press("ControlOrMeta+a");
  await section.page().keyboard.press("Delete");
  await section.page().keyboard.insertText(code);
}

async function run(section: Locator) {
  await section.getByRole("button", { name: /Ejecutar tests/ }).click();
  return section.getByRole("status").filter({ hasText: /tests aprobados|Error/ });
}

const firstSolution = (ex: ExerciseDef) => Object.values(ex.solution)[0]!;
const solutionFile = (ex: ExerciseDef, file: string) => ex.solution[file]!;

test("JS: el ejercicio ejecuta, falla con el starter y pasa con la solución", async ({ page }) => {
  await page.goto("/modulos/js-profundo/closures");
  const section = sandboxOf(page, once);
  await section.scrollIntoViewIfNeeded();
  await expect(await run(section)).toContainText(/0\/4 tests aprobados/, { timeout: 60_000 });
  await setCode(section, firstSolution(once));
  await expect(await run(section)).toContainText("4/4 tests aprobados ✓", { timeout: 60_000 });
});

test("TS: comprueba tipos con el compilador (expectNoTypeErrors)", async ({ page }) => {
  await page.goto("/modulos/react-ts-y-patrones/tipar-props-y-eventos");
  const ex = tiposProps[0]!;
  const section = sandboxOf(page, ex);
  await section.scrollIntoViewIfNeeded();
  const status = await run(section);
  await expect(status).toContainText(/tests aprobados/, { timeout: 90_000 });
  await expect(status).not.toContainText("✓");
  await setCode(section, solutionFile(ex, "/boton.ts"), "/boton.ts");
  await expect(await run(section)).toContainText("tests aprobados ✓", { timeout: 90_000 });
});

test("React: renderiza con learnreact/dom", async ({ page }) => {
  await page.goto("/modulos/react-fundamentos/eventos-y-usestate");
  const ex = eventos[0]!;
  const section = sandboxOf(page, ex);
  await section.scrollIntoViewIfNeeded();
  const status = await run(section);
  await expect(status).toContainText(/tests aprobados/, { timeout: 60_000 });
  await expect(status).not.toContainText("✓");
  await setCode(section, firstSolution(ex));
  await expect(await run(section)).toContainText("tests aprobados ✓", { timeout: 60_000 });
});

test("un bucle infinito se corta por timeout y la página sigue viva", async ({ page }) => {
  await page.goto("/modulos/js-profundo/closures");
  const section = sandboxOf(page, once);
  await section.scrollIntoViewIfNeeded();
  await setCode(section, "export function once(fn) { while (true) {} }\n");
  await section.getByRole("button", { name: /Ejecutar tests/ }).click();
  await expect(section.getByRole("alert")).toContainText("bucle infinito", { timeout: 40_000 });
  await expect(page.locator("iframe[sandbox]")).toHaveCount(0);
  // El runner se puede volver a usar.
  await setCode(section, firstSolution(once));
  await expect(await run(section)).toContainText("4/4 tests aprobados ✓", { timeout: 60_000 });
});

test("el código del alumno no tiene la sesión ni el almacenamiento de la app", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: "better-auth.session_token", value: "secreto-de-prueba", url: baseURL! }]);
  await page.goto("/modulos/js-profundo/closures");
  await page.evaluate(() => localStorage.setItem("secreto", "ls-de-la-app"));

  const cookies: Record<string, string | undefined> = {};
  page.on("request", (request) => {
    if (request.url().includes("/api/auth/get-session")) void request.allHeaders().then((h) => (cookies[request.frame()?.url() ?? "?"] = h.cookie));
  });

  // Control: una petición desde la propia página SÍ envía la cookie (el test detecta fugas).
  await page.evaluate(() => fetch("/api/auth/get-session"));
  await expect.poll(() => Object.values(cookies).some((c) => c?.includes("secreto-de-prueba"))).toBe(true);
  for (const k of Object.keys(cookies)) delete cookies[k];

  // El «alumno» intenta robar la sesión con un fetch (relativo y absoluto, con credenciales).
  const section = sandboxOf(page, once);
  await section.scrollIntoViewIfNeeded();
  const probe = `
const url = "${baseURL}/api/auth/get-session";
const rel = await fetch("/api/auth/get-session", { credentials: "include" }).then((r) => "HTTP " + r.status, (e) => "ERR " + e.name);
const abs = await fetch(url, { credentials: "include" }).then((r) => "HTTP " + r.status, (e) => "ERR " + e.name);
console.log("rel:" + rel);
console.log("abs:" + abs);
console.log("origin:" + self.origin);
console.log("document:" + typeof document + " localStorage:" + typeof localStorage + " cookieStore:" + typeof cookieStore);
export function once(fn) { return fn; }
`;
  await setCode(section, probe);
  await section.getByRole("button", { name: /Ejecutar tests/ }).click();
  await section.locator("details summary").waitFor({ timeout: 60_000 });
  await section.locator("details summary").click();
  const logs = (await section.locator("details pre").textContent()) ?? "";
  expect(logs).toContain("origin:null");
  expect(logs).toContain("document:undefined localStorage:undefined cookieStore:undefined");
  expect(logs).toContain("rel:ERR"); // sin base hierárquica no hay ruta relativa que valga
  // Aunque la petición absoluta llegue al servidor, va SIN la cookie de sesión.
  const sent = Object.values(cookies);
  expect(sent.length).toBeGreaterThan(0);
  for (const c of sent) expect(c ?? "").not.toContain("secreto-de-prueba");
});
