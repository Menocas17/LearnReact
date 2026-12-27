import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "arq-resolver-relativo",
    kind: "predecir",
    concepts: ["eng.arquitectura", "js.modulos"],
    difficulty: "trampa",
    prompt:
      "Un comprobador de límites tiene que saber a qué archivo apunta cada import antes de decidir si cruza una frontera. ¿Qué imprime?",
    code: code("js", `
import { posix } from "node:path";

const archivo = "src/features/catalog/ui/Card.tsx";
const importa = ["../../cart/internal/store", "./Price", "../index", "@/shared/format"];

function resolver(desde, especificador) {
  if (especificador.startsWith("@/")) return "src/" + especificador.slice(2);
  return posix.join(posix.dirname(desde), especificador);
}

for (const especificador of importa) console.log(resolver(archivo, especificador));
`),
    options: opts(
      "src/features/catalog/cart/internal/store\nsrc/features/catalog/ui/Card.tsx/Price\nsrc/features/catalog/ui/index\nsrc/shared/format",
      "src/features/cart/internal/store\nsrc/features/catalog/ui/Price\nsrc/features/catalog/index\nsrc/shared/format",
      "src/features/cart/internal/store\nsrc/features/catalog/ui/Price\nsrc/features/catalog/ui/index\nsrc/shared/format",
      "src/features/catalog/cart/internal/store\nsrc/features/catalog/ui/Price\nsrc/features/catalog/index\nsrc/shared/format",
    ),
    correct: "b",
    explanation:
      "Los imports relativos se resuelven desde el directorio del archivo (posix.dirname), no desde el archivo: desde src/features/catalog/ui, \"../../\" sube a src/features, de ahí \"cart/internal/store\". \"./Price\" se queda en ui y \"../index\" sube un nivel, a src/features/catalog/index. El alias \"@/\" es src/ (en este proyecto, el paths de tsconfig). Por eso un patrón de texto como \"../*\" no basta para detectar el cruce desde una subcarpeta: hay que resolver la ruta.",
  },
  {
    id: "arq-api-publica",
    kind: "opcion",
    concepts: ["eng.arquitectura"],
    difficulty: "base",
    prompt:
      "Ticket: \"Renombré rawItems a lines en la tienda del carrito y se rompió el catálogo\". El catálogo hacía `import { rawItems } from \"@/features/cart/internal/store\"`. ¿Cuál es el problema de fondo y qué lo arregla?",
    options: opts(
      "El problema es el nombre rawItems; basta con avisar al equipo del catálogo antes de renombrar cualquier cosa.",
      "El catálogo debería tener su propia copia del almacén del carrito para no depender de nadie.",
      "Los imports con alias son frágiles; hay que volver a imports relativos.",
      "La feature del carrito dejó que otros dependieran de sus detalles internos; hay que decidir una API pública (su index) y que lo demás solo se pueda importar por ahí.",
    ),
    correct: "d",
    explanation:
      "Cuando otra feature importa un archivo interno, ese archivo pasa a ser parte de hecho de la API del carrito, y ya no se puede refactorizar sin romper a quien lo usa. La solución es acordar qué exporta la feature (su index.ts) y comprobar con una regla que nadie más entre por la puerta de servicio. Avisar a mano no escala, copiar el estado duplica la fuente de verdad y el alias no es la causa: un import relativo profundo causaría el mismo acoplamiento.",
  },
  {
    id: "arq-patron-eslint",
    kind: "opcion",
    concepts: ["eng.arquitectura"],
    difficulty: "base",
    prompt:
      "El proyecto configura ESLint con `no-restricted-imports` y `patterns: [{ group: [\"@/features/*/*\"] }]`. ¿Cuál de estos imports, escrito en src/app/page.ts, marca la regla?",
    options: opts(
      "import { rawItems } from \"@/features/cart/internal/store\";",
      "import { addToCart } from \"@/features/cart\";",
      "import { format } from \"@/shared/format\";",
      "import { listProducts } from \"@/features/catalog\";",
    ),
    correct: "a",
    explanation:
      "El patrón es de estilo gitignore: \"@/features/*/*\" casa con una carpeta de feature más algo dentro (cart/internal/store). \"@/features/cart\" solo tiene un nivel tras features, así que es la API pública y pasa; los de shared tampoco coinciden. Se ejecutó con ESLint 9.39 y typescript-eslint: solo el import profundo da error.",
  },
  {
    id: "arq-regla-sobrescrita",
    kind: "opcion",
    concepts: ["eng.arquitectura"],
    difficulty: "trampa",
    prompt:
      "La config tiene dos objetos. El primero, para src/**/*.ts, restringe patterns [\"@/features/*/*\"] con no-restricted-imports. El segundo, solo para src/features/*/*.ts, añade la misma regla pero con patterns [\"../*\"]. Tras añadir el segundo, `import { rawItems } from \"@/features/cart/internal/store\"` dentro de src/features/catalog/products.ts deja de dar error. ¿Por qué?",
    options: opts(
      "ESLint ignora los alias dentro de las carpetas que tienen un objeto de config propio.",
      "Los patrones se aplican en orden y el segundo \"gana\" solo cuando el primero y el segundo coinciden en el mismo import.",
      "Al configurar la misma regla en un objeto posterior, sus opciones sustituyen a las del anterior en vez de sumarse; hay que repetir el patrón del alias en el segundo objeto.",
      "no-restricted-imports solo admite un grupo de patterns por proyecto y descarta el primero.",
    ),
    correct: "c",
    explanation:
      "En la configuración plana, cuando varios objetos aplican a un archivo se fusionan y el posterior sobrescribe en caso de conflicto (doc de ESLint). Para una regla, lo que se sobrescribe es su configuración completa: las opciones del segundo objeto reemplazan a las del primero, no se concatenan. Se comprobó ejecutando ESLint con y sin repetir el patrón del alias en el segundo objeto: sin repetirlo, el import profundo con alias no se marcaba en esos archivos.",
  },
  {
    id: "arq-violacion-de-capas",
    kind: "opcion",
    concepts: ["eng.arquitectura"],
    difficulty: "base",
    prompt:
      "El proyecto del caso fija esta dirección de dependencias: app puede importar de features y shared; features, de shared (y de la API pública de otras features); shared no importa de ninguna de las dos. ¿Cuál de estos imports incumple la regla de capas?",
    options: opts(
      "src/app/page.ts importa \"@/features/cart\".",
      "src/shared/format.ts importa \"@/features/cart\" para reutilizar su tipo de moneda.",
      "src/features/cart/index.ts importa \"@/shared/format\".",
      "src/app/layout.ts importa \"@/shared/format\".",
    ),
    correct: "b",
    explanation:
      "shared es la capa más baja: si importa de una feature, ya no se puede reutilizar sin arrastrarla, y se crea la posibilidad de ciclos (la feature ya importa de shared). Lo que hay que hacer es subir el tipo de moneda a shared o duplicar la parte mínima. Los otros tres van hacia abajo, que es lo permitido. Es una regla de criterio de este proyecto: no es una norma de React ni de Next.js, que no dicen cómo organizar tus carpetas.",
  },
  {
    id: "mono-resolucion-estricta",
    kind: "predecir",
    concepts: ["eng.monorepos"],
    difficulty: "trampa",
    prompt:
      "Modelo de la resolución estricta de pnpm: cada paquete solo \"ve\" lo que declara en sus dependencias. ¿Qué imprime?",
    code: code("js", `
const workspace = {
  web: ["@acme/ui"],
  docs: [],
  "@acme/ui": ["@acme/tokens"],
  "@acme/tokens": [],
};

function importa(desde, nombre) {
  return workspace[desde].includes(nombre) ? "ok" : "ERR_MODULE_NOT_FOUND";
}

console.log(importa("web", "@acme/ui"));
console.log(importa("web", "@acme/tokens"));
console.log(importa("@acme/ui", "@acme/tokens"));
console.log(importa("docs", "@acme/ui"));
`),
    options: opts(
      "ok\nERR_MODULE_NOT_FOUND\nok\nERR_MODULE_NOT_FOUND",
      "ok\nok\nok\nERR_MODULE_NOT_FOUND",
      "ok\nERR_MODULE_NOT_FOUND\nok\nok",
      "ok\nERR_MODULE_NOT_FOUND\nERR_MODULE_NOT_FOUND\nERR_MODULE_NOT_FOUND",
    ),
    correct: "a",
    explanation:
      "web declara @acme/ui pero no @acme/tokens: que ui dependa de tokens no hace que web lo vea (la dependencia transitiva no es visible). ui sí declara tokens. docs no declara nada, así que tampoco ve ui aunque esté en el mismo workspace. Se comprobó con pnpm 10.28 en un workspace real: desde apps/web, import(\"@acme/tokens\") daba ERR_MODULE_NOT_FOUND. La solución es declarar la dependencia en el package.json de quien la usa.",
  },
  {
    id: "mono-protocolo-workspace",
    kind: "opcion",
    concepts: ["eng.monorepos"],
    difficulty: "base",
    prompt:
      "apps/web declara `\"@acme/ui\": \"workspace:*\"` y packages/ui tiene `\"version\": \"1.2.3\"`. Ejecutas `pnpm pack` en apps/web. ¿Qué dependencia aparece en el package.json del tarball?",
    options: opts(
      "\"@acme/ui\": \"workspace:*\", igual que en el repositorio.",
      "\"@acme/ui\": \"*\"",
      "\"@acme/ui\": \"latest\"",
      "\"@acme/ui\": \"1.2.3\"",
    ),
    correct: "d",
    explanation:
      "Al empaquetar o publicar, pnpm sustituye el rango workspace: por un rango semver normal: workspace:* pasa a la versión exacta del paquete local (workspace:^ a ^1.2.3 y workspace:~ a ~1.2.3). Se comprobó con pnpm pack y leyendo el package.json del tarball. Dentro del repo, en cambio, workspace: obliga a resolver a un paquete local y falla si no existe.",
  },
  {
    id: "mono-dependencia-no-declarada",
    kind: "opcion",
    concepts: ["eng.monorepos"],
    difficulty: "trampa",
    prompt:
      "En un workspace de pnpm 10 (configuración por defecto) existe packages/ui con nombre @acme/ui. Creas apps/other, que NO lista @acme/ui en su package.json, y escribes `import { hello } from \"@acme/ui\"`. Ejecutas el archivo con Node desde apps/other. ¿Qué pasa?",
    options: opts(
      "Funciona, porque todos los paquetes del workspace están enlazados en el node_modules de la raíz.",
      "Funciona, porque comparten pnpm-lock.yaml.",
      "Falla con ERR_MODULE_NOT_FOUND: pnpm solo enlaza en node_modules de cada paquete lo que ese paquete declara.",
      "Falla, pero solo en CI; en local pnpm lo resuelve por el nombre.",
    ),
    correct: "c",
    explanation:
      "El lockfile compartido es una cosa (un único pnpm-lock.yaml en la raíz del workspace, según la doc de pnpm) y la visibilidad de los paquetes en tiempo de ejecución es otra: cada paquete solo ve lo que declara. Se comprobó en un workspace real: la salida fue ERR_MODULE_NOT_FOUND. Esto evita las dependencias fantasma, que funcionan \"de casualidad\" hasta que alguien cambia el árbol.",
  },
  {
    id: "mono-depends-on-circunflejo",
    kind: "opcion",
    concepts: ["eng.monorepos"],
    difficulty: "base",
    prompt:
      "En turbo.json tienes `\"build\": { \"dependsOn\": [\"^build\"] }`. ¿Qué significa el `^`?",
    options: opts(
      "Antes de ejecutar build en un paquete, hay que ejecutar build en los paquetes del workspace de los que depende.",
      "build se ejecuta solo en los paquetes que han cambiado desde la rama principal.",
      "build espera a otra tarea llamada build del mismo paquete antes de arrancar.",
      "build se ejecuta en paralelo en todos los paquetes sin respetar sus dependencias.",
    ),
    correct: "a",
    explanation:
      "Según la documentación de Turborepo (en paráfrasis), el prefijo ^ en dependsOn hace que la tarea espere a la misma tarea en las dependencias internas del paquete, empezando por las que no dependen de nadie; sin ^ es otra tarea del mismo paquete. Con ui y web, el log de la ejecución real mostró @acme/ui:build antes que web:build. Qué se ejecuta de nuevo y qué se reutiliza lo decide la caché, no el ^.",
  },
  {
    id: "mono-outputs-sin-declarar",
    kind: "opcion",
    concepts: ["eng.monorepos"],
    difficulty: "trampa",
    prompt:
      "La tarea build de ui escribe en dist/, pero su entrada en turbo.json no tiene `outputs`. Ejecutas `turbo run build`, borras la carpeta dist y vuelves a ejecutar `turbo run build` sin tocar nada más. ¿Qué ocurre?",
    options: opts(
      "Hay cache miss y se vuelve a construir, porque turbo detecta que dist no existe.",
      "Hay cache hit y turbo restaura dist desde la caché.",
      "turbo falla porque la tarea no declara sus archivos de salida.",
      "Hay cache hit, se reproducen los logs de la ejecución original, pero dist no vuelve a existir.",
    ),
    correct: "d",
    explanation:
      "La huella se calcula con las entradas (archivos del paquete, dependencias…), no con el estado de las salidas. Sin outputs, turbo cachea los logs pero ningún archivo (la referencia de turbo.json dice, traducido, que omitir `outputs` o dejarlo vacío indica a turbo que no cachee nada salvo los logs, que siempre se cachean; la guía de caché dice, en inglés: \"If you do not declare file outputs for a task, Turborepo will not cache them\"). Se comprobó en el proyecto de prueba: cache hit con el log repetido y dist inexistente. Con outputs: [\"dist/**\"], la misma prueba sí restauró dist.",
  },
  {
    id: "mono-cambio-solo-en-web",
    kind: "opcion",
    concepts: ["eng.monorepos"],
    difficulty: "trampa",
    prompt:
      "Workspace con ui y web (web depende de ui) y tareas build (dependsOn: [\"^build\"]) y test (dependsOn: [\"build\"]). Todo está cacheado. Editas solo un archivo de apps/web y ejecutas `turbo run test`. ¿Qué resultado es el correcto?",
    options: opts(
      "ui:build miss; web:build miss; web:test miss.",
      "ui:build hit; web:build miss; web:test miss.",
      "ui:build hit; web:build hit; web:test miss.",
      "ui:build hit; web:build miss; web:test hit.",
    ),
    correct: "b",
    explanation:
      "La huella de una tarea incluye los archivos del propio paquete y las huellas de sus dependencias, nunca las de quien depende de él. ui no cambió, así que su build es hit. web cambió: su build es miss y, como test depende de ese build y de los archivos de web, su test también es miss. Así salió en la ejecución real. Si hubieras editado ui, las tres serían miss.",
  },
];
