import { findImports } from "./imports";
import { externalModules, needsTranspile, type LanguageEnv } from "./lang";
import type { Diagnostic, DiagnoseOptions } from "./typecheck";

/**
 * Mini runner de tests compatible con el subconjunto de Jest/Vitest que usan los ejercicios.
 * Ejecuta los módulos de forma nativa: en el navegador dentro de un Web Worker con URLs blob, y
 * en Node (validación) con URLs data. Los archivos .ts/.tsx/.jsx se transpilan antes (sucrase) y
 * los tests pueden comprobar tipos con el compilador real (ver lang.ts y typecheck.ts).
 */

export type TestResult = { name: string; passed: boolean; error?: string };
export type RunResult = { results: TestResult[]; logs: string[]; error?: string };

type Files = Readonly<Record<string, string>>;
type Hook = () => unknown;
type TestCase = { name: string; fn: () => unknown; before: Hook[]; after: Hook[] };

export type RunOptions = {
  /** Convierte código fuente en una URL importable (blob: o data:). */
  makeUrl: (code: string) => string;
  importModule: (url: string) => Promise<unknown>;
  testTimeoutMs?: number;
  /** Soporte de TypeScript/React. Sin él, solo se admite JavaScript. */
  env?: LanguageEnv;
};

export const isTestFile = (path: string) => /\.test\.[jt]sx?$/.test(path);

// ---------------------------------------------------------------------------
// Formato y comparación

export function format(value: unknown, depth = 0): string {
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value === "bigint") return `${value}n`;
  if (Object.is(value, -0)) return "-0";
  if (typeof value === "function") return `[Function ${value.name || "anónima"}]`;
  if (typeof value === "symbol") return value.toString();
  if (value === null || typeof value !== "object") return String(value);
  if (depth > 3) return Array.isArray(value) ? "[…]" : "{…}";
  if (value instanceof Date) return `Date(${Number.isNaN(value.getTime()) ? "Invalid Date" : value.toISOString()})`;
  if (value instanceof RegExp) return String(value);
  if (value instanceof Error) return `${value.name}: ${value.message}`;
  if (value instanceof Map)
    return `Map {${[...value].map(([k, v]) => `${format(k, depth + 1)} => ${format(v, depth + 1)}`).join(", ")}}`;
  if (value instanceof Set) return `Set {${[...value].map((v) => format(v, depth + 1)).join(", ")}}`;
  if (Array.isArray(value)) return `[${value.map((v) => format(v, depth + 1)).join(", ")}]`;
  const entries = Object.entries(value).map(([k, v]) => `${k}: ${format(v, depth + 1)}`);
  return `{${entries.join(", ")}}`;
}

/** Igualdad de `toEqual`: recursiva, ignora propiedades con valor undefined y el prototipo. */
export function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (a instanceof Date || b instanceof Date)
    return a instanceof Date && b instanceof Date && Object.is(a.getTime(), b.getTime());
  if (a instanceof RegExp || b instanceof RegExp) return String(a) === String(b);
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a) && Array.isArray(b))
    return a.length === b.length && a.every((v, i) => deepEqual(v, b[i]));
  if (a instanceof Map || b instanceof Map) {
    if (!(a instanceof Map && b instanceof Map) || a.size !== b.size) return false;
    return [...a].every(([k, v]) => b.has(k) && deepEqual(v, b.get(k)));
  }
  if (a instanceof Set || b instanceof Set) {
    if (!(a instanceof Set && b instanceof Set) || a.size !== b.size) return false;
    return [...a].every((v) => b.has(v) || [...b].some((w) => deepEqual(v, w)));
  }
  const keys = (o: object) => Object.keys(o).filter((k) => (o as Record<string, unknown>)[k] !== undefined);
  const ka = keys(a);
  const kb = keys(b);
  return (
    ka.length === kb.length &&
    ka.every((k) => deepEqual((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]))
  );
}

// ---------------------------------------------------------------------------
// expect

class AssertionError extends Error {}

