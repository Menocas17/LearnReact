import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "maq-combinaciones",
    kind: "predecir",
    concepts: ["state.maquinas"],
    difficulty: "base",
    prompt:
      "Un componente guarda tres banderas independientes: `cargando`, `error` y `pagado`. El código cuenta todas las combinaciones posibles y cuántas tienen sentido (como mucho una bandera activa a la vez). ¿Qué imprime?",
    code: code("js", `
const banderas = ["cargando", "error", "pagado"];
let total = 0;
let conSentido = 0;
for (let mascara = 0; mascara < 2 ** banderas.length; mascara++) {
  const activas = banderas.filter((_, i) => mascara & (1 << i));
  total++;
  if (activas.length <= 1) conSentido++;
}
console.log(total + " " + conSentido);
`),
    options: opts("3 3", "8 4", "6 4", "8 3"),
    correct: "b",
    explanation:
      "Tres banderas booleanas forman 2 x 2 x 2 = 8 combinaciones, pero solo 4 tienen sentido: ninguna activa (reposo) o exactamente una (cargando, error o pagado). Las otras 4 son estados imposibles que el código no impide. Con un único valor `estado` de cuatro posibilidades, solo existen las 4 que importan.",
  },
  {
    id: "maq-union-asignaciones",
    kind: "opcion",
    concepts: ["state.maquinas", "ts.uniones-discriminadas"],
    difficulty: "base",
    prompt:
      "Con este tipo, ¿cuáles de las cuatro asignaciones de abajo da error el compilador de TypeScript (modo estricto)?",
    code: code("ts", `
type Pago =
  | { estado: "inactivo" }
  | { estado: "enviando" }
  | { estado: "error"; mensaje: string }
  | { estado: "pagado"; recibo: string };

const p1: Pago = { estado: "enviando" };
const p2: Pago = { estado: "error" };
const p3: Pago = { estado: "pagado", recibo: "R-1" };
const p4: Pago = { estado: "inactivo", mensaje: "x" };
`),
    options: opts(
      "Solo `p2`: falta el `mensaje` del estado de error",
      "Solo `p4`: `mensaje` no existe en el estado `inactivo`",
      "`p2` y `p4`: a `p2` le falta `mensaje` y a `p4` le sobra",
      "Ninguna: `estado` es solo una etiqueta y las propiedades extra o ausentes se permiten",
    ),
    correct: "c",
    explanation:
      "Cada miembro de la unión declara exactamente sus datos. `p2` da TS2322 (falta `mensaje` en el miembro `error`) y `p4` da TS2353 (`mensaje` no existe en el miembro `inactivo`); `p1` y `p3` compilan. Comprobado con el compilador 5.9.3. Esa es la ganancia respecto a las banderas: las combinaciones absurdas ni siquiera se pueden escribir.",
  },
  {
    id: "maq-tabla-eventos",
    kind: "predecir",
    concepts: ["state.maquinas", "react.usereducer"],
    difficulty: "trampa",
    prompt:
      "Una máquina mínima escrita como tabla de transiciones. Los eventos que el estado actual no maneja se ignoran. ¿Qué imprime?",
    code: code("js", `
const tabla = {
  inactivo: { PAGAR: "enviando" },
  enviando: { OK: "pagado", FALLO: "fallido" },
  fallido: { REINTENTAR: "enviando" },
  pagado: {},
};
function siguiente(estado, evento) {
  return tabla[estado][evento] ?? estado;
}

let estado = "inactivo";
const pasos = [];
for (const evento of ["OK", "PAGAR", "PAGAR", "FALLO", "PAGAR", "REINTENTAR", "OK", "FALLO"]) {
  estado = siguiente(estado, evento);
  pasos.push(estado);
}
console.log(pasos.join(" > "));
`),
    options: opts(
      "inactivo > enviando > enviando > fallido > fallido > enviando > pagado > pagado",
      "pagado > enviando > enviando > fallido > enviando > enviando > pagado > fallido",
      "inactivo > enviando > enviando > fallido > enviando > enviando > pagado > pagado",
      "inactivo > enviando > fallido > fallido > fallido > enviando > pagado > fallido",
    ),
    correct: "a",
    explanation:
      "`OK` en `inactivo` no está en la tabla: se ignora y el estado sigue siendo `inactivo`. `PAGAR` lleva a `enviando`; el segundo `PAGAR` ya no está permitido en `enviando` y se ignora. `FALLO` lleva a `fallido`; `PAGAR` en `fallido` se ignora (solo vale `REINTENTAR`), que vuelve a `enviando`; `OK` lleva a `pagado`, que no maneja nada, así que el último `FALLO` también se ignora. La tabla define qué eventos puede aceptar cada estado: lo demás no pasa.",
  },
  {
    id: "maq-efecto-fuera-de-transicion",
    kind: "opcion",
    concepts: ["state.maquinas", "react.usereducer"],
    difficulty: "trampa",
    prompt:
      "El reducer de este componente ignora `PAGAR` salvo en `inactivo`. El usuario hace clic dos veces seguidas en el botón (que no está deshabilitado) y `cobrar` nunca llega a resolverse. ¿Cuántas veces se llama a `cobrar` y qué muestra el botón? (Comprobado con React 19.3.)",
    code: code("tsx", `
function reducer(s: { estado: string }, e: { tipo: "PAGAR" }) {
  return s.estado === "inactivo" && e.tipo === "PAGAR" ? { estado: "enviando" } : s;
}

function Pagar({ cobrar }: { cobrar: () => void }) {
  const [s, dispatch] = useReducer(reducer, { estado: "inactivo" });
  function pulsar() {
    dispatch({ tipo: "PAGAR" });
    cobrar();
  }
  return <button onClick={pulsar}>{s.estado === "enviando" ? "Enviando…" : "Pagar"}</button>;
}
`),
    options: opts(
      "Una vez: el reducer ignora el segundo `PAGAR` y eso impide también la llamada",
      "Una vez: React agrupa los dos clics en un solo render",
      "Ninguna hasta que `cobrar` se resuelva",
      "Dos veces, y el botón muestra `Enviando…`: el reducer ignora el evento, pero `cobrar()` no depende de la transición",
    ),
    correct: "d",
    explanation:
      "Un reducer solo calcula el siguiente estado; no decide si se ejecuta el código que hay a su lado. `cobrar()` está en el manejador, así que se ejecuta en cada clic (2 llamadas), mientras que el segundo `PAGAR` sí se descarta. El efecto secundario hay que atarlo a la transición: comprobar el estado actual antes de lanzarlo (o, en XState, declararlo como acción o actor del estado). Es el doble cobro del ticket.",
  },
  {
    id: "maq-union-no-basta",
    kind: "opcion",
    concepts: ["state.maquinas", "ts.uniones-discriminadas"],
    difficulty: "trampa",
    prompt:
      "Con la unión `Pago` de antes, este reducer permite pasar de `inactivo` a `pagado` sin haber enviado nada. ¿Qué dice el compilador de TypeScript?",
    code: code("ts", `
type Evento = { tipo: "PAGAR" } | { tipo: "OK" };

function reducer(p: Pago, e: Evento): Pago {
  if (e.tipo === "OK") return { estado: "pagado", recibo: "R-1" };
  return p;
}
`),
    options: opts(
      "Error: no se puede ir de `Pago` a `pagado` sin comprobar el estado actual",
      "Nada: compila. La unión descarta estados imposibles, pero no transiciones imposibles; esa regla hay que escribirla (según el estado actual) o la da una máquina",
      "Error TS2366: faltan casos en el reducer",
      "Compila, pero TypeScript avisa con un warning de que la transición es dudosa",
    ),
    correct: "b",
    explanation:
      "El tipo de retorno `Pago` admite `{ estado: \"pagado\", recibo }`, y eso es todo lo que TypeScript comprueba: no sabe qué transiciones son legales. Compila sin diagnósticos (comprobado con 5.9.3). La unión discriminada elimina los estados imposibles; las transiciones imposibles se evitan haciendo que el reducer ramifique primero por el estado actual (como en la tabla) o con una máquina de estados explícita.",
  },
  {
    id: "maq-exhaustivo",
    kind: "opcion",
    concepts: ["state.maquinas", "ts.uniones-discriminadas"],
    difficulty: "base",
    prompt:
      "Esta función tiene un `switch` sobre `p.estado` con un `default` que asigna `p` a `never`. Alguien añade el miembro `{ estado: \"cancelado\" }` a la unión y no toca la función. ¿Qué ocurre al compilar?",
    code: code("ts", `
function texto(p: Pago): string {
  switch (p.estado) {
    case "inactivo": return "Pagar";
    case "enviando": return "Enviando…";
    case "error": return p.mensaje;
    case "pagado": return p.recibo;
    default: {
      const _nunca: never = p;
      return _nunca;
    }
  }
}
`),
    options: opts(
      "Nada: el `default` cubre el caso nuevo en tiempo de ejecución, así que compila",
      "Error en cada `case`, porque `p` ya no se estrecha correctamente",
      "Error TS2322 en `const _nunca: never = p`: el tipo `{ estado: \"cancelado\" }` no es asignable a `never`",
      "Error solo en ejecución: lanza una excepción al recibir `cancelado`",
    ),
    correct: "c",
    explanation:
      "Con los cuatro `case`, en el `default` `p` se estrecha a `never`. Al añadir `cancelado`, en el `default` `p` sigue siendo ese miembro, que no es asignable a `never`: el compilador marca esa línea (TS2322, comprobado con 5.9.3) y te dice qué falta tratar. Es la comprobación de exhaustividad del manual de TypeScript y la forma de que añadir un estado obligue a revisar todas las pantallas que dependen de él.",
  },
  {
    id: "maq-xstate-ignora",
    kind: "opcion",
    concepts: ["state.maquinas"],
    difficulty: "base",
    prompt:
      "Máquina XState v5 con estados `inactivo`, `enviando`, `fallido` y `pagado`. En `inactivo` solo se declara el evento `PAGAR`. Un actor recién arrancado en `inactivo` recibe `actor.send({ type: \"OK\" })`. ¿Qué pasa?",
    options: opts(
      "Nada: no hay ninguna transición para `OK` en `inactivo`, así que el estado no cambia y no se lanza ningún error",
      "Lanza un error, porque el evento no está declarado en el estado actual",
      "Pasa a `pagado`, porque `OK` está declarado en otro estado de la máquina",
      "Se guarda en una cola y se aplica cuando el estado lo declare",
    ),
    correct: "a",
    explanation:
      "La documentación de transiciones de Stately lo dice así: si no hay transiciones habilitadas, no se toma ninguna y el estado no cambia. Lo comprobamos ejecutando xstate 5.33.5: el estado siguió siendo `inactivo` y no hubo excepción. Por eso un doble `PAGAR` en `enviando` es inofensivo: la propia estructura de la máquina lo descarta. No hay cola de eventos pendientes para estados futuros.",
  },
  {
    id: "maq-xstate-guard",
    kind: "opcion",
    concepts: ["state.maquinas"],
    difficulty: "trampa",
    prompt:
      "En XState v5 la transición `REINTENTAR` de `fallido` a `enviando` lleva `guard: \"quedanIntentos\"` (`context.intentos < 3`) y una acción que suma 1 a `intentos`. El actor ya ha fallado tres veces (`intentos` vale 3, estado `fallido`) y recibe `REINTENTAR`. ¿Qué pasa?",
    options: opts(
      "Pasa a `enviando` y `intentos` vale 4: los guards solo avisan",
      "Se ignora el evento: el estado sigue siendo `fallido` e `intentos` sigue valiendo 3, sin error",
      "Lanza un error de guard al enviar el evento",
      "Pasa a `enviando` pero sin ejecutar la acción, así que `intentos` sigue valiendo 3",
    ),
    correct: "b",
    explanation:
      "Un guard que devuelve `false` impide la transición entera: ni cambia el estado ni se ejecutan sus acciones, y no se lanza nada (la doc de guards: si la condición es falsa, la transición no se toma). Comprobado con xstate 5.33.5: tras el cuarto `REINTENTAR` el valor seguía siendo `fallido` y `intentos` 3. Es la forma declarativa de expresar «máximo tres intentos» sin un `if` suelto en un manejador.",
  },
  {
    id: "maq-xstate-can",
    kind: "opcion",
    concepts: ["state.maquinas"],
    difficulty: "base",
    prompt:
      "Con `@xstate/react` usas `const [snap, send] = useMachine(maquinaDePago)` y pintas `<button disabled={!snap.can({ type: \"PAGAR\" })}>`. El usuario hace clic en el botón estando en `inactivo`. ¿Cómo queda el botón tras el clic (`PAGAR` solo se maneja en `inactivo`)? (Comprobado con React 19.3, xstate 5.33.5 y @xstate/react 6.1.0.)",
    options: opts(
      "Habilitado, porque `can` solo se evalúa en el primer render",
      "Habilitado: `can` informa de si el evento cambiaría el contexto, no el estado",
      "Habilitado hasta que otro evento lo cambie manualmente",
      "Deshabilitado: el snapshot nuevo ya está en `enviando`, donde `can({ type: \"PAGAR\" })` es `false`",
    ),
    correct: "d",
    explanation:
      "`useMachine` devuelve el snapshot actual y vuelve a renderizar cuando cambia. Tras el clic el actor está en `enviando`, donde `PAGAR` no tiene transición, así que `snap.can(...)` da `false` y el botón queda deshabilitado (lo comprobamos con React real: el botón queda deshabilitado y un segundo clic ya no hace nada). La interfaz se deriva de la máquina en vez de repetir las reglas en banderas sueltas.",
  },
  {
    id: "maq-cuando-usar",
    kind: "opcion",
    concepts: ["state.maquinas"],
    difficulty: "base",
    prompt:
      "¿Cuál de estos casos es el mejor candidato a modelarse como máquina de estados (con `useReducer` y una unión, o con XState)?",
    options: opts(
      "Abrir y cerrar un desplegable con un booleano `abierto`",
      "El texto de un campo de búsqueda",
      "Un pago con reintentos: reposo, envío, error recuperable, éxito y cancelación, donde cada evento solo vale en ciertos estados",
      "Un contador de «me gusta» que solo sube",
    ),
    correct: "c",
    explanation:
      "Una máquina compensa cuando hay varios modos que se excluyen entre sí y los eventos valen solo en algunos de ellos: pagos, asistentes por pasos, subidas con progreso o reconexión. Un booleano de abrir/cerrar, un texto o un contador no tienen estados imposibles que prevenir: añadir una máquina sería ceremonia sin beneficio. La propia documentación de React recomienda un único `status` en lugar de banderas contradictorias; XState es el paso siguiente cuando las transiciones también deben ser explícitas.",
  },
];
