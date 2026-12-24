import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "env-valores-son-texto",
    kind: "predecir",
    concepts: ["tools.env"],
    difficulty: "base",
    prompt: "Una variable de entorno llega a tu código como texto. ¿Qué imprime este programa?",
    code: code("js", `
process.env.FEATURE = "false";
console.log(
  Boolean(process.env.FEATURE),
  process.env.FEATURE === "false",
  process.env.NO_EXISTE === undefined,
);
`),
    options: opts("false true true", "true true true", "true false false", "false false true"),
    correct: "b",
    explanation:
      "`process.env.FEATURE` vale la cadena \"false\", y una cadena no vacía es truthy: `Boolean(\"false\")` es `true`. La comparación con \"false\" también es `true`, y una variable que no existe se lee como `undefined`. Por eso hay que convertir y validar las variables (`=== \"true\"`, `Number(...)`) en lugar de usarlas como booleanos o números.",
  },
  {
    id: "env-orden-next",
    kind: "opcion",
    concepts: ["tools.env"],
    difficulty: "trampa",
    prompt:
      "Un proyecto Next.js se ejecuta con `next dev` (NODE_ENV=development) y no hay ninguna variable `DB_HOST` en el entorno del proceso. Estos son los archivos, todos en la raíz. ¿Qué valor tiene `process.env.DB_HOST`?",
    code: code("js", `
// .env                   → DB_HOST=base
// .env.development       → DB_HOST=dev
// .env.local             → DB_HOST=local
// (no existe .env.development.local)
`),
    options: opts("base", "dev", "local", "undefined: Next.js exige elegir un único archivo"),
    correct: "c",
    explanation:
      "Según la documentación de Next.js, las variables se buscan por este orden y se para en la primera que existe: `process.env`, `.env.$(NODE_ENV).local`, `.env.local`, `.env.$(NODE_ENV)` y `.env`. Como `.env.development.local` no existe, gana `.env.local` (`local`) sobre `.env.development`. Es una trampa habitual: el archivo \"del modo\" no es el más prioritario; los `.local` van por delante.",
  },
  {
    id: "env-test-ignora-local",
    kind: "opcion",
    concepts: ["tools.env"],
    difficulty: "trampa",
    prompt:
      "Con NODE_ENV=test (por ejemplo, al ejecutar los tests), ¿qué valor tiene `X` si `.env` define `X=1`, `.env.test` define `X=2` y `.env.local` define `X=3`?",
    options: opts("1", "3", "undefined", "2"),
    correct: "d",
    explanation:
      "En el entorno `test`, Next.js no comprueba `.env.local`: la documentación explica que así los tests dan el mismo resultado para todo el mundo, sin que influya el archivo personal de cada desarrollador. Quedan `.env.test` (`2`) y `.env`, y gana el más específico: `2`.",
  },
  {
    id: "env-publicas-se-congelan",
    kind: "opcion",
    concepts: ["tools.env"],
    difficulty: "trampa",
    prompt:
      "Se compila una vez la app Next.js con `NEXT_PUBLIC_API_URL=https://staging.api.ejemplo.dev` y esa misma imagen se promueve a producción, donde se arranca el contenedor con `NEXT_PUBLIC_API_URL=https://api.ejemplo.dev`. ¿A qué URL llama el código que se ejecuta en el navegador?",
    options: opts(
      "A la de staging: el valor se incrustó en el JavaScript durante `next build` y no cambia después",
      "A la de producción: Next.js relee la variable en cada petición",
      "A ninguna: las variables `NEXT_PUBLIC_` solo existen en desarrollo",
      "Depende del navegador: lee la variable al cargar la página",
    ),
    correct: "a",
    explanation:
      "Next.js sustituye `process.env.NEXT_PUBLIC_API_URL` por su valor literal en el bundle durante el build, y la documentación avisa de que, tras construir, la app deja de responder a cambios en esas variables: quedan congeladas con el valor del build. Es justo el escenario \"construir una imagen y desplegarla en varios entornos\". Para valores de runtime hay que leerlos en el servidor y servirlos al cliente por una API o un componente de servidor.",
  },
  {
    id: "env-lookup-dinamico",
    kind: "opcion",
    concepts: ["tools.env"],
    difficulty: "trampa",
    prompt:
      "En un componente de cliente, ¿qué ocurre con la segunda lectura (no con la primera)?",
    code: code("ts", `
const directa = process.env.NEXT_PUBLIC_SITE_NAME;

const nombre = "NEXT_PUBLIC_SITE_NAME";
const dinamica = process.env[nombre];
`),
    options: opts(
      "Las dos funcionan igual: el prefijo `NEXT_PUBLIC_` basta",
      "Next.js lee `dinamica` en el servidor y la envía al navegador al hidratar",
      "El build falla porque no se admiten claves calculadas",
      "Solo la primera se sustituye por su valor en el build: Next.js no incrusta las lecturas dinámicas",
    ),
    correct: "d",
    explanation:
      "La documentación lo dice expresamente: el valor se incrusta reemplazando las referencias literales `process.env.NEXT_PUBLIC_...`, y las consultas dinámicas (`process.env[variable]`, o guardar `process.env` en una constante y leer de ahí) no se sustituyen. No hay error de build ni envío posterior desde el servidor: simplemente no obtienes el valor en el navegador.",
  },
  {
    id: "env-secreto-en-cliente",
    kind: "opcion",
    concepts: ["tools.env"],
    difficulty: "base",
    prompt:
      "Un módulo con `fetch(url, { headers: { authorization: process.env.API_KEY } })` (sin prefijo `NEXT_PUBLIC_`) acaba importado desde un componente de cliente. ¿Qué hace Next.js con `process.env.API_KEY` en el código del navegador?",
    options: opts(
      "La sustituye por una cadena vacía: la clave no viaja al navegador, pero la petición saldrá sin ella",
      "La incluye con su valor real, porque el componente la necesita",
      "Detiene el build con un error de seguridad siempre",
      "La convierte en `NEXT_PUBLIC_API_KEY` automáticamente",
    ),
    correct: "a",
    explanation:
      "La guía de Server and Client Components de Next.js lo explica con este mismo ejemplo: solo las variables con `NEXT_PUBLIC_` se incluyen en el bundle del cliente; las demás se reemplazan por una cadena vacía, así que el código no falla de forma visible, pero tampoco funciona. Para detectar este error pronto se usa el paquete `server-only` en el módulo que no debe llegar al cliente. Lo contrario sí es peligroso: ponerle `NEXT_PUBLIC_` a un secreto lo publica.",
  },
  {
    id: "env-secreto-commiteado",
    kind: "opcion",
    concepts: ["tools.env"],
    difficulty: "base",
    prompt:
      "Alguien subió `.env.local` con la contraseña de la base de datos a un repositorio y lo notaste dos commits después. ¿Cuál es el primer paso correcto?",
    options: opts(
      "Borrar el archivo en un commit nuevo: con eso ya no está",
      "Poner `.env.local` en `.gitignore` y seguir",
      "Rotar o revocar la contraseña (cambiarla en la base de datos); después, si procede, limpiar el historial",
      "Cambiar el repositorio a privado, que es suficiente",
    ),
    correct: "c",
    explanation:
      "Un secreto que ha estado en un commit sigue en el historial y puede haber sido copiado, así que el primer paso es dejarlo inservible. La documentación de GitHub sobre eliminar datos sensibles empieza por ahí: si son un secreto (contraseña, token, credencial), primero hay que revocarlo o rotarlo. Borrar el archivo o ignorarlo después no lo quita del historial.",
  },
  {
    id: "dep-overrides-ignora-rangos",
    kind: "opcion",
    concepts: ["tools.semver"],
    difficulty: "trampa",
    prompt:
      "En `pnpm-workspace.yaml` añades `overrides: { \"minimist\": \"1.2.8\" }`. Una dependencia tuya, `cli-viejo`, declara `\"minimist\": \"^0.2.1\"`. ¿Qué instala pnpm para el `minimist` que usa `cli-viejo`?",
    options: opts(
      "Falla la instalación: `1.2.8` no cumple `^0.2.1`",
      "`1.2.8`: un override sustituye lo que pida cualquier dependencia del grafo, aunque no encaje con su rango",
      "`0.2.x`: el override solo afecta a lo que declara tu propio `package.json`",
      "Lo que diga el lockfile, ignorando siempre el override",
    ),
    correct: "b",
    explanation:
      "La documentación de pnpm describe `overrides` como una forma de forzar una versión para cualquier dependencia del grafo, incluidas las transitivas. No se comprueba que cumpla el rango que pide quien depende de ella: ese es el riesgo (y la utilidad). `cli-viejo` recibirá `1.2.8` aunque se probara con `0.2`, así que un override es un parche que hay que probar y revisar, no una solución permanente.",
  },
  {
    id: "dep-triaje-audit",
    kind: "opcion",
    concepts: ["tools.semver"],
    difficulty: "base",
    prompt:
      "`pnpm audit` informa de una vulnerabilidad de severidad alta en `parser-x`, una dependencia transitiva. ¿Qué haces primero?",
    options: opts(
      "Averiguar quién la trae (`pnpm why parser-x`), si es de producción o de desarrollo, si tu uso la alcanza y qué versión la corrige; con eso decidir entre actualizar al padre, un override temporal o ignorar el aviso con una justificación",
      "Borrar `node_modules` y el lockfile y reinstalar hasta que el aviso desaparezca",
      "Ignorarlo porque es transitiva: no es tuya",
      "Ejecutar siempre el arreglo automático más agresivo y subir lo que salga",
    ),
    correct: "a",
    explanation:
      "Un aviso es un dato, no una orden: hay que entender la ruta (`pnpm why`), el alcance (¿solo desarrollo? `pnpm audit --prod` audita solo `dependencies` y `optionalDependencies`), si hay versión corregida y quién puede actualizarla. Borrar el lockfile cambia versiones sin control; ignorarlo sin analizar o aplicar arreglos a ciegas puede romper o dejar el riesgo. La opción de ignorar existe (`pnpm audit --ignore <id>` guarda el identificador en `pnpm-workspace.yaml`), pero se justifica y se revisa.",
  },
  {
    id: "dep-dos-react",
    kind: "opcion",
    concepts: ["tools.semver"],
    difficulty: "trampa",
    prompt:
      "Tras añadir una librería de componentes aparece \"Invalid hook call\". `npm ls react` muestra `react@19.x` en la raíz y otro `react@18.x` anidado bajo la librería, que lo declara en `dependencies`. ¿Qué pasa y cuál es la corrección de fondo?",
    options: opts(
      "Es normal: cada paquete debe llevar su propio React",
      "Hay dos copias de React: los hooks necesitan que `react` y `react-dom` resuelvan al mismo módulo. La librería debería declarar `react` como `peerDependency`; mientras tanto se puede forzar una sola versión con `overrides`",
      "Es un aviso de `npm audit`: hay que ejecutar `npm audit fix`",
      "Basta con bajar la app a React 18 y borrar el lockfile",
    ),
    correct: "b",
    explanation:
      "La guía oficial del aviso \"Invalid hook call\" (react.dev) incluye como causa las dos copias de React: la importación de `react` de tu código debe resolver al mismo módulo que la de `react-dom`. Sugiere ejecutar `npm ls react` y, si hay más de una, arreglar el árbol; un ejemplo es una librería que especifica `react` como dependencia en lugar de como peer dependency. Un `overrides` es el parche temporal mientras la librería se corrige.",
  },
  {
    id: "dep-scripts-de-instalacion",
    kind: "opcion",
    concepts: ["tools.semver"],
    difficulty: "trampa",
    prompt:
      "Un proyecto con pnpm 10 tiene en `pnpm-workspace.yaml` `onlyBuiltDependencies: [esbuild]` y `ignoredBuiltDependencies: [sharp, unrs-resolver]`. Se instala una dependencia nueva que declara un script `postinstall`. ¿Qué ocurre con ese script?",
    options: opts(
      "Se ejecuta siempre, como en cualquier gestor",
      "Se ejecuta en un entorno aislado sin acceso a red",
      "No se ejecuta: desde pnpm 10 los scripts de las dependencias solo corren si se permiten explícitamente",
      "Se ejecuta solo en CI",
    ),
    correct: "c",
    explanation:
      "La documentación de pnpm 10 indica que, desde esa versión, no ejecuta los scripts de ciclo de vida de las dependencias salvo los de los paquetes listados en `onlyBuiltDependencies`; `ignoredBuiltDependencies` los bloquea sin avisar. (Desde pnpm 10.26 existe además `allowBuilds`, que los reúne.) Es una defensa frente a paquetes maliciosos, porque instalar es, además, ejecutar código; con npm, en cambio, los scripts de instalación se ejecutan por defecto.",
  },
];