function throwMatches(error: unknown, expected: unknown): boolean {
  if (expected === undefined) return true;
  const message = error instanceof Error ? error.message : String(error);
  if (typeof expected === "string") return message.includes(expected);
  if (expected instanceof RegExp) return expected.test(message);
  if (typeof expected === "function") return error instanceof (expected as new () => unknown);
  if (expected instanceof Error) return message === expected.message;
  return false;
}

/** `toMatchObject`: cada propiedad de `expected` debe estar en `actual` (recursivo). */
function isSubset(actual: unknown, expected: unknown): boolean {
  if (typeof expected !== "object" || expected === null || typeof actual !== "object" || actual === null)
    return deepEqual(actual, expected);
  if (Array.isArray(expected)) return deepEqual(actual, expected);
  return Object.entries(expected).every(
    ([k, v]) => k in actual && isSubset((actual as Record<string, unknown>)[k], v),
  );
}

type Check = [ok: boolean, message: string];

function matchers(actual: unknown): Record<string, (...args: never[]) => Check> {
  const n = actual as number;
  return {
    toBe: (expected: unknown) => [Object.is(actual, expected), `se esperaba ${format(expected)} y se recibió ${format(actual)}`],
    toEqual: (expected: unknown) => [deepEqual(actual, expected), `se esperaba ${format(expected)} y se recibió ${format(actual)}`],
    toStrictEqual: (expected: unknown) => [deepEqual(actual, expected), `se esperaba ${format(expected)} y se recibió ${format(actual)}`],
    toBeNull: () => [actual === null, `se esperaba null y se recibió ${format(actual)}`],
    toBeUndefined: () => [actual === undefined, `se esperaba undefined y se recibió ${format(actual)}`],
    toBeDefined: () => [actual !== undefined, "se esperaba un valor definido"],
    toBeTruthy: () => [Boolean(actual), `se esperaba un valor truthy y se recibió ${format(actual)}`],
    toBeFalsy: () => [!actual, `se esperaba un valor falsy y se recibió ${format(actual)}`],
    toBeNaN: () => [Number.isNaN(actual), `se esperaba NaN y se recibió ${format(actual)}`],
    toBeGreaterThan: (e: number) => [n > e, `se esperaba > ${format(e)} y se recibió ${format(actual)}`],
    toBeGreaterThanOrEqual: (e: number) => [n >= e, `se esperaba >= ${format(e)} y se recibió ${format(actual)}`],
    toBeLessThan: (e: number) => [n < e, `se esperaba < ${format(e)} y se recibió ${format(actual)}`],
    toBeLessThanOrEqual: (e: number) => [n <= e, `se esperaba <= ${format(e)} y se recibió ${format(actual)}`],
    toBeCloseTo: (e: number, digits = 2) => [
      Math.abs(n - e) < 10 ** -digits / 2,
      `se esperaba un número cercano a ${format(e)} y se recibió ${format(actual)}`,
    ],
    toBeInstanceOf: (cls: new () => unknown) => [
      actual instanceof cls,
      `se esperaba una instancia de ${cls.name} y se recibió ${format(actual)}`,
    ],
    toHaveLength: (len: number) => [
      (actual as { length?: number } | null)?.length === len,
      `se esperaba longitud ${len} y se recibió ${format((actual as { length?: number } | null)?.length)}`,
    ],
    toContain: (item: unknown) => [
      typeof actual === "string" ? actual.includes(item as string) : Array.isArray(actual) && actual.includes(item),
      `se esperaba que ${format(actual)} contuviera ${format(item)}`,
    ],
    toHaveProperty: (key: string | string[], ...rest: unknown[]) => {
      const path = Array.isArray(key) ? key : key.split(".");
      let cur: unknown = actual;
      let found = true;
      for (const k of path) {
        if (cur !== null && cur !== undefined && Object(cur) === cur && k in (cur as object)) cur = (cur as Record<string, unknown>)[k];
        else {
          found = false;
          break;
        }
      }
      const ok = found && (rest.length === 0 || deepEqual(cur, rest[0]));
      return [ok, `se esperaba la propiedad ${path.join(".")}${rest.length ? ` con valor ${format(rest[0])}` : ""} en ${format(actual)}`];
    },
    toMatchObject: (expected: unknown) => [isSubset(actual, expected), `se esperaba que ${format(actual)} contuviera ${format(expected)}`],
    toMatch: (re: RegExp | string) => [
      typeof actual === "string" && (typeof re === "string" ? actual.includes(re) : re.test(actual)),
      `se esperaba que ${format(actual)} coincidiera con ${format(re)}`,
    ],
    toThrow: (expected?: unknown) => {
      if (typeof actual !== "function") return [false, "toThrow necesita una función"];
      try {
        (actual as () => unknown)();
      } catch (error) {
        return [throwMatches(error, expected), `lanzó ${format(error)}, que no coincide con ${format(expected)}`];
      }
      return [false, "se esperaba que lanzara un error y no lanzó nada"];
    },
  };
}

