import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "tools-vite-sin-tipos",
    kind: "opcion",
    concepts: ["tools.vite"],
    difficulty: "trampa",
    prompt:
      "Un proyecto Vite con TypeScript tiene `const edad: number = \"treinta\";` en un archivo `.ts` que sí se importa. Ejecutas `vite build` sin ningún otro paso. ¿Qué pasa con ese error de tipos?",
    options: opts(
      "El build falla con el error TS2322, igual que `tsc`",
      "El build avisa del error pero genera el paquete",
      "Vite transpila el archivo borrando los tipos sin comprobarlos: el build no se queja y el error solo lo detecta `tsc --noEmit` (o el editor)",
      "Vite comprueba los tipos solo en desarrollo, nunca en producción",
    ),
    correct: "c",
    explanation:
      "Vite transpila los `.ts` pero no los comprueba: su guía dice que asume que la comprobación de tipos la hace el IDE o el proceso de build, y recomienda ejecutar `tsc --noEmit` aparte. Por eso este proyecto tiene un script de typecheck separado del build, y por eso en CI se ejecutan ambos.",
  },
  {
    id: "tools-vite-prod-bundle",
    kind: "opcion",
    concepts: ["tools.vite"],
    difficulty: "base",
    prompt:
      "El servidor de desarrollo de Vite sirve tus módulos como ESM nativo, un archivo por petición. ¿Por qué `vite build` no hace lo mismo en producción?",
    options: opts(
      "Servir módulos sueltos en producción sigue siendo ineficiente por las idas y vueltas de red de los imports anidados; empaquetar permite además optimizar y dividir",
      "Porque los navegadores no entienden `import` y `export`",
      "Porque ESM no admite `import()` dinámico, que se necesita en producción",
      "Porque sin empaquetar el servidor de producción no puede aplicar HMR",
    ),
    correct: "a",
    explanation:
      "La guía de Vite lo dice así: enviar ESM sin empaquetar a producción es ineficiente por los viajes de red adicionales de los imports anidados, así que el build de producción sigue empaquetando (hoy con Rolldown; antes con Rollup). Los navegadores sí entienden ESM y `import()` dinámico; HMR es cosa del servidor de desarrollo, no de producción.",
  },
  {
    id: "tools-vite-modulo-una-vez",
    kind: "predecir",
    concepts: ["tools.vite"],
    difficulty: "trampa",
    prompt:
      "Un bundler (y el propio runtime de módulos) trata cada módulo como una unidad que se evalúa una sola vez. Aquí se simula con un módulo en una URL `data:`. ¿Qué imprime?",
    code: code("js", `
const url = "data:text/javascript,console.log('evaluado');export const x = 1;";
const a = await import(url);
const b = await import(url);
console.log(a === b, a.x);
`),
    options: opts(
      "evaluado\nevaluado\ntrue 1",
      "evaluado\ntrue 1",
      "evaluado\nfalse 1",
      "true 1",
    ),
    correct: "b",
    explanation:
      "El módulo se carga y se evalúa una vez; la segunda importación devuelve el mismo objeto de módulo (de ahí `true`). Por eso un bundler puede incluir cada módulo una sola vez en el paquete aunque lo importen veinte archivos, y por eso un módulo con efectos secundarios los ejecuta una única vez.",
  },
  {
    id: "tools-vite-efectos-secundarios",
    kind: "opcion",
    concepts: ["tools.vite"],
    difficulty: "trampa",
    prompt:
      "`analitica.js` registra un listener global al evaluarse y exporta `track`. Un archivo hace `import { track } from \"./analitica\"` pero nunca llama a `track`. ¿Qué hace por defecto Rollup (el bundler en el que se basó Vite durante años)?",
    options: opts(
      "Elimina todo el módulo: si no se usa ningún export, no se necesita",
      "Elimina `track` pero también el listener, porque ESM garantiza que los módulos no tienen efectos",
      "Falla el build con un error de import sin usar",
      "Conserva el módulo y su código con efectos: por defecto asume que importarlo puede tener efectos (`treeshake.moduleSideEffects` vale `true`); con `false` podría omitirlo si no usas nada de él",
    ),
    correct: "d",
    explanation:
      "La documentación de Rollup indica que `treeshake.moduleSideEffects` es `true` por defecto, y que con `false` asume que puede saltarse la evaluación de un módulo importado si no se usa ninguno de sus bindings. El tree shaking elimina lo que se puede probar que no hace nada; un listener que se registra al importar sí hace algo. Es la razón por la que un `import` aparentemente inocente puede inflar un bundle.",
  },
  {
    id: "tools-vite-next-turbopack",
    kind: "opcion",
    concepts: ["tools.vite"],
    difficulty: "base",
    prompt: "Este proyecto es Next.js 16. ¿Con qué bundler se compila por defecto y hace falta un `vite.config`?",
    options: opts(
      "Con Vite; `next.config.ts` solo lo configura",
      "Con Turbopack, el bundler por defecto de Next.js 16 (webpack solo si se pide con `--webpack`); no hay `vite.config`",
      "Con webpack; Turbopack solo existe para `next build`",
      "Con ninguno: Next.js sirve cada archivo como ESM nativo sin empaquetar",
    ),
    correct: "b",
    explanation:
      "La documentación de Next.js incluida en la versión instalada dice que Turbopack, escrito en Rust, es el bundler por defecto, y que se vuelve a webpack con `next dev --webpack` / `next build --webpack`. Además explica que Turbopack sí empaqueta en desarrollo, de forma optimizada, en lugar de apoyarse en ESM nativo del navegador como hace Vite. Vite es otro camino: SPAs, librerías y otros frameworks.",
  },
  {
    id: "tools-eslint-vs-prettier",
    kind: "opcion",
    concepts: ["tools.eslint-prettier"],
    difficulty: "base",
    prompt: "¿Qué reparto de trabajo describe bien la relación entre ESLint y Prettier?",
    options: opts(
      "ESLint analiza el código y señala problemas (un `useEffect` con dependencias que faltan, `==` en vez de `===`); Prettier no juzga: reimprime el código con un estilo uniforme (comillas, saltos de línea, ancho)",
      "Prettier detecta bugs y ESLint da formato; por eso se ejecutan en ese orden",
      "Hacen lo mismo y se elige uno según el equipo",
      "ESLint solo funciona con JavaScript y Prettier con TypeScript",
    ),
    correct: "a",
    explanation:
      "Un linter encuentra problemas de calidad y errores probables; un formateador solo decide la apariencia. La guía de Prettier lo resume: usa Prettier para formatear y los linters para la calidad del código, y desactiva las reglas de estilo del linter, que como mínimo sobran y pueden entrar en conflicto con Prettier (para eso existen configuraciones como eslint-config-prettier).",
  },
  {
    id: "tools-eslint-sin-flat-config",
    kind: "opcion",
    concepts: ["tools.eslint-prettier"],
    difficulty: "base",
    prompt:
      "En este proyecto (ESLint 9) alguien borra `eslint.config.mjs` y deja un `.eslintrc.json` con las mismas reglas. ¿Qué ocurre al ejecutar `eslint`?",
    options: opts(
      "Funciona igual: ESLint 9 busca primero `.eslintrc.*` y después `eslint.config.*`",
      "Funciona, pero solo con las reglas por defecto de ESLint",
      "Falla: ESLint no encuentra un `eslint.config.(js|mjs|cjs)`, porque desde ESLint 9 el archivo por defecto es la flat config",
      "Convierte el `.eslintrc.json` en flat config en memoria y avisa",
    ),
    correct: "c",
    explanation:
      "Se comprobó con el ESLint 9.39 instalado: sin `eslint.config.*` sale con el mensaje «ESLint couldn't find an eslint.config.(js|mjs|cjs) file. From ESLint v9.0.0, the default configuration file is now eslint.config.js». La flat config es un array de objetos que se aplican en orden; el archivo de este proyecto exporta uno con `defineConfig`.",
  },
  {
    id: "tools-eslint-fusion-orden",
    kind: "predecir",
    concepts: ["tools.eslint-prettier"],
    difficulty: "base",
    prompt:
      "Una flat config es un array de objetos y, cuando varios casan con un archivo, los posteriores ganan. Este código simula la fusión de las reglas en versión simplificada. ¿Qué imprime?",
    code: code("js", `
const configs = [
  { rules: { eqeqeq: "error", semi: "warn" } },
  { rules: { eqeqeq: "warn" } },
  { rules: { semi: "off", "no-var": "error" } },
];
const rules = Object.assign({}, ...configs.map((c) => c.rules));
console.log(Object.entries(rules).map(([k, v]) => k + "=" + v).join(","));
`),
    options: opts(
      "eqeqeq=error,semi=warn,no-var=error",
      "eqeqeq=warn,semi=warn,no-var=error",
      "eqeqeq=warn,semi=off",
      "eqeqeq=warn,semi=off,no-var=error",
    ),
    correct: "d",
    explanation:
      "Cada objeto posterior sustituye las reglas que repite y añade las nuevas: `eqeqeq` acaba en `warn`, `semi` en `off` y `no-var` se añade. Es una simplificación: en ESLint real, una severidad suelta posterior conserva las opciones que la regla ya tuviera (la pregunta siguiente lo comprueba).",
  },
  {
    id: "tools-eslint-severidad-opciones",
    kind: "opcion",
    concepts: ["tools.eslint-prettier"],
    difficulty: "trampa",
    prompt: "En una flat config, un objeto fija `eqeqeq: [\"error\", \"always\"]` y otro posterior, para `src/**`, fija `eqeqeq: \"warn\"`. Para un archivo de `src/`, ¿cuál es la regla efectiva?",
    options: opts(
      "`error` con la opción `always`: la primera definición no se puede sobrescribir",
      "`warn` conservando la opción `always`: una severidad suelta cambia el nivel y mantiene las opciones",
      "`warn` sin opciones: la segunda definición sustituye por completo a la primera",
      "Error de configuración: una regla no puede definirse dos veces",
    ),
    correct: "b",
    explanation:
      "Comprobado con `eslint --print-config` en el ESLint 9.39 instalado: la regla queda como severidad 1 (warn) con la opción `always`. La documentación lo explica: una cadena o número solo cambia la severidad y conserva las opciones ya configuradas; para cambiar las opciones hay que usar la forma de array.",
  },
  {
    id: "tools-eslint-hooks-en-ci",
    kind: "opcion",
    concepts: ["tools.eslint-prettier"],
    difficulty: "trampa",
    prompt:
      "El CI ejecuta `eslint` con la configuración de `eslint-config-next` de este proyecto. Una PR tiene (1) un `useEffect` al que le falta una dependencia y (2) una llamada a `useState` dentro de un `if`. ¿Qué ocurre?",
    options: opts(
      "Se reportan las dos cosas y el CI falla por (2): `react-hooks/rules-of-hooks` es un error, mientras que `react-hooks/exhaustive-deps` solo es un aviso",
      "Solo se reporta (2); `exhaustive-deps` no forma parte de la configuración de Next.js",
      "El CI pasa: los problemas de hooks son siempre avisos",
      "El CI falla por (1) y pasa (2), porque `exhaustive-deps` es la regla más estricta",
    ),
    correct: "a",
    explanation:
      "Se leyó la configuración cargada de `eslint-config-next` 16.4.6: `react-hooks/rules-of-hooks` está en `error` y `react-hooks/exhaustive-deps` en `warn`. Un aviso no cambia el código de salida de ESLint (se comprobó: un archivo con solo avisos sale con 0) y un error sí lo hace distinto de 0, así que el CI falla por el hook dentro del `if`. Por eso conviene leer los avisos aunque el CI esté en verde.",
  },
  {
    id: "tools-prettier-check-ci",
    kind: "opcion",
    concepts: ["tools.eslint-prettier"],
    difficulty: "base",
    prompt:
      "Quieres que el CI falle si alguien sube código sin formatear, sin que el CI modifique ningún archivo. ¿Qué haces?",
    options: opts(
      "Ejecutar `prettier --write .`: reescribe los archivos, así que el CI los deja formateados y pasa",
      "Confiar solo en un hook de pre-commit: nadie puede saltárselo",
      "Ejecutar `prettier --check .`: lista los archivos sin formatear y sale con código 1 si hay alguno, sin tocarlos",
      "Ejecutar `eslint --fix`, que da formato igual que Prettier",
    ),
    correct: "c",
    explanation:
      "La documentación de la CLI de Prettier indica que `--check` comprueba si los archivos están formateados (y devuelve 1 si no lo están, útil en CI), mientras que `--write` los reescribe. Un hook de pre-commit con lint-staged es cómodo para quien commitea, pero se puede saltar (`git commit --no-verify`) y no existe en todas las máquinas: la comprobación que no depende de nadie es la del CI.",
  },
];
