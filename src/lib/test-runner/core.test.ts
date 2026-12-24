import { describe, expect, test } from "vitest";
import { exampleExercises } from "@/content/lessons/_ejemplos/ejercicios";
import { allPassed, runWithBrowserRunner } from "../../../scripts/lib/run-in-browser-runner";

describe("runner: ejemplos de TypeScript y React", () => {
  for (const ex of exampleExercises) {
    test(`${ex.id}: la solución pasa`, async () => {
      const r = await runWithBrowserRunner({ ...ex.solution, ...ex.tests });
      expect(r.error).toBeUndefined();
      expect(r.results.filter((t) => !t.passed)).toEqual([]);
      expect(allPassed(r)).toBe(true);
    }, 30_000);
    test(`${ex.id}: el código inicial falla`, async () => {
      const r = await runWithBrowserRunner({ ...ex.starter, ...ex.tests });
      expect(allPassed(r)).toBe(false);
    }, 30_000);
  }
});

describe("runner: comportamiento", () => {
  test("diagnostics devuelve código, mensaje y línea", async () => {
    const r = await runWithBrowserRunner({
      "/t.test.ts": `test("x", async () => {
  const d = await diagnostics("const a: number = 1;\\nconst b: string = a;");
  expect(d).toHaveLength(1);
  expect(d[0].code).toBe(2322);
  expect(d[0].line).toBe(2);
  expect(d[0].message).toContain("number");
});
test("lib.dom solo con la opción dom", async () => {
  const code = "export const t: string = document.title;";
  expect((await diagnostics(code)).map((x) => x.code)).toContain(2584);
  expect(await diagnostics(code, { dom: true })).toEqual([]);
});
test("lib.es2022", async () => {
  expect(await diagnostics("export const a = [1,2].at(-1); export const e = new Error('x', { cause: 1 });")).toEqual([]);
});
test("varios archivos con imports", async () => {
  const d = await diagnostics({ "/a.ts": "export const n: number = 1;", "/b.ts": "import { n } from './a'; export const s: string = n;" });
  expect(d.map((x) => [x.file, x.code])).toEqual([["/b.ts", 2322]]);
});`,
    });
    expect(r.error).toBeUndefined();
    expect(r.results.filter((t) => !t.passed)).toEqual([]);
    expect(r.results).toHaveLength(4);
  }, 30_000);

  test("una comprobación de tipos sin await también hace fallar el test", async () => {
    const r = await runWithBrowserRunner({
      "/t.test.ts": `test("olvida el await", () => { expectTypeError("const a = 1;", 2322); });`,
    });
    expect(r.results[0].passed).toBe(false);
    expect(r.results[0].error).toContain("TS2322");
  }, 30_000);

  test("expectNoTypeErrors lista los errores", async () => {
    const r = await runWithBrowserRunner({
      "/t.test.ts": `test("x", async () => { await expectNoTypeErrors("const a: number = 'x';"); });`,
    });
    expect(r.results[0].error).toMatch(/TS2322 \(línea 1\)/);
  }, 30_000);

  test("un error de sintaxis en TS se informa con el archivo", async () => {
    const r = await runWithBrowserRunner({ "/a.ts": "export const = ;", "/a.test.ts": `import "./a"; test("x", () => {});` });
    expect(r.error).toContain("/a.ts");
  });

  test("las pruebas de JavaScript puro no cargan TypeScript ni React", async () => {
    const calls: string[] = [];
    const { runTestFiles } = await import("./core");
    const r = await runTestFiles(
      { "/a.js": "export const a = 1;", "/a.test.js": `import { a } from "./a"; test("x", () => expect(a).toBe(1));` },
      {
        makeUrl: (code) => `data:text/javascript;base64,${Buffer.from(code).toString("base64")}`,
        importModule: (url) => import(/* @vite-ignore */ url),
        env: {
          loadTranspiler: () => (calls.push("sucrase"), Promise.reject(new Error("no"))),
          loadExternal: () => (calls.push("externo"), Promise.reject(new Error("no"))),
          loadTypeChecker: () => (calls.push("typescript"), Promise.reject(new Error("no"))),
        },
      },
    );
    expect(allPassed(r)).toBe(true);
    expect(calls).toEqual([]);
  });

  test("un import relativo inexistente da un error claro", async () => {
    const r = await runWithBrowserRunner({ "/a.test.ts": `import { x } from "./nada"; test("x", () => x);` });
    expect(r.error).toContain('no existe el archivo importado "./nada"');
  });

  test("sin env, un ejercicio TS da un error claro", async () => {
    const { runTestFiles } = await import("./core");
    const r = await runTestFiles(
      { "/a.ts": "export const a: number = 1;", "/a.test.ts": `test("x", () => {});` },
      { makeUrl: (c) => c, importModule: async () => ({}) },
    );
    expect(r.error).toContain("TypeScript");
  });
});