type Expectation = Record<string, (...args: unknown[]) => unknown>;

function build(actual: unknown, negate: boolean): Expectation {
  const out: Expectation = {};
  for (const [name, check] of Object.entries(matchers(actual))) {
    out[name] = (...args: unknown[]) => {
      const [ok, message] = (check as (...a: unknown[]) => Check)(...args);
      if (ok === negate) throw new AssertionError(negate ? `.not.${name}: no debía cumplirse (${message})` : message);
    };
  }
  return out;
}

function settled(promise: unknown, mode: "resolves" | "rejects", negate: boolean): Expectation {
  const out: Expectation = {};
  for (const name of Object.keys(matchers(undefined))) {
    out[name] = async (...args: unknown[]) => {
      let value: unknown;
      try {
        value = await promise;
      } catch (error) {
        if (mode === "resolves") throw new AssertionError(`se esperaba que se cumpliera y se rechazó con ${format(error)}`);
        // En .rejects.toThrow el "valor" es el error: se envuelve en una función que lo lanza.
        const subject = name === "toThrow" ? () => { throw error; } : error;
        return build(subject, negate)[name](...args);
      }
      if (mode === "rejects") throw new AssertionError(`se esperaba un rechazo y se cumplió con ${format(value)}`);
      return build(value, negate)[name](...args);
    };
  }
  return out;
}

function expect(actual: unknown) {
  return Object.assign(build(actual, false), {
    not: build(actual, true),
    resolves: Object.assign(settled(actual, "resolves", false), { not: settled(actual, "resolves", true) }),
    rejects: Object.assign(settled(actual, "rejects", false), { not: settled(actual, "rejects", true) }),
  });
}

// ---------------------------------------------------------------------------
// Carga de módulos

function normalize(path: string): string {
  const out: string[] = [];
  for (const part of path.split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") out.pop();
    else out.push(part);
  }
  return `/${out.join("/")}`;
}

const EXTENSIONS = ["", ".js", ".ts", ".tsx", ".jsx", "/index.js", "/index.ts", "/index.tsx"];

const identifier = /^[A-Za-z_$][\w$]*$/;

/** Módulo shim que reexporta un módulo ya cargado en el worker (react, react-dom/server…). */
function externalShim(registryKey: string, name: string, module: Record<string, unknown>): string {
  const keys = Object.keys(module).filter((k) => k !== "default" && identifier.test(k));
  return [
    `const m = globalThis.${registryKey}[${JSON.stringify(name)}];`,
    `export default m.default ?? m;`,
    ...keys.map((k) => `export const ${k} = m.${k};`),
  ].join("\n");
}

