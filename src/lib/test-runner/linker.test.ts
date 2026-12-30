import { describe, expect, test } from "vitest";
import { allPassed, runWithBrowserRunner } from "../../../scripts/lib/run-in-browser-runner";
import { findImports } from "./imports";

const specs = (code: string) => findImports(code).map((i) => i.spec);

describe("findImports: solo imports reales", () => {
  test("detecta from, import de efectos, export from e import() dinámico", () => {
    const code = [
      `import a from "./a";`,
      `import { b } from './b';`,
      `import "./c";`,
      `export * from "./d";`,
      `export { e } from './e';`,
      `const f = await import("./f");`,
      `const g = import('./g')`,
    ].join("\n");
    expect(specs(code)).toEqual(["./a", "./b", "./c", "./d", "./e", "./f", "./g"]);
  });

  test("ignora cadenas con comillas simples, dobles y backticks", () => {
    const code = [
      `const a = 'import x from "./x"';`,
      `const b = "import y from './y'";`,
      "const c = `import z from \"./z\"`;",
      `const d = "from './w'";`,
    ].join("\n");
    expect(specs(code)).toEqual([]);
  });

  test("ignora plantillas con ${} pero ve el código dentro de la interpolación", () => {
    const code = "const a = `import x from \"./x\" ${1 + 1} from \"./y\"`;\nconst b = `${await import(\"./real\")} import q from './q'`;\nconst c = `${`anidada from './n'`}`;";
    expect(specs(code)).toEqual(["./real"]);
  });

  test("ignora comentarios", () => {
    const code = `// import a from "./a"\n/* import b from "./b"\n from "./bb" */\nimport c from "./c"; // from "./cc"`;
    expect(specs(code)).toEqual(["./c"]);
  });

  test("ignora regex y escapes en cadenas", () => {
    const code = `const r = /"\\/\\/ from "x"/; const s = "a \\" from \\"./s\\" "; import t from "./t";`;
    expect(specs(code)).toEqual(["./t"]);
  });

  test("no confunde propiedades ni identificadores con import/from", () => {
    const code = `obj.import("./a"); const from = "./b"; x.from("./c"); import d from "./d";`;
    expect(specs(code)).toEqual(["./d"]);
  });

  test("devuelve posiciones exactas de la cadena", () => {
    const code = `x = 1; import a from './a';`;
    const [i] = findImports(code);
    expect(code.slice(i.start, i.end)).toBe(`'./a'`);
  });
});

describe("runner: enlazador y cadenas", () => {
  test("un import dentro de una cadena de un test no se reescribe", async () => {
    const r = await runWithBrowserRunner({
      "/solucion.ts": "export const n: number = 1;",
      "/t.test.ts": [
        `import { n } from "./solucion";`,
        `test("cadena con comillas dobles", async () => {`,
        `  await expectNoTypeErrors({ "/a.ts": "export const x: number = 1;", "/b.ts": 'import { x } from "./a"; export const y: number = x;' });`,
        `});`,
        `test("cadena con comillas simples", async () => {`,
        `  await expectNoTypeErrors({ "/a.ts": "export const x: number = 1;", "/b.ts": "import { x } from './a'; export const y: number = x;" });`,
        `});`,
        `test("plantilla con interpolación", async () => {`,
        "  const name = 'x';",
        "  await expectNoTypeErrors({ '/a.ts': `export const ${name}: number = 1;`, '/b.ts': `import { ${name} } from \"./a\"; export const y: number = ${name};` });",
        `});`,
        `test("import de la solución dentro de una cadena", async () => {`,
        `  await expectTypeError({ "/solucion.ts": "export const n: number = 1;", "/b.ts": 'import { n } from "./solucion"; export const s: string = n;' }, 2322);`,
        `  const d = await diagnostics('import { n } from "./solucion"; export const s = n;');`,
        `  expect(d.map((x) => x.message).join()).toContain("'./solucion'");`,
        `  expect(n).toBe(1);`,
        `});`,
        `// import { n } from "./solucion" en un comentario`,
      ].join("\n"),
    });
    expect(r.error).toBeUndefined();
    expect(r.results.filter((t) => !t.passed)).toEqual([]);
    expect(r.results).toHaveLength(4);
  }, 30_000);

  test("from 'react' dentro de una cadena no carga ni reescribe React", async () => {
    const r = await runWithBrowserRunner({
      "/t.test.ts": `import { createElement } from "react";
test("x", async () => {
  const d = await diagnostics('import { useState } from "react"; export const a = useState;');
  expect(d.map((x) => x.message).join()).toContain("'react'");
  expect(typeof createElement).toBe("function");
});`,
    });
    expect(r.error).toBeUndefined();
    expect(allPassed(r)).toBe(true);
  }, 30_000);

  test("los imports reales (relativos, type, export from, dinámicos) siguen funcionando", async () => {
    const r = await runWithBrowserRunner({
      "/a.ts": "export const a = 1; export type T = number; export default 5;",
      "/idx.ts": `export * from "./a"; export { a as aa } from "./a";`,
      "/t.test.ts": [
        `import type { T } from "./a";`,
        `import def, { a } from "./a";`,
        `import { aa } from "./idx";`,
        `import "./a";`,
        `test("reales", async () => {`,
        `  const t: T = 2;`,
        `  const dyn = await import("./a");`,
        `  expect([def, a, aa, t, dyn.a]).toEqual([5, 1, 1, 2, 1]);`,
        `});`,
      ].join("\n"),
    });
    expect(r.error).toBeUndefined();
    expect(allPassed(r)).toBe(true);
  }, 30_000);
});

