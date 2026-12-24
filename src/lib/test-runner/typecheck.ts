/**
 * Comprobación de tipos con el compilador real de TypeScript sobre un sistema de archivos
 * virtual. Es independiente del entorno: recibe el módulo `typescript` y los `lib.*.d.ts`.
 */
import type * as TS from "typescript";

export type Diagnostic = { code: number; message: string; line: number; file: string };
export type DiagnoseOptions = {
  /** Añade lib.dom (window, document…). Por defecto solo ES2022. */
  dom?: boolean;
  /** `strict` (por defecto true). */
  strict?: boolean;
};

export type TypeChecker = {
  diagnose(files: Readonly<Record<string, string>>, options?: DiagnoseOptions): Promise<Diagnostic[]>;
};

type LoadLibs = (set: "es2022" | "dom") => Promise<Record<string, string>>;

const norm = (p: string) => (p.startsWith("/") ? p : `/${p}`);

export function createTypeChecker(ts: typeof TS, loadLibs: LoadLibs): TypeChecker {
  // Los SourceFile de las librerías (cientos de KB) se parsean una sola vez y se reutilizan.
  const libFiles = new Map<string, TS.SourceFile>();
  const loaded = new Set<string>();

  async function ensureLibs(dom: boolean) {
    for (const set of dom ? (["es2022", "dom"] as const) : (["es2022"] as const)) {
      if (loaded.has(set)) continue;
      const files = await loadLibs(set);
      for (const [name, text] of Object.entries(files))
        libFiles.set(`/lib/${name}`, ts.createSourceFile(`/lib/${name}`, text, ts.ScriptTarget.ES2022));
      loaded.add(set);
    }
  }

  return {
    async diagnose(input, { dom = false, strict = true } = {}) {
      await ensureLibs(dom);
      const sources = new Map(Object.entries(input).map(([p, code]) => [norm(p), code]));
      const options: TS.CompilerOptions = {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.ESNext,
        moduleResolution: ts.ModuleResolutionKind.Bundler,
        strict,
        noEmit: true,
        skipLibCheck: true,
        types: [],
        noLib: false,
        lib: ["lib.es2022.d.ts", ...(dom ? ["lib.dom.d.ts", "lib.dom.iterable.d.ts"] : [])],
        jsx: ts.JsxEmit.Preserve,
      };
      const host: TS.CompilerHost = {
        getSourceFile(name, languageVersion) {
          const lib = libFiles.get(name);
          if (lib) return lib;
          const code = sources.get(name);
          return code === undefined ? undefined : ts.createSourceFile(name, code, languageVersion);
        },
        getDefaultLibFileName: () => "/lib/lib.es2022.d.ts",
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
