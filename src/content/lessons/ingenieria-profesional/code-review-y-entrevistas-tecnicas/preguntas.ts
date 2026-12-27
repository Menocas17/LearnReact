import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "review-estandar-aprobar",
    kind: "opcion",
    concepts: ["eng.code-review"],
    difficulty: "base",
    prompt:
      "Revisas un PR que mejora claramente el código existente: elimina duplicación y trae sus tests. Tienes dos preferencias personales sobre los nombres que no están en la guía de estilo del proyecto. Según el estándar de la guía de code review de Google, ¿qué haces?",
    options: opts(
      "No aprobar hasta que el autor cambie los nombres: el código tiene que ser perfecto antes de entrar",
      "Rechazar el PR y reescribirlo como tú lo harías",
      "Aprobar solo si el autor acepta tus dos preferencias",
      "Aprobar, y dejar tus preferencias como comentarios marcados «Nit:», que el autor puede ignorar",
    ),
    correct: "d",
    explanation:
      "La guía de Google fija el estándar así: los revisores deben favorecer la aprobación cuando el cambio mejora de forma definitiva la salud del código, aunque no sea perfecto («no existe el código perfecto, solo el código mejor»), y marcar con «Nit:» los detalles de pulido. Una preferencia que no está en la guía de estilo es una cuestión de gusto, no un motivo para bloquear. Lo que sí bloquearía es un cambio que empeora el código.",
  },
  {
    id: "review-dividir-pr",
    kind: "opcion",
    concepts: ["eng.code-review"],
    difficulty: "trampa",
    prompt:
      "Vas a enviar un cambio grande y quieres dividirlo en PRs pequeños y autocontenidos. ¿Cuál de estas divisiones es la más recomendable según la guía de Google sobre CLs pequeños?",
    options: opts(
      "Un PR con la función nueva y otro, más adelante, con sus tests",
      "Un PR que mezcla el refactor con la corrección de un bug, y otro con el cambio de comportamiento",
      "Un PR que solo mueve y renombra archivos (refactor) y otro con el cambio de comportamiento que se apoya en él",
      "Un PR por cada archivo modificado, sea cual sea el motivo del cambio",
    ),
    correct: "c",
    explanation:
      "La guía recomienda separar los refactors de los cambios de comportamiento, porque cada PR se entiende mejor por separado. Las otras opciones van contra la propia guía: un cambio debe incluir sus tests, un refactor no debe ir mezclado con una corrección de errores, y el tamaño depende también de cuántos archivos toca, pero el criterio es «un cambio autocontenido», no «un archivo».",
  },
  {
    id: "review-predecir-etiquetas",
    kind: "predecir",
    concepts: ["eng.code-review"],
    difficulty: "base",
    prompt:
      "Una función simplificada decide si un comentario de revisión bloquea la aprobación según su etiqueta (la expresión regular no distingue mayúsculas). ¿Qué imprime?",
    code: code("js", `
const nivel = (c) => (/^(nit|optional|consider|fyi):/i.test(c) ? "no-bloquea" : "bloquea");
const comentarios = [
  "Nit: renombra x",
  "Esto falla con una lista vacía",
  "FYI: hay una utilidad parecida",
  "optional: extrae la función",
];
console.log(comentarios.map(nivel).join(","));
`),
    options: opts(
      "no-bloquea,bloquea,no-bloquea,no-bloquea",
      "no-bloquea,bloquea,no-bloquea,bloquea",
      "bloquea,bloquea,bloquea,bloquea",
      "no-bloquea,bloquea,bloquea,no-bloquea",
    ),
    correct: "a",
    explanation:
      "La bandera `i` hace que `optional:` en minúsculas también case. Solo el segundo comentario carece de etiqueta y se asume que hay que atenderlo. La guía de Google recomienda etiquetar la severidad (Nit, Optional o Consider, FYI) precisamente para que el autor no tenga que adivinar qué es obligatorio: sin etiquetas, un autor puede interpretar todos los comentarios como obligatorios.",
  },
  {
    id: "review-comentario-util",
    kind: "opcion",
    concepts: ["eng.code-review"],
    difficulty: "base",
    prompt:
      "En un PR de React aparece este código. ¿Cuál de estos comentarios de revisión sigue mejor la guía de Google (amable, explica el porqué, señala el problema y deja decidir al autor)?",
    code: code("tsx", `
function agregar(nuevo: string) {
  items.push(nuevo);
  setItems(items);
}
`),
    options: opts(
      "«Esto está mal.»",
      "«`items.push` muta el array del estado y `setItems(items)` pasa la misma referencia, así que React no ve un cambio y no vuelve a renderizar. ¿Qué te parece crear un array nuevo, por ejemplo `setItems([...items, nuevo])`?»",
      "«Arréglalo ya: hay que usar spread.»",
      "«Nit: yo usaría un reducer.»",
    ),
    correct: "b",
    explanation:
      "La guía pide comentar el código, no a la persona; explicar el motivo («cómo mejora la salud del código»); señalar el problema y, cuando ayuda, dar una sugerencia concreta sin quitarle al autor la decisión. El comentario b hace las tres cosas y además es técnicamente exacto: con la misma referencia, `setState` se descarta sin renderizar (comportamiento documentado de `useState`, comprobado además ejecutando React 19.3). «Esto está mal» y «Arréglalo ya» no explican nada, y un «Nit» sobre el reducer ni siquiera señala el bug.",
  },
  {
    id: "review-lgtm-con-comentarios",
    kind: "opcion",
    concepts: ["eng.code-review"],
    difficulty: "trampa",
    prompt:
      "Según la guía de Google sobre la velocidad de las revisiones, ¿cuándo es razonable dar el visto bueno (LGTM) dejando comentarios sin resolver?",
    options: opts(
      "Cuando los comentarios son menores (ordenar imports, un typo cercano) o confías en que el autor los atenderá, y conviene decir cuál de los casos es",
      "Nunca: solo se aprueba cuando no queda ningún comentario pendiente",
      "Cuando hay un problema de diseño serio pero no tienes tiempo de seguir discutiéndolo",
      "Siempre que quien revisa sea más senior que quien escribió el cambio",
    ),
    correct: "a",
    explanation:
      "La guía lo permite si se cumple al menos una de estas condiciones: confías en que el autor atenderá los comentarios restantes, los comentarios no hay que atenderlos, o las sugerencias son menores. Es especialmente útil entre zonas horarias, donde esperar otra ronda cuesta un día entero. Un problema de diseño serio no cabe en ninguno de los tres casos, y la seniority no es una condición.",
  },
  {
    id: "review-recibir-no-entiendo",
    kind: "opcion",
    concepts: ["eng.code-review"],
    difficulty: "base",
    prompt:
      "Un revisor comenta en tu PR: «No entiendo qué hace este bloque». Según la guía de Google para quien recibe comentarios, ¿cuál es la mejor respuesta?",
    options: opts(
      "Contestar en la herramienta con una explicación larga y marcar el hilo como resuelto",
      "Responder que está claro y que lo lea otra vez",
      "Hacer que el código se entienda por sí mismo (nombres, estructura) o, si no es posible, añadir un comentario en el código que explique el porqué",
      "Borrar el comentario del revisor",
    ),
    correct: "c",
    explanation:
      "La guía dice que si un revisor no entiende el código, probablemente otros tampoco lo entenderán: lo primero es aclarar el código y, si no basta, añadir un comentario en el propio código. Una respuesta que solo vive en la herramienta de revisión no ayuda a quien lea el código en el futuro. Y la actitud ante un comentario es tomarlo como ayuda, no como un ataque personal.",
  },
  {
    id: "entrevista-sort-por-defecto",
    kind: "predecir",
    concepts: ["eng.entrevistas"],
    difficulty: "trampa",
    prompt:
      "En una sesión de live coding, un candidato ordena notas con `sort()` sin comparar. Por eso conviene probar con un ejemplo antes de dar el código por bueno. ¿Qué imprime?",
    code: code("js", `
const notas = [10, 9, 1, 100];
console.log(notas.sort().join(","));
`),
    options: opts(
      "1,9,10,100",
      "1,10,100,9",
      "100,10,9,1",
      "9,10,100,1",
    ),
    correct: "b",
    explanation:
      "`Array.prototype.sort()` sin función de comparación convierte los elementos a cadenas y los ordena por unidades de código: «1», «10», «100», «9». Para ordenar números hay que pasar `(a, b) => a - b`. Lo que enseña en una entrevista es hábito, no trivia: ejecutar a mano (o en voz alta) un ejemplo pequeño habría delatado el error.",
  },
  {
    id: "entrevista-reduce-vacio",
    kind: "predecir",
    concepts: ["eng.entrevistas"],
    difficulty: "trampa",
    prompt:
      "Un candidato escribe `mayor` y la prueba con un ejemplo normal. El entrevistador pregunta: «¿Y si la lista está vacía?». ¿Qué imprime este programa?",
    code: code("js", `
function mayor(xs) {
  return xs.reduce((a, b) => (b > a ? b : a));
}
try {
  console.log(mayor([3, 9, 4]));
  console.log(mayor([]));
} catch (e) {
  console.log(e.name);
}
`),
    options: opts(
      "9\nundefined",
      "9\n-Infinity",
      "9\n0",
      "9\nTypeError",
    ),
    correct: "d",
    explanation:
      "`reduce` sin valor inicial sobre un array vacío lanza un `TypeError`. Los casos límite (entrada vacía, un solo elemento, duplicados) son justo lo que un entrevistador espera que preguntes antes de escribir y que pruebes después. Decidir qué debe devolver `mayor([])` (`undefined`, `-Infinity`, un error) es una decisión de diseño que se acuerda, no se adivina.",
  },
  {
    id: "entrevista-primer-paso-live-coding",
    kind: "opcion",
    concepts: ["eng.entrevistas"],
    difficulty: "base",
    prompt:
      "Te dan un problema de live coding. Esta lección propone, como criterio propio (no como norma), un orden de trabajo. ¿Cuál es el mejor primer paso?",
    options: opts(
      "Repetir el enunciado con tus palabras, preguntar por los casos límite (entrada vacía, duplicados, orden) y acordar uno o dos ejemplos antes de escribir código",
      "Escribir enseguida la solución más optimizada que se te ocurra, sin comentar nada",
      "Quedarte en silencio hasta tener algo que funcione",
      "Pegar de memoria la solución de otro problema parecido",
    ),
    correct: "a",
    explanation:
      "Un enunciado de entrevista suele estar incompleto a propósito o por prisa. Aclarar requisitos y casos límite evita resolver el problema equivocado, y pensar en voz alta hace visible tu razonamiento, que es lo que quien entrevista puede evaluar. Es criterio propio de la lección, contrastable con cada empresa: no hay una guía oficial de entrevistas.",
  },
  {
    id: "entrevista-respuesta-star",
    kind: "opcion",
    concepts: ["eng.entrevistas"],
    difficulty: "base",
    prompt:
      "Te preguntan: «Cuéntame una vez que tuviste un desacuerdo técnico en tu equipo». ¿Cuál de estas respuestas (todas ficticias) sigue el esquema STAR (Situación, Tarea, Acción, Resultado)?",
    options: opts(
      "«Siempre intento comunicarme bien y escuchar a los demás.»",
      "«Lo que haría es proponer una reunión y votar entre todos.»",
      "«Situación: el equipo discutía si migrar el estado global a una librería. Tarea: me pidieron una recomendación para el viernes. Acción: probé las dos opciones en el listado más lento y medí los renders con el profiler. Resultado: migramos solo ese módulo y su render pasó de 300 ms a 120 ms en mi medición.»",
      "«Nosotros siempre decidimos todo juntos y salió bien.»",
    ),
    correct: "c",
    explanation:
      "Una pregunta de comportamiento pide un caso real y pasado (no una intención ni un hábito general), con tu papel concreto («yo hice», no solo «nosotros»), una acción que se pueda describir y un resultado verificable. STAR es un esquema de uso habitual, pero aquí es criterio propio: no es una norma ni garantiza una buena entrevista. Los números del ejemplo son inventados y están solo para ilustrar.",
  },
  {
    id: "entrevista-apertura-diseno-frontend",
    kind: "opcion",
    concepts: ["eng.entrevistas"],
    difficulty: "base",
    prompt:
      "En una entrevista de diseño de frontend te piden «diseña un autocompletado de búsqueda». Como criterio propio de la lección, ¿cuál es la mejor apertura?",
    options: opts(
      "Elegir ya la librería de componentes y empezar a dibujar el CSS",
      "Aclarar requisitos y restricciones (qué se busca, cuántos resultados, móvil o escritorio, teclado y lectores de pantalla, latencia tolerable) y proponer después componentes, estado y flujo de datos nombrando los compromisos",
      "Escribir el componente completo y explicarlo al final",
      "Responder que depende de muchos factores sin comprometerte con ninguna decisión",
    ),
    correct: "b",
    explanation:
      "Una entrevista de diseño evalúa cómo razonas: qué preguntas haces, qué decisiones tomas y qué compromisos reconoces. Aclarar requisitos primero evita diseñar para un problema que no existe, y nombrar los compromisos (por ejemplo, rapidez de respuesta frente a número de peticiones) muestra criterio. Es criterio propio de la lección, no una norma.",
  },
];