let runCounter = 0;
const nextRunId = () => `${Date.now().toString(36)}-${(runCounter++).toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

function linkModules(
  runId: string,
  files: Files,
  code: Readonly<Record<string, string>>,
  makeUrl: (code: string) => string,
  prelude: string,
  externalUrls: ReadonlyMap<string, string>,
  missing: string[],
) {
  const urls = new Map<string, string>();
  const resolve = (from: string, spec: string) => {
    const base = normalize(`${from.slice(0, from.lastIndexOf("/") + 1)}${spec}`);
    const candidates = EXTENSIONS.map((e) => `${base}${e}`);
    // `./util.js` puede referirse a `util.ts` (convención de TypeScript con ESM).
    if (/\.jsx?$/.test(base)) candidates.push(`${base.replace(/\.jsx?$/, "")}.ts`, `${base.replace(/\.jsx?$/, "")}.tsx`);
    return candidates.find((p) => p in files);
  };
  const link = (path: string, stack: string[]): string => {
    const cached = urls.get(path);
    if (cached) return cached;
    if (stack.includes(path)) throw new Error(`Import circular: ${[...stack, path].join(" → ")}`);
    // Solo se reescriben los imports reales: el texto dentro de cadenas, plantillas y comentarios
    // (p. ej. código que se pasa a `diagnostics`) se deja intacto.
    let linked = "";
    let last = 0;
    for (const { spec, start, end } of findImports(code[path])) {
      let replacement: string | undefined;
      if (/^\.{1,2}\//.test(spec)) {
        const target = resolve(path, spec);
        if (target) replacement = link(target, [...stack, path]);
        else missing.push(`${path}: no existe el archivo importado "${spec}"`);
      } else replacement = externalUrls.get(spec);
      if (replacement === undefined) continue;
      const quote = code[path][start];
      linked += `${code[path].slice(last, start)}${quote}${replacement}${quote}`;
      last = end;
    }
    linked += code[path].slice(last);
    // El comentario final es único por ejecución: evita que Node reutilice un módulo `data:` ya
    // evaluado (y con él sus tests registrados y su estado) cuando el texto coincide.
    const body = isTestFile(path) ? `${prelude}\n${linked}` : linked;
    const url = makeUrl(`${body}\n//# run=${runId}`);
    urls.set(path, url);
    return url;
  };
  return (path: string) => link(path, []);
}

// ---------------------------------------------------------------------------
// Ejecución

const message = (error: unknown) => (error instanceof Error ? error.message : format(error));

