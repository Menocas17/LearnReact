/**
 * Soporte de TypeScript y React/JSX para los ejercicios. Todo se carga de forma perezosa
 * (import dinámico): una página o un ejercicio que no lo necesita no descarga nada.
 *
 *  - Transpilación (TS/JSX → JS): sucrase (~48 KB gzip), sin comprobar tipos.
 *  - Comprobación de tipos: el compilador `typescript` (~1,6 MB gzip), solo si el test la pide.
 *  - React: `react` y `react-dom/server`, empaquetados desde el propio proyecto.
 */
import { createTypeChecker, type LibName, type TypeChecker } from "./typecheck";

export type LibSet = Exclude<LibName, "dom.iterable">;

export type LanguageEnv = {
  loadTranspiler(): Promise<(path: string, code: string) => string>;
  loadExternal(name: string): Promise<Record<string, unknown>>;
  loadTypeChecker(): Promise<TypeChecker>;
};

/** Módulos «bare» que el código del alumno puede importar. */
export const externalModules = [
  "react",
  "react/jsx-runtime",
  "react/jsx-dev-runtime",
  "react-dom",
  "react-dom/server",
  "react-dom/client",
  "learnreact/dom",
] as const;

export const needsTranspile = (path: string) => /\.(?:tsx?|jsx|mts)$/.test(path);

export function createLanguageEnv(
  loadLibs: (set: LibSet) => Promise<Record<string, string>>,
  /** Cargador alternativo del compilador de TypeScript (el runner aislado no puede hacer `import()` de él). */
  loadTypescript: () => Promise<typeof import("typescript")> = () => import("typescript").then((ns) => (ns as { default?: typeof import("typescript") }).default ?? ns),
): LanguageEnv {
  let transpiler: Promise<(path: string, code: string) => string> | undefined;
  let checker: Promise<TypeChecker> | undefined;
  const externals = new Map<string, Promise<Record<string, unknown>>>();

  const load = (name: string): Promise<unknown> => {
    switch (name) {
      case "react": return import("react");
      case "react/jsx-runtime": return import("react/jsx-runtime");
      case "react/jsx-dev-runtime": return import("react/jsx-dev-runtime");
      case "react-dom": return import("react-dom");
      case "react-dom/server": return import("react-dom/server");
      // React lee window/document al cargarse: el DOM se instala antes (ver dom-env.ts).
      case "react-dom/client": return import("./dom-env").then(() => import("react-dom/client"));
      case "learnreact/dom": return import("./dom");
      default: throw new Error(`El módulo "${name}" no está disponible en los ejercicios`);
    }
  };

  return {
    loadTranspiler() {
      transpiler ??= import("sucrase").then(({ transform }) => (path, code) => {
        const transforms: ("typescript" | "jsx")[] = path.endsWith(".ts") || path.endsWith(".mts") ? ["typescript"] : path.endsWith(".jsx") ? ["jsx"] : ["typescript", "jsx"];
        return transform(code, { transforms, jsxRuntime: "automatic", production: true, filePath: path }).code;
      });
      return transpiler;
    },
    loadExternal(name) {
      let p = externals.get(name);
      if (!p) {
        p = Promise.resolve(load(name)).then((ns) => {
          const m = ns as Record<string, unknown>;
          const inner = m.default;
          // CJS interop: las exportaciones nombradas pueden estar en `default`.
          return typeof inner === "object" && inner !== null ? { ...inner, ...m } : m;
        });
        externals.set(name, p);
      }
      return p;
    },
    loadTypeChecker() {
      checker ??= loadTypescript().then((ns) => createTypeChecker(ns, loadLibs));
      return checker;
    },
  };
}