describe("runner: ejecución fresca", () => {
  test("dos ejecuciones con el mismo texto de tests registran los mismos tests", async () => {
    const files = { "/t.test.ts": `test("uno", () => expect(1).toBe(1)); test("dos", () => expect(1).toBe(2));` };
    const a = await runWithBrowserRunner(files);
    const b = await runWithBrowserRunner(files);
    expect(a.results.map((t) => t.passed)).toEqual([true, false]);
    expect(b.results.map((t) => t.passed)).toEqual([true, false]);
  });

  test("un módulo del alumno con el mismo texto no comparte estado entre ejecuciones", async () => {
    const files = {
      "/c.ts": "let n = 0; export const next = () => ++n;",
      "/t.test.ts": `import { next } from "./c"; test("x", () => expect(next()).toBe(1));`,
    };
    expect(allPassed(await runWithBrowserRunner(files))).toBe(true);
    expect(allPassed(await runWithBrowserRunner(files))).toBe(true);
  });
});

describe("runner: opciones del compilador", () => {
  const run = (body: string) => runWithBrowserRunner({ "/t.test.ts": body });

  test("noUncheckedIndexedAccess", async () => {
    const r = await run(`test("x", async () => {
  const code = "const a: number[] = [1]; export const b: number = a[0];";
  await expectNoTypeErrors(code);
  await expectTypeError(code, 2322, { noUncheckedIndexedAccess: true });
});`);
    expect(r.results.filter((t) => !t.passed)).toEqual([]);
    expect(r.results).toHaveLength(1);
  }, 30_000);

  test("exactOptionalPropertyTypes, noImplicitAny y strictNullChecks", async () => {
    const r = await run(`test("exact", async () => {
  const code = "interface A { x?: number } export const a: A = { x: undefined };";
  await expectNoTypeErrors(code);
  await expectTypeError(code, 2375, { exactOptionalPropertyTypes: true });
});
test("noImplicitAny", async () => {
  const code = "export function f(x) { return x; }";
  await expectTypeError(code, 7006);
  await expectNoTypeErrors(code, { noImplicitAny: false });
});
test("strictNullChecks", async () => {
  const code = "export const a: string = null;";
  await expectTypeError(code, 2322);
  await expectNoTypeErrors(code, { strictNullChecks: false });
});`);
    expect(r.results.filter((t) => !t.passed)).toEqual([]);
    expect(r.results).toHaveLength(3);
  }, 30_000);

  test("noImplicitReturns, noFallthroughCasesInSwitch, noUnusedLocals, noUnusedParameters", async () => {
    const r = await run(`test("a", async () => {
  await expectTypeError("export function f(x: number) { if (x) { return 1; } }", 7030, { noImplicitReturns: true });
  await expectTypeError("export function f(x: number) { switch (x) { case 1: x++; case 2: return 1; } return 0; }", 7029, { noFallthroughCasesInSwitch: true });
  await expectTypeError("export function f() { const a = 1; }", 6133, { noUnusedLocals: true });
  await expectTypeError("export function f(a: number) { return 1; }", 6133, { noUnusedParameters: true });
  await expectNoTypeErrors("export function f(a: number) { const b = 1; }");
});`);
    expect(r.results.filter((t) => !t.passed)).toEqual([]);
    expect(r.results).toHaveLength(1);
  }, 30_000);

  test("verbatimModuleSyntax, isolatedModules, erasableSyntaxOnly", async () => {
    const r = await run(`test("verbatim", async () => {
  const files = { "/a.ts": "export interface I { a: 1 }", "/b.ts": "import { I } from './a'; export const x: I = { a: 1 };" };
  await expectNoTypeErrors(files);
  await expectTypeError(files, 1484, { verbatimModuleSyntax: true });
});
test("isolatedModules", async () => {
  await expectTypeError("export const enum E { A }; export {}; type T = 1; export { T };", 1205, { isolatedModules: true });
});
test("erasable", async () => {
  await expectNoTypeErrors("export enum E { A }");
  await expectTypeError("export enum E { A }", 1294, { erasableSyntaxOnly: true });
});`);
    expect(r.results.filter((t) => !t.passed)).toEqual([]);
    expect(r.results).toHaveLength(3);
  }, 30_000);

  test("target y lib", async () => {
    const r = await run(`test("target", async () => {
  const code = "export const a = [1].at(0); export const b = Object.hasOwn({}, 'x');";
  await expectNoTypeErrors(code);
  await expectTypeError(code, 2550, { target: "es2020" });
  await expectTypeError("export const p = Promise.resolve(1);", 2585, { target: "es5" });
});
test("lib", async () => {
  await expectNoTypeErrors("export const t: string = document.title;", { lib: ["es2022", "dom"] });
  await expectTypeError("export const a = [1].includes(1);", 2550, { lib: ["es2015"] });
});`);
    expect(r.results.filter((t) => !t.passed)).toEqual([]);
    expect(r.results).toHaveLength(2);
  }, 60_000);

  test("opciones desconocidas o inválidas dan un error claro", async () => {
    const r = await run(`test("x", async () => { await diagnostics("export {}", { jsx: true }); });
test("y", async () => { await diagnostics("export {}", { target: "es9" }); });
test("z", async () => { await diagnostics("export {}", { lib: ["nada"] }); });
test("w", async () => { await diagnostics("export {}", { strict: "si" }); });`);
    expect(r.results[0].error).toContain('opción de tipos desconocida "jsx"');
    expect(r.results[0].error).toContain("noUncheckedIndexedAccess");
    expect(r.results[1].error).toContain('target "es9"');
    expect(r.results[2].error).toContain('lib "nada"');
    expect(r.results[3].error).toContain("strict");
  }, 30_000);
});
