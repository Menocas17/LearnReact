import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "npm-orden-versiones",
    kind: "predecir",
    concepts: ["tools.node-npm"],
    difficulty: "trampa",
    prompt:
      "Una función de ordenar versiones \"a ojo\" frente a otra que compara cada número de la versión como número. ¿Qué imprime?",
    code: code("js", `
const versiones = ["1.10.0", "1.2.0", "1.9.0"];

const comoTexto = [...versiones].sort().join(" ");

const comoNumeros = [...versiones]
  .sort((a, b) => {
    const x = a.split(".").map(Number);
    const y = b.split(".").map(Number);
    for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
    return 0;
  })
  .join(" ");

console.log(comoTexto + " | " + comoNumeros);
`),
    options: opts(
      "1.10.0 1.2.0 1.9.0 | 1.2.0 1.9.0 1.10.0",
      "1.2.0 1.9.0 1.10.0 | 1.2.0 1.9.0 1.10.0",
      "1.10.0 1.2.0 1.9.0 | 1.10.0 1.9.0 1.2.0",
      "1.2.0 1.9.0 1.10.0 | 1.10.0 1.2.0 1.9.0",
    ),
    correct: "a",
    explanation:
      "sort() sin comparador ordena como texto, carácter a carácter: \"1.1…\" va antes que \"1.2…\", así que 1.10.0 queda el primero. Semver exige comparar major, minor y patch como números enteros (1.10.0 es posterior a 1.9.0). Por eso las herramientas usan un comparador de versiones y no el orden alfabético.",
  },
  {
    id: "npm-techo-caret-tilde",
    kind: "predecir",
    concepts: ["tools.node-npm"],
    difficulty: "trampa",
    prompt:
      "Esta función calcula la primera versión que un rango ya NO acepta (el techo). Sigue las reglas de rangos de npm para ^ y ~. ¿Qué imprime?",
    code: code("js", `
function techo(rango) {
  const op = rango[0];
  const [M, m, p] = rango.slice(1).split(".").map(Number);
  if (op === "~") return M + "." + (m + 1) + ".0";
  if (M > 0) return (M + 1) + ".0.0";
  if (m > 0) return "0." + (m + 1) + ".0";
  return "0.0." + (p + 1);
}

console.log(["^1.2.3", "^0.2.3", "^0.0.3", "~1.2.3"].map(techo).join(" "));
`),
    options: opts(
      "2.0.0 0.3.0 0.0.4 1.3.0",
      "2.0.0 1.0.0 0.1.0 1.3.0",
      "2.0.0 0.3.0 0.0.4 2.0.0",
      "2.0.0 0.3.0 0.1.0 1.3.0",
    ),
    correct: "a",
    explanation:
      "El caret permite cambios que no modifican el primer elemento distinto de cero de [major, minor, patch]: ^1.2.3 llega hasta antes de 2.0.0; ^0.2.3 hasta antes de 0.3.0; ^0.0.3 hasta antes de 0.0.4 (solo esa versión). La tilde permite cambios de parche cuando hay minor: ~1.2.3 llega hasta antes de 1.3.0. Esto es lo que documenta node-semver, el que usa npm.",
  },
  {
    id: "npm-prerelease-orden",
    kind: "predecir",
    concepts: ["tools.node-npm"],
    difficulty: "trampa",
    prompt:
      "Todas son la versión 1.0.0, con distintas prereleases. Este comparador sigue las reglas de precedencia de semver.org (los números se comparan como números y van antes que el texto; con prefijo igual, gana el que tiene más identificadores; sin prerelease es mayor que con ella). ¿Qué imprime?",
    code: code("js", `
const partir = (v) => {
  const i = v.indexOf("-");
  return i < 0 ? [] : v.slice(i + 1).split(".");
};
const ident = (a, b) => {
  const na = /^\\d+$/.test(a);
  const nb = /^\\d+$/.test(b);
  if (na && nb) return Number(a) - Number(b);
  if (na) return -1;
  if (nb) return 1;
  return a < b ? -1 : a > b ? 1 : 0;
};
function comparar(a, b) {
  const x = partir(a);
  const y = partir(b);
  if (x.length === 0 || y.length === 0) return y.length - x.length;
  for (let i = 0; i < Math.min(x.length, y.length); i++) {
    const r = ident(x[i], y[i]);
    if (r !== 0) return r;
  }
  return x.length - y.length;
}

const lista = ["1.0.0", "1.0.0-beta.11", "1.0.0-alpha.beta", "1.0.0-beta.2", "1.0.0-alpha", "1.0.0-rc.1", "1.0.0-beta", "1.0.0-alpha.1"];
console.log([...lista].sort(comparar).map((v) => v.replace("1.0.0-", "").replace("1.0.0", "final")).join(" < "));
`),
    options: opts(
      "alpha < alpha.1 < alpha.beta < beta < beta.2 < beta.11 < rc.1 < final",
      "alpha < alpha.1 < alpha.beta < beta < beta.11 < beta.2 < rc.1 < final",
      "final < alpha < alpha.1 < alpha.beta < beta < beta.2 < beta.11 < rc.1",
      "alpha < alpha.beta < alpha.1 < beta < beta.2 < beta.11 < rc.1 < final",
    ),
    correct: "a",
    explanation:
      "Es la cadena de ejemplo de la especificación. alpha va antes que alpha.1 (más identificadores gana con prefijo igual); alpha.1 antes que alpha.beta porque un identificador numérico es menor que uno alfanumérico; beta.2 antes que beta.11 porque los numéricos se comparan como números; y la versión sin prerelease es mayor que todas las prereleases de la misma versión.",
  },
  {
    id: "npm-esm-sin-require",
    kind: "predecir",
    concepts: ["tools.node-npm"],
    difficulty: "base",
    prompt:
      "Este archivo se ejecuta con Node como módulo ES (equivale a un .mjs, o a un .js en un paquete con \"type\": \"module\"). ¿Qué imprime?",
    code: code("js", `
console.log(typeof require, typeof module, typeof exports, typeof import.meta.url);
`),
    options: opts(
      "undefined undefined undefined string",
      "function object object string",
      "function undefined undefined string",
      "undefined undefined undefined undefined",
    ),
    correct: "a",
    explanation:
      "Según la documentación de Node, un módulo ES no tiene require, exports ni module.exports (si hace falta un require se construye con module.createRequire()). En cambio import.meta existe solo en módulos ES, y import.meta.url es la URL del archivo, una cadena. Cuál sistema usa un archivo lo decide la extensión (.mjs/.cjs) o el campo \"type\" del package.json más cercano.",
  },
  {
    id: "npm-leer-package-json",
    kind: "predecir",
    concepts: ["tools.node-npm"],
    difficulty: "base",
    prompt:
      "Un package.json (leído como texto y convertido a objeto) y un pequeño resumen. ¿Qué imprime?",
    code: code("js", `
const texto = \`{
  "scripts": { "dev": "next dev", "build": "next build" },
  "dependencies": { "react": "^19.0.0" },
  "devDependencies": { "typescript": "^5.0.0", "vitest": "^2.0.0" }
}\`;

const pkg = JSON.parse(texto);
const todas = { ...pkg.dependencies, ...pkg.devDependencies };

console.log(
  Object.keys(todas).length + " " +
  Object.keys(pkg.dependencies).join(",") + " " +
  Object.keys(pkg.scripts).join("/") + " " +
  (pkg.engines?.node ?? "sin engines"),
);
`),
    options: opts(
      "3 react dev/build sin engines",
      "1 react dev/build sin engines",
      "3 react,typescript,vitest dev/build sin engines",
      "Uncaught TypeError",
    ),
    correct: "a",
    explanation:
      "Mezcladas, dependencies y devDependencies suman tres paquetes; pero lo que va a producción (dependencies) es solo react. Los scripts se listan en el orden en que están escritos. El package.json no tiene engines, y pkg.engines?.node corta con undefined, así que ?? da el texto de reserva.",
  },
  {
    id: "npm-lockfile-fija",
    kind: "predecir",
    concepts: ["tools.node-npm"],
    difficulty: "trampa",
    prompt:
      "Un registro de paquetes simulado y una instalación que, si hay lockfile, usa la versión fijada; si no, elige la más alta que cumple el rango ^1.2.3 (simplificado: misma versión mayor y no inferior). Primero se instala con el registro del lunes y se guarda el lockfile; el viernes aparece una versión nueva. ¿Qué imprime?",
    code: code("js", `
const alta = (lista) => [...lista].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).at(-1);
const cumple = (v) => v.startsWith("1.") && v.localeCompare("1.2.3", undefined, { numeric: true }) >= 0;

function instalar(registro, lock) {
  return lock ?? alta(registro.filter(cumple));
}

const lunes = ["1.2.3", "1.2.9"];
const viernes = [...lunes, "1.4.0"];

const lock = instalar(lunes, null);        // se instala y se guarda
const conLock = instalar(viernes, lock);   // el viernes, con lockfile
const sinLock = instalar(viernes, null);   // el viernes, sin lockfile

console.log(lock + " " + conLock + " " + sinLock);
`),
    options: opts("1.2.9 1.2.9 1.4.0", "1.2.9 1.4.0 1.4.0", "1.2.9 1.2.9 1.2.9", "1.2.3 1.2.3 1.4.0"),
    correct: "a",
    explanation:
      "Un rango no es una versión: describe un conjunto, y cada instalación sin lockfile puede resolver a algo distinto según lo que haya publicado ese día. El lockfile guarda el resultado de la resolución y la siguiente instalación lo reutiliza, por lo que el viernes sigue instalando 1.2.9. Es la razón de que el lockfile se haga commit: todo el equipo y el CI instalan lo mismo.",
  },
  {
    id: "npm-dev-vs-deps",
    kind: "opcion",
    concepts: ["tools.node-npm"],
    difficulty: "base",
    prompt:
      "En una aplicación, ¿dónde queda cada paquete tras `npm install react` y `npm install -D vitest`?",
    options: opts(
      "react en dependencies y vitest en devDependencies",
      "Ambos en dependencies, porque -D solo cambia el orden de instalación",
      "react en devDependencies y vitest en dependencies",
      "Ambos en devDependencies, porque dependencies solo es para paquetes publicados en npm",
    ),
    correct: "a",
    explanation:
      "npm install guarda en dependencies por defecto, y --save-dev (-D) lo guarda en devDependencies. La documentación de package.json pide no poner en dependencies arneses de test, transpiladores ni herramientas de desarrollo: dependencies es lo que necesita tu código para ejecutarse, y devDependencies, lo que solo hace falta mientras desarrollas.",
  },
  {
    id: "npm-ci-vs-install",
    kind: "opcion",
    concepts: ["tools.node-npm"],
    difficulty: "trampa",
    prompt:
      "En el pipeline de CI quieres una instalación reproducible que falle de forma ruidosa si el package.json y el lockfile se han desincronizado. ¿Qué comando encaja y por qué?",
    options: opts(
      "npm install, porque reescribe el lockfile para que coincida y así nunca falla",
      "npm ci: exige un lockfile, borra node_modules antes de instalar, nunca escribe package.json ni el lockfile y termina con error si no coinciden",
      "npm update, porque instala siempre la última versión de todo",
      "npx, porque descarga los paquetes cada vez desde el registro",
    ),
    correct: "b",
    explanation:
      "Según la documentación, npm ci se parece a npm install pero exige un package-lock.json (o npm-shrinkwrap.json), elimina antes el node_modules existente, no escribe nunca el package.json ni el lockfile y sale con error si las dependencias no coinciden en lugar de actualizar el lockfile. Solo instala proyectos enteros, no paquetes sueltos.",
  },
  {
    id: "npm-engines-orientativo",
    kind: "opcion",
    concepts: ["tools.node-npm"],
    difficulty: "trampa",
    prompt:
      "Tu package.json declara \"engines\": { \"node\": \">=22\" }. Un compañero con Node 20 ejecuta tu proyecto. ¿Qué garantiza ese campo por sí solo?",
    options: opts(
      "Que Node se niegue a arrancar cualquier archivo del proyecto con una versión anterior",
      "Que npm instale automáticamente Node 22",
      "Es orientativo: según la documentación de npm solo produce advertencias, y únicamente cuando tu paquete se instala como dependencia; no cambia ni impide nada por sí solo",
      "Que el CI use siempre Node 22, sin configurar nada más",
    ),
    correct: "c",
    explanation:
      "La documentación de package.json describe engines como informativo (advisory only): solo avisa cuando el paquete se instala como dependencia. No instala ni selecciona la versión de Node (solo si se activa la opción engine-strict, npm se niega a instalar los paquetes cuyo engines no encaja). Para que un CI use una versión concreta hay que configurarlo explícitamente en el workflow o en el entorno.",
  },
  {
    id: "npm-npx-descarga",
    kind: "opcion",
    concepts: ["tools.node-npm"],
    difficulty: "trampa",
    prompt:
      "Ejecutas `npx create-algo-cool` y ese paquete no está en tu proyecto. ¿Qué ocurre y qué implica para la seguridad?",
    options: opts(
      "npx solo ejecuta programas que ya están instalados y falla si no los encuentra",
      "npx busca el paquete en el registro, lo guarda en la caché de npm tras mostrar un aviso de confirmación y ejecuta su código con tus permisos; por tanto, antes de aceptar hay que comprobar que el nombre es el del paquete que querías",
      "npx lo instala en dependencies de tu package.json para siempre",
      "npx ejecuta el paquete en un entorno aislado sin acceso a tus archivos",
    ),
    correct: "b",
    explanation:
      "La documentación explica que npx ejecuta un comando de un paquete local o remoto: los binarios de node_modules/.bin están en el PATH y, si el paquete pedido no está entre las dependencias, npx lo descarga a la caché y muestra un aviso antes (se puede suprimir con --yes o --no). Ejecutas código de un tercero con tus permisos; un nombre mal escrito puede ser otro paquete distinto.",
  },
  {
    id: "npm-audit-alcance",
    kind: "opcion",
    concepts: ["tools.node-npm"],
    difficulty: "base",
    prompt:
      "`npm audit` termina en tu proyecto con \"found 0 vulnerabilities\". ¿Qué se puede concluir?",
    options: opts(
      "Que ninguna dependencia contiene código malicioso",
      "Que el registro no conoce vulnerabilidades publicadas para las versiones de tu árbol de dependencias; no prueba que el código sea seguro ni que no haya fallos aún sin descubrir",
      "Que puedes dejar de revisar el lockfile",
      "Que todas las dependencias están en su última versión",
    ),
    correct: "b",
    explanation:
      "npm audit envía al registro una descripción de las dependencias y recibe un informe de vulnerabilidades conocidas. Lo que no está reportado no aparece; no demuestra ausencia de código malicioso ni de fallos aún no descubiertos, y nada tiene que ver con estar actualizado. Además, `npm audit fix` no puede arreglarlo todo: algunas vulnerabilidades requieren revisión manual.",
  },
];
