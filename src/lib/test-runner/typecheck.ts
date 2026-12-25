/**
 * Comprobación de tipos con el compilador real de TypeScript sobre un sistema de archivos
 * virtual. Es independiente del entorno: recibe el módulo `typescript` y los `lib.*.d.ts`.
 */
import type * as TS from "typescript";

export type Diagnostic = { code: number; message: string; line: number; file: string };
/** Versiones de ECMAScript admitidas en `target` y `lib` (lista cerrada). */
export const ES_TARGETS = ["es5", "es2015", "es2016", "es2017", "es2018", "es2019", "es2020", "es2021", "es2022", "es2023", "es2024", "esnext"] as const;
export type EsTarget = (typeof ES_TARGETS)[number];
export const LIB_NAMES = [...ES_TARGETS, "dom", "dom.iterable"] as const;
export type LibName = (typeof LIB_NAMES)[number];

/** Opciones booleanas del compilador que se pueden activar/desactivar desde un test. */
export const BOOLEAN_OPTIONS = [
  "dom",
  "strict",
  "noUncheckedIndexedAccess",
  "exactOptionalPropertyTypes",
  "noImplicitAny",
  "strictNullChecks",
  "noImplicitReturns",
  "noFallthroughCasesInSwitch",
  "noUnusedLocals",
  "noUnusedParameters",
  "verbatimModuleSyntax",
  "isolatedModules",
  "erasableSyntaxOnly",
] as const;

export type DiagnoseOptions = Partial<Record<(typeof BOOLEAN_OPTIONS)[number], boolean>> & {
  /** Versión de ECMAScript (por defecto "es2022"). Determina también la librería por defecto. */
  target?: EsTarget;
  /** Librerías explícitas (p. ej. `["es2020", "dom"]`). Sustituye a la derivada de `target`/`dom`. */
  lib?: LibName[];
};

const KNOWN_OPTIONS = [...BOOLEAN_OPTIONS, "target", "lib"];

function validateOptions(options: Record<string, unknown>) {
  const list = (xs: readonly string[]) => xs.map((x) => `"${x}"`).join(", ");
  for (const [key, value] of Object.entries(options)) {
    if (value === undefined) continue;
    if (!KNOWN_OPTIONS.includes(key))
      throw new Error(`opción de tipos desconocida "${key}". Opciones admitidas: ${KNOWN_OPTIONS.join(", ")}`);
    if ((BOOLEAN_OPTIONS as readonly string[]).includes(key)) {
      if (typeof value !== "boolean") throw new Error(`la opción de tipos "${key}" debe ser true o false`);
    } else if (key === "target") {
      if (!(ES_TARGETS as readonly unknown[]).includes(value)) throw new Error(`target ${JSON.stringify(value)} no admitido. Valores: ${list(ES_TARGETS)}`);
    } else if (!Array.isArray(value)) throw new Error(`la opción de tipos "lib" debe ser una lista de nombres`);
    else
      for (const name of value)
        if (!(LIB_NAMES as readonly unknown[]).includes(name)) throw new Error(`lib ${JSON.stringify(name)} no admitida. Valores: ${list(LIB_NAMES)}`);
  }
}

export type TypeChecker = {
  diagnose(files: Readonly<Record<string, string>>, options?: DiagnoseOptions): Promise<Diagnostic[]>;
};

/** Carga los `lib.*.d.ts` de un conjunto (`dom` incluye `dom.iterable`). */
type LoadLibs = (set: Exclude<LibName, "dom.iterable">) => Promise<Record<string, string>>;

const norm = (p: string) => (p.startsWith("/") ? p : `/${p}`);

export function createTypeChecker(ts: typeof TS, loadLibs: LoadLibs): TypeChecker {
  // Los SourceFile de las librerías (cientos de KB) se parsean una sola vez y se reutilizan.
  const libFiles = new Map<string, TS.SourceFile>();
  const loaded = new Set<string>();

  async function ensureLibs(names: readonly LibName[]) {
    for (const name of names) {
      const set = name === "dom.iterable" ? "dom" : name;
      if (loaded.has(set)) continue;
      const files = await loadLibs(set);
      for (const [file, text] of Object.entries(files))
        libFiles.set(`/lib/${file}`, ts.createSourceFile(`/lib/${file}`, text, ts.ScriptTarget.ES2022));
      loaded.add(set);
    }
  }

  return {
    async diagnose(input, opts = {}) {
      validateOptions(opts);
      const { dom = false, strict = true, target = "es2022", lib, ...flags } = opts;
      const libs: LibName[] = lib ?? [target, ...(dom ? (["dom"] as const) : [])];
      await ensureLibs(libs);
      const sources = new Map(Object.entries(input).map(([p, code]) => [norm(p), code]));
      const options: TS.CompilerOptions = {
        target: ts.ScriptTarget[target === "esnext" ? "ESNext" : (target.toUpperCase() as "ES2022")],
        module: ts.ModuleKind.ESNext,
        moduleResolution: ts.ModuleResolutionKind.Bundler,
        strict,
        ...flags,
        noEmit: true,
        skipLibCheck: true,
        types: [],
        noLib: false,
        lib: libs.map((name) => `lib.${name}.d.ts`),
        jsx: ts.JsxEmit.Preserve,
      };
      const host: TS.CompilerHost = {
        getSourceFile(name, languageVersion) {
          const lib = libFiles.get(name);
          if (lib) return lib;
          const code = sources.get(name);
          return code === undefined ? undefined : ts.createSourceFile(name, code, languageVersion);
        },
        getDefaultLibFileName: () => `/lib/lib.${target}.d.ts`,
        getDefaultLibLocation: () => "/lib",
        writeFile: () => {},
        getCurrentDirectory: () => "/",
        getCanonicalFileName: (f) => f,
        useCaseSensitiveFileNames: () => true,
        getNewLine: () => "\n",
        fileExists: (f) => sources.has(f) || libFiles.has(f),
        readFile: (f) => sources.get(f),
        directoryExists: (d) => d === "/" || d === "/lib",
      };
      const program = ts.createProgram([...sources.keys()], options, host);
      const out: Diagnostic[] = [];
      for (const sf of program.getSourceFiles().filter((f) => sources.has(f.fileName))) {
        for (const d of [...program.getSyntacticDiagnostics(sf), ...program.getSemanticDiagnostics(sf)]) {
          const line = d.file && d.start !== undefined ? d.file.getLineAndCharacterOfPosition(d.start).line + 1 : 0;
          out.push({
            code: d.code,
            message: ts.flattenDiagnosticMessageText(d.messageText, "\n"),
            line,
            file: sf.fileName,
          });
        }
      }
      return out;
    },
  };
}