const EXTERNALS_KEY = "__learnReactExternals";
const usesTypeChecker = (code: string) => /\b(?:diagnostics|expectTypeError|expectNoTypeErrors)\s*\(/.test(code);

export async function runTestFiles(files: Files, options: RunOptions): Promise<RunResult> {
  const { makeUrl, importModule, testTimeoutMs = 5000, env } = options;
  const tests: TestCase[] = [];
  const logs: string[] = [];
  const scope = { names: [] as string[], before: [] as Hook[], after: [] as Hook[] };
  /** Comprobaciones asíncronas (tipos) lanzadas por el test en curso: se esperan al terminar. */
  let pending: Promise<unknown>[] = [];
  const track = <T,>(promise: Promise<T>) => {
    pending.push(promise);
    promise.catch(() => {});
    return promise;
  };

  const api = {
    describe(name: string, fn: () => void) {
      const saved = { ...scope, before: [...scope.before], after: [...scope.after] };
      scope.names = [...scope.names, name];
      try {
        fn();
      } finally {
        Object.assign(scope, saved);
      }
    },
    test(name: string, fn: () => unknown) {
      tests.push({ name: [...scope.names, name].join(" › "), fn, before: [...scope.before], after: [...scope.after] });
    },
    beforeEach: (fn: Hook) => void scope.before.push(fn),
    afterEach: (fn: Hook) => void scope.after.push(fn),
    expect,
  };

  const studentFiles = Object.fromEntries(Object.entries(files).filter(([p]) => !isTestFile(p)));
  const asFileMap = (input: string | Files): Files => (typeof input === "string" ? { "/main.ts": input } : input);
  const diagnostics = (input: string | Files, opts?: DiagnoseOptions): Promise<Diagnostic[]> =>
    track(
      (async () => {
        if (!env) throw new Error("La comprobación de tipos no está disponible en este entorno");
        return (await env.loadTypeChecker()).diagnose(asFileMap(input), opts);
      })(),
    );
  const fmtDiagnostics = (d: readonly Diagnostic[]) => d.map((x) => `TS${x.code} (línea ${x.line}): ${x.message}`).join("\n");
  const typeTools = {
    diagnostics,
    /** Los archivos del alumno (sin tests), para pasarlos a `diagnostics`. */
    studentFiles: () => ({ ...studentFiles }),
    expectNoTypeErrors: (input: string | Files, opts?: DiagnoseOptions) =>
      track(
        diagnostics(input, opts).then((d) => {
          if (d.length > 0) throw new AssertionError(`se esperaba que compilara sin errores de tipos y hay ${d.length}:\n${fmtDiagnostics(d)}`);
        }),
      ),
    expectTypeError: (input: string | Files, code: number, opts?: DiagnoseOptions) =>
      track(
        diagnostics(input, opts).then((d) => {
          if (!d.some((x) => x.code === code))
            throw new AssertionError(
              d.length === 0
                ? `se esperaba el error de tipos TS${code} y el código compila sin errores`
                : `se esperaba el error de tipos TS${code} y se obtuvo:\n${fmtDiagnostics(d)}`,
            );
        }),
      ),
  };
  const key = "__learnReactTests";
  (globalThis as Record<string, unknown>)[key] = { ...api, it: api.test, ...typeTools };
  const prelude = `const { describe, test, it, expect, beforeEach, afterEach, diagnostics, studentFiles, expectNoTypeErrors, expectTypeError } = globalThis.${key};`;

  const missing: string[] = [];
  try {
    // 1. TS/JSX → JS
    const code: Record<string, string> = {};
    const paths = Object.keys(files);
    if (paths.some(needsTranspile)) {
      if (!env) throw new Error("Este ejercicio usa TypeScript/JSX y el entorno no lo admite");
      const transpile = await env.loadTranspiler();
      for (const path of paths) {
        try {
          code[path] = needsTranspile(path) ? transpile(path, files[path]) : files[path];
        } catch (error) {
          throw new Error(`${path}: ${message(error)}`);
        }
      }
    } else Object.assign(code, files);

    // 2. Módulos externos (react, react-dom/server…): se cargan una vez y se reexportan por URL.
    const externalUrls = new Map<string, string>();
    const wanted = new Set<string>();
    for (const c of Object.values(code))
      for (const { spec } of findImports(c)) if ((externalModules as readonly string[]).includes(spec)) wanted.add(spec);
    if (wanted.size > 0) {
      if (!env) throw new Error("Este ejercicio importa React y el entorno no lo admite");
      const registry: Record<string, Record<string, unknown>> = {};
      (globalThis as Record<string, unknown>)[EXTERNALS_KEY] = registry;
      for (const name of wanted) {
        registry[name] = await env.loadExternal(name);
        externalUrls.set(name, makeUrl(externalShim(EXTERNALS_KEY, name, registry[name])));
      }
    }
    // 3. El compilador es pesado: se carga antes de medir el tiempo de cada test.
    if (env && Object.entries(files).some(([p, c]) => isTestFile(p) && usesTypeChecker(c))) await env.loadTypeChecker();

    const urlOf = linkModules(nextRunId(), files, code, makeUrl, prelude, externalUrls, missing);
    for (const path of paths.filter(isTestFile)) await importModule(urlOf(path));
  } catch (error) {
    const detail = missing.length > 0 ? `${missing.join("; ")} (${message(error)})` : message(error);
    return { results: [], logs, error: `No se pudo cargar el código: ${detail}` };
  }

  const results: TestResult[] = [];
  for (const t of tests) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      for (const hook of t.before) await hook();
      pending = [];
      await Promise.race([
        Promise.resolve()
          .then(t.fn)
          .then(() => Promise.all(pending)),
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error(`el test tardó más de ${testTimeoutMs / 1000} s`)), testTimeoutMs);
        }),
      ]);
      for (const hook of t.after) await hook();
      results.push({ name: t.name, passed: true });
    } catch (error) {
      results.push({ name: t.name, passed: false, error: message(error) });
    } finally {
      clearTimeout(timer);
    }
  }
  return { results, logs };
}
