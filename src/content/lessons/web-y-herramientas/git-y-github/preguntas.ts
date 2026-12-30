import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "git-alcanzables-log",
    kind: "predecir",
    concepts: ["tools.git"],
    difficulty: "base",
    prompt:
      "Un repositorio modelado como grafo: cada commit conoce a sus padres y las ramas son punteros a un commit. El código calcula los commits alcanzables desde feature y, de ellos, los que main no tiene (lo que mostraría `git log main..feature`). ¿Qué imprime?",
    code: code("js", `
const padres = { A: [], B: ["A"], C: ["B"], D: ["B"], E: ["D"] };
const ramas = { main: "C", feature: "E" };

function alcanzables(punta) {
  const vistos = new Set();
  const pendientes = [punta];
  while (pendientes.length > 0) {
    const id = pendientes.pop();
    if (vistos.has(id)) continue;
    vistos.add(id);
    pendientes.push(...padres[id]);
  }
  return vistos;
}

const deFeature = [...alcanzables(ramas.feature)].sort();
const deMain = alcanzables(ramas.main);
const soloFeature = deFeature.filter((id) => !deMain.has(id));
console.log(deFeature.join("") + "|" + soloFeature.join(""));
`),
    options: opts("ABDE|DE", "ABCDE|DE", "ABDE|BDE", "DE|ABDE"),
    correct: "a",
    explanation:
      "Desde E se llega a D, B y A (los commits se enlazan hacia sus padres), pero no a C, que está en la otra rama. De esos cuatro, B y A también son alcanzables desde main, así que lo que solo tiene feature es D y E. Es exactamente la idea de `git log main..feature`: lo alcanzable desde feature que no lo es desde main.",
  },
  {
    id: "git-fast-forward-decision",
    kind: "predecir",
    concepts: ["tools.git"],
    difficulty: "trampa",
    prompt:
      "Para decidir qué hará `git merge otra` estando en `actual`, el código comprueba quién es ancestro de quién. ¿Qué imprime?",
    code: code("js", `
const padres = { A: [], B: ["A"], C: ["B"], D: ["C"], X: ["B"] };
const esAncestro = (a, b) => a === b || padres[b].some((p) => esAncestro(a, p));

function merge(actual, otra) {
  if (esAncestro(otra, actual)) return "al día";
  if (esAncestro(actual, otra)) return "fast-forward";
  return "merge commit";
}

console.log([merge("C", "D"), merge("D", "B"), merge("C", "X")].join(", "));
`),
    options: opts(
      "fast-forward, al día, merge commit",
      "merge commit, al día, merge commit",
      "fast-forward, fast-forward, merge commit",
      "fast-forward, al día, fast-forward",
    ),
    correct: "a",
    explanation:
      "C es ancestro de D (D cuelga de C), así que traer D solo exige mover el puntero hacia delante: fast-forward. B ya está dentro de la historia de D, no hay nada que traer. C y X salieron ambos de B y cada uno tiene commits que el otro no tiene: las historias divergieron y Git necesita una fusión a tres bandas con un merge commit.",
  },
  {
    id: "git-rama-es-puntero",
    kind: "predecir",
    concepts: ["tools.git"],
    difficulty: "trampa",
    prompt:
      "Modelo mínimo de lo que hacen `git branch feature`, `git switch feature` y `git commit`: las ramas son un objeto de nombre → commit y HEAD guarda el nombre de la rama actual. ¿Qué imprime?",
    code: code("js", `
const commits = { C1: { padre: null }, C2: { padre: "C1" } };
const ramas = { main: "C2" };
let HEAD = "main";

ramas.feature = ramas[HEAD]; // git branch feature
HEAD = "feature";            // git switch feature
commits.C3 = { padre: ramas[HEAD] };
ramas[HEAD] = "C3";          // git commit: la rama actual avanza

console.log("main=" + ramas.main + " feature=" + ramas.feature + " HEAD=" + HEAD);
`),
    options: opts(
      "main=C2 feature=C3 HEAD=feature",
      "main=C3 feature=C3 HEAD=feature",
      "main=C2 feature=C2 HEAD=feature",
      "main=C3 feature=C3 HEAD=main",
    ),
    correct: "a",
    explanation:
      "Crear la rama solo copia el puntero (feature apunta a C2, igual que main). Al hacer commit se crea C3 con C2 como padre y se mueve el puntero de la rama en la que estás, que es feature. main no se toca: sigue en C2.",
  },
  {
    id: "git-status-tres-areas",
    kind: "predecir",
    concepts: ["tools.git"],
    difficulty: "trampa",
    prompt:
      "Tres áreas modeladas como objetos ruta → contenido: el último commit (head), el área de preparación (index) y el directorio de trabajo. El código calcula tres listas como las de `git status`. ¿Qué imprime?",
    code: code("js", `
const head = { "a.js": "1", "b.js": "1", "c.js": "1" };
const index = { "a.js": "2", "b.js": "1", "c.js": "1", "d.js": "1" };
const trabajo = { "a.js": "3", "c.js": "2", "d.js": "1", "e.js": "1" };

const rutas = (...objs) => [...new Set(objs.flatMap(Object.keys))].sort();
const staged = rutas(head, index).filter((r) => head[r] !== index[r]);
const noStaged = rutas(index).filter((r) => index[r] !== trabajo[r]);
const sinSeguimiento = rutas(trabajo).filter((r) => !(r in index));

console.log(staged.join(",") + "|" + noStaged.join(",") + "|" + sinSeguimiento.join(","));
`),
    options: opts(
      "a.js,d.js|a.js,b.js,c.js|e.js",
      "a.js,d.js|b.js,c.js|e.js",
      "a.js|a.js,b.js,c.js|d.js,e.js",
      "a.js,d.js|a.js,b.js,c.js|d.js,e.js",
    ),
    correct: "a",
    explanation:
      "Entre head e index cambian a.js (de 1 a 2) y d.js (nuevo): eso es lo que entraría en el próximo commit. Entre index y trabajo: a.js se volvió a editar (2 a 3), b.js desapareció del disco y c.js se editó (el index tiene 1, el trabajo 2); d.js coincide. e.js solo existe en el trabajo y no está en el index: sin seguimiento. Un mismo archivo (a.js) puede aparecer a la vez como preparado y como modificado después de prepararlo.",
  },
  {
    id: "git-marcadores-conflicto",
    kind: "predecir",
    concepts: ["tools.git"],
    difficulty: "base",
    prompt:
      "Haces `git merge feature/tema` estando en main y el archivo queda con marcadores de conflicto. Este código resuelve quedándose con tu lado (el de HEAD). ¿Qué imprime?",
    code: code("js", `
const texto = [
  "const color =",
  "<<<<<<< HEAD",
  '"azul";',
  "=======",
  '"rojo";',
  ">>>>>>> feature/tema",
  "export default color;",
];

let zona = "fuera";
const salida = [];
for (const linea of texto) {
  if (linea.startsWith("<<<<<<<")) zona = "nuestra";
  else if (linea === "=======") zona = "suya";
  else if (linea.startsWith(">>>>>>>")) zona = "fuera";
  else if (zona !== "suya") salida.push(linea);
}
console.log(salida.join(" "));
`),
    options: opts(
      'const color = "azul"; export default color;',
      'const color = "rojo"; export default color;',
      'const color = "azul"; "rojo"; export default color;',
      "const color = export default color;",
    ),
    correct: "a",
    explanation:
      "Lo que hay entre <<<<<<< HEAD y ======= es la versión de la rama en la que estás; lo que hay entre ======= y >>>>>>> es la de la rama que traes. El código descarta la zona \"suya\" y conserva el resto, así que queda el azul. Resolver el conflicto es dejar el archivo con el contenido final que quieres, sin ninguna de las tres líneas de marcadores, hacer git add del archivo y completar con git commit.",
  },
  {
    id: "git-reset-modos",
    kind: "predecir",
    concepts: ["tools.git"],
    difficulty: "trampa",
    prompt:
      "Modelo de `git reset <commit>` con las tres áreas: HEAD (el commit actual), el index y el directorio de trabajo. Se parte de HEAD=v2, index=v2 y un archivo editado en el trabajo (v3), y se hace reset a v1 en cada modo. ¿Qué imprime?",
    code: code("js", `
function reset(modo, estado, destino) {
  const nuevo = { ...estado, head: destino };
  if (modo !== "soft") nuevo.index = destino;
  if (modo === "hard") nuevo.trabajo = destino;
  return nuevo;
}

const antes = { head: "v2", index: "v2", trabajo: "v3" };
for (const modo of ["soft", "mixed", "hard"]) {
  const d = reset(modo, antes, "v1");
  console.log(modo + ": " + d.head + " " + d.index + " " + d.trabajo);
}
`),
    options: opts(
      "soft: v1 v2 v3\nmixed: v1 v1 v3\nhard: v1 v1 v1",
      "soft: v1 v1 v3\nmixed: v1 v1 v1\nhard: v1 v1 v1",
      "soft: v1 v2 v3\nmixed: v1 v2 v3\nhard: v1 v1 v1",
      "soft: v1 v2 v2\nmixed: v1 v1 v2\nhard: v1 v1 v1",
    ),
    correct: "a",
    explanation:
      "Según el manual de git reset: --soft solo mueve HEAD y deja index y trabajo como estaban; --mixed (el modo por defecto) además actualiza el index para que coincida con el nuevo HEAD, pero no toca el directorio de trabajo; --hard sobrescribe también los archivos del trabajo, por lo que descarta tus ediciones sin commit. Por eso el modo por defecto es seguro para tu trabajo y --hard no lo es.",
  },
  {
    id: "git-revert-o-reset",
    kind: "opcion",
    concepts: ["tools.git"],
    difficulty: "trampa",
    prompt:
      "El commit 9f2c ya está en main, todo el equipo lo tiene descargado y rompe el despliegue. Quieres deshacer su efecto sin liarla a los demás. ¿Qué haces?",
    options: opts(
      "git reset --hard HEAD~1 y subirlo con push forzado",
      "git revert 9f2c y subir el nuevo commit con un push normal",
      "Borrar el commit del historial con git rebase y push forzado, para que el repositorio quede limpio",
      "git reset --soft HEAD~1 y volver a hacer commit sin el archivo roto",
    ),
    correct: "b",
    explanation:
      "git revert registra un commit nuevo que invierte el efecto del anterior: la historia compartida solo crece y los demás reciben el arreglo con un pull normal. Las otras opciones reescriben commits que otros ya tienen; el manual de git reset advierte expresamente de no hacerlo con commits que ya has entregado a alguien, y el libro Pro Git avisa de no reescribir lo que ya está publicado porque obliga al resto a volver a fusionar su trabajo.",
  },
  {
    id: "git-detached-head",
    kind: "opcion",
    concepts: ["tools.git"],
    difficulty: "trampa",
    prompt:
      "Con `git checkout 3f9a1c2` (un commit, no una rama) pruebas una idea y haces dos commits. Después vuelves a main con `git switch main`. ¿Qué ha pasado con esos dos commits?",
    options: opts(
      "Se han fusionado automáticamente en main al cambiar de rama",
      "Se han borrado en el acto, no se pueden recuperar",
      "Estaban en detached HEAD, solo los referenciaba HEAD; ahora no los apunta ninguna rama ni etiqueta y acabarán eliminados por la recolección de basura, aunque aún puedes recuperarlos con git reflog y crear una rama",
      "Pasan a una rama llamada 3f9a1c2 que Git crea al hacer el segundo commit",
    ),
    correct: "c",
    explanation:
      "Hacer checkout de un commit deja HEAD apuntando directamente a él (detached HEAD). Los commits nuevos solo están referenciados por HEAD; si te vas sin crear una rama o etiqueta (git switch -c nombre, git branch nombre o git tag nombre), nada los referencia y la recolección de basura de Git acabará eliminándolos. Mientras existan, git reflog permite encontrar su identificador y crear una referencia.",
  },
  {
    id: "git-gitignore-rastreado",
    kind: "opcion",
    concepts: ["tools.git"],
    difficulty: "trampa",
    prompt:
      "Subiste por error `.env` al repositorio hace tres commits. Hoy añades `.env` a `.gitignore`, pero `git status` sigue mostrándolo como modificado cuando lo editas. ¿Por qué, y qué hay que hacer para que Git deje de seguirlo?",
    options: opts(
      "El .gitignore solo se lee al hacer clone; hay que clonar de nuevo",
      "El .gitignore solo afecta a archivos sin seguimiento; este ya está rastreado, así que hay que sacarlo del index con git rm --cached .env y hacer commit",
      "Hay que escribir /.env en el .gitignore, porque sin la barra no funciona con archivos de la raíz",
      "Git ignora el .gitignore para archivos que ya empiezan por punto",
    ),
    correct: "b",
    explanation:
      "Las reglas de .gitignore solo se aplican a archivos que Git todavía no sigue. Uno que ya está en el index sigue rastreado hasta que lo retiras con git rm --cached (el archivo se queda en tu disco). Importante: el commit antiguo que lo contiene sigue en el historial, así que si era un secreto hay que revocarlo y cambiarlo, no basta con ignorarlo.",
  },
  {
    id: "github-metodos-de-merge",
    kind: "opcion",
    concepts: ["tools.github"],
    difficulty: "base",
    prompt:
      "Una pull request tiene cuatro commits de trabajo en progreso (\"wip\", \"arreglo\", \"otro arreglo\", \"ahora sí\"). El equipo quiere que main reciba un único commit por cambio. ¿Qué método de merge de GitHub encaja y qué hace?",
    options: opts(
      "Create a merge commit: conserva los cuatro commits y añade un commit de fusión",
      "Squash and merge: combina todos los commits de la PR en un único commit en la rama base",
      "Rebase and merge: junta los cuatro commits en uno solo sin merge commit",
      "Ninguno: GitHub siempre conserva todos los commits de la PR",
    ),
    correct: "b",
    explanation:
      "Squash and merge combina todos los commits de la PR en uno solo en la rama base, que mantiene la historia compacta. Create a merge commit conserva todos los commits y añade un punto de fusión explícito; Rebase and merge añade cada commit a la base uno por uno, sin merge commit, para una historia lineal (GitHub crea nuevos SHA al hacerlo). Los métodos disponibles dependen de lo que permita cada repositorio.",
  },
  {
    id: "github-rama-protegida",
    kind: "opcion",
    concepts: ["tools.github"],
    difficulty: "base",
    prompt:
      "Quieres que nadie pueda llevar código a main sin al menos una aprobación y con los tests de CI en verde, y que nadie pueda hacer push forzado ni borrar la rama. ¿Qué configuras en GitHub?",
    options: opts(
      "Un .gitignore con main dentro",
      "Una regla de rama protegida (o de rulesets) que exija revisiones aprobadas y comprobaciones de estado superadas",
      "Un fork por persona, para que nadie toque el repositorio principal",
      "Renombrar main a master",
    ),
    correct: "b",
    explanation:
      "Las ramas protegidas permiten exigir un número de revisiones aprobadas y que ciertas comprobaciones de estado (como un workflow de CI) pasen antes de integrar, y por defecto bloquean los push forzados y el borrado de la rama. Es una regla del servidor: se aplica a todo el equipo, a diferencia de una convención de palabra.",
  },
];
