import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "cortocircuito-perezoso",
    kind: "predecir",
    concepts: ["js.cortocircuito"],
    difficulty: "trampa",
    prompt: "¿Qué imprime? Fíjate en cuántas veces se llama a track.",
    code: code("js", `
let calls = 0;
function track(value) {
  calls++;
  return value;
}
const a = track(0) && track("x");
const b = track("") || track(null) || track("fin");
console.log(a, b, calls);
`),
    options: opts("0 fin 4", "false fin 5", "0 fin 5", "false true 4"),
    correct: "a",
    explanation:
      "&& y || devuelven uno de sus operandos, no un booleano. track(0) devuelve 0, que es falsy, así que && se detiene ahí y devuelve 0: track(\"x\") nunca se ejecuta. En la segunda línea, || evalúa de izquierda a derecha y se detiene en el primer valor truthy: \"\" y null son falsy, \"fin\" es truthy. En total se llamó a track 4 veces (1 + 3), no 5.",
  },
  {
    id: "cortocircuito-asignacion-logica",
    kind: "predecir",
    concepts: ["js.cortocircuito"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
const a = { timeout: 0, retries: null, label: "" };
const b = { timeout: 0, retries: null, label: "" };
a.timeout ||= 3000;
a.retries ||= 3;
a.label ||= "sin nombre";
b.timeout ??= 3000;
b.retries ??= 3;
b.label ??= "sin nombre";
console.log(a.timeout, a.retries, a.label);
console.log(b.timeout, b.retries, JSON.stringify(b.label));
`),
    options: opts(
      "3000 3 sin nombre\n0 3 \"\"",
      "3000 3 sin nombre\n3000 3 \"\"",
      "3000 3 sin nombre\n3000 3 \"sin nombre\"",
      "0 3 \n0 3 \"\"",
    ),
    correct: "a",
    explanation:
      "x ||= y asigna si x es falsy, así que pisa el 0 y el \"\", que eran valores legítimos. x ??= y solo asigna si x es null o undefined: el 0 y el \"\" se quedan y solo retries (null) recibe el valor por defecto. Para configuración, casi siempre quieres ??=.",
  },
  {
    id: "cortocircuito-optional-chaining",
    kind: "predecir",
    concepts: ["js.cortocircuito"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
const user = {
  profile: null,
  tags: ["admin"],
  greet() {
    return "hola";
  },
};
console.log(user.profile?.name);
console.log(user.save?.());
console.log(user.greet?.());
console.log(user.tags?.[1] ?? "sin tag");
console.log(user.settings?.theme.color);
`),
    options: opts(
      "undefined\nundefined\nhola\nsin tag\nundefined",
      "undefined\nUncaught TypeError",
      "null\nundefined\nhola\nsin tag\nundefined",
      "undefined\nundefined\nhola\nsin tag\nUncaught TypeError",
    ),
    correct: "a",
    explanation:
      "?. devuelve undefined (no null) si lo de la izquierda es null o undefined. user.save?.() no llama a nada porque save es undefined; greet?.() sí la llama. tags?.[1] es undefined (el índice 1 no existe) y ?? lo reemplaza. La última línea es la trampa: cuando settings?. corta, corta toda la cadena, así que .theme.color ni se evalúa y no hay TypeError.",
  },
  {
    id: "cortocircuito-mezclar-nullish",
    kind: "opcion",
    concepts: ["js.cortocircuito"],
    difficulty: "base",
    prompt: "¿Qué pasa con esta línea?",
    code: code("js", `
const port = process.env.PORT || config.port ?? 8080;
`),
    options: opts(
      "Se evalúa como (process.env.PORT || config.port) ?? 8080",
      "Se evalúa como process.env.PORT || (config.port ?? 8080)",
      "Es un SyntaxError: ?? no se puede combinar con || o && sin paréntesis",
      "Funciona, pero ?? se ignora porque || tiene mayor precedencia",
    ),
    correct: "c",
    explanation:
      "La especificación prohíbe mezclar ?? con || o && sin paréntesis explícitos, justamente para que no tengas que adivinar la precedencia. El archivo entero ni siquiera llega a ejecutarse: falla al parsearse. Escribe (a || b) ?? c o a || (b ?? c) según lo que quieras.",
  },
  {
    id: "control-for-in-array",
    kind: "predecir",
    concepts: ["js.control-flujo"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
const tags = ["react", "next"];
tags.source = "api";
let keys = "";
let values = "";
for (const k in tags) keys += k + " ";
for (const v of tags) values += v + " ";
console.log(keys.trim());
console.log(values.trim());
console.log(typeof Object.keys(tags)[0]);
`),
    options: opts(
      "0 1 source\nreact next\nstring",
      "0 1\nreact next\nnumber",
      "0 1 source\nreact next api\nstring",
      "react next\n0 1\nnumber",
    ),
    correct: "a",
    explanation:
      "for...in recorre las claves enumerables del objeto (incluidas las heredadas), no los elementos: incluye la propiedad extra source y las claves son strings (\"0\", \"1\"), no números. for...of usa el iterador del array, que solo produce los elementos indexados. Por eso en arrays se usa for...of (o métodos como map/forEach), nunca for...in.",
  },
  {
    id: "control-switch-fallthrough",
    kind: "predecir",
    concepts: ["js.control-flujo"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
function label(status) {
  let out = "";
  switch (status) {
    case 1:
      out += "uno ";
    case "2":
      out += "dos ";
      break;
    case 2:
      out += "DOS ";
    default:
      out += "otro";
  }
  return out.trim();
}
console.log(label(1));
console.log(label(2));
console.log(label("1"));
`),
    options: opts(
      "uno dos\nDOS otro\notro",
      "uno\nDOS\nuno",
      "uno dos\ndos\nuno dos",
      "uno\nDOS otro\notro",
    ),
    correct: "a",
    explanation:
      "Sin break, un case sigue ejecutando los siguientes (fallthrough): label(1) entra en case 1 y sigue en case \"2\" hasta el break. switch compara con ===, así que 2 no coincide con \"2\" y sí con case 2, que cae en default. \"1\" no es igual a 1 en comparación estricta, así que solo se ejecuta default.",
  },
  {
    id: "cortocircuito-tabla-operadores",
    kind: "predecir",
    concepts: ["js.cortocircuito", "js.coercion"],
    difficulty: "base",
    prompt: "Cada resultado se pasa por String y se unen con comas. ¿Qué imprimen las tres líneas?",
    code: code("js", `
const valores = [0, "", null, undefined, false, NaN, "x"];
console.log(valores.map((v) => String(v || "def")).join());
console.log(valores.map((v) => String(v ?? "def")).join());
console.log(valores.map((v) => String(v && "def")).join());
`),
    options: opts(
      "def,def,def,def,def,def,x\n0,,def,def,false,NaN,x\n0,,null,undefined,false,NaN,def",
      "def,def,def,def,def,def,x\ndef,def,def,def,def,def,x\n0,,null,undefined,false,NaN,def",
      "def,def,def,def,def,def,x\n0,,def,def,false,NaN,x\ndef,def,def,def,def,def,def",
      "0,,def,def,false,NaN,x\n0,,def,def,false,NaN,x\n0,,null,undefined,false,NaN,def",
    ),
    correct: "a",
    explanation:
      "|| sustituye cualquier falsy (los seis primeros) y deja pasar solo \"x\". ?? solo sustituye null y undefined: 0, \"\", false y NaN se quedan como están. && hace lo contrario de ||: si la izquierda es falsy la devuelve tal cual (de ahí 0, \"\", null, undefined, false y NaN) y solo \"x\" llega a la derecha y devuelve \"def\". Esta es la regla detrás del 0 que aparece en JSX con `{count && <X />}`.",
  },
  {
    id: "cortocircuito-efectos-evaluados",
    kind: "predecir",
    concepts: ["js.cortocircuito"],
    difficulty: "trampa",
    prompt: "¿Qué imprime? (llamadas cuenta cuántas veces se ejecutó la función).",
    code: code("js", `
let llamadas = 0;
const f = () => {
  llamadas++;
  return 1;
};

const r1 = 0 && f();
const r2 = 1 || f();
const r3 = null ?? f();
const r4 = 0 ?? f();
console.log(r1, r2, r3, r4, llamadas);
`),
    options: opts(
      "0 1 1 0 1",
      "0 1 1 1 2",
      "0 1 1 0 4",
      "false 1 1 0 1",
    ),
    correct: "a",
    explanation:
      "0 && f(): la izquierda es falsy, el resultado ya está decidido (es el propio 0) y f no se ejecuta. 1 || f(): la izquierda es truthy, tampoco se ejecuta. null ?? f(): null activa la derecha, f se ejecuta una vez y devuelve 1. 0 ?? f(): 0 no es null ni undefined, así que se queda como 0 y f no se ejecuta. Total: una llamada. Fíjate además en que r1 es 0 y no false: && devuelve un operando, no un booleano.",
  },
  {
    id: "control-etiquetas-continue",
    kind: "predecir",
    concepts: ["js.control-flujo"],
    difficulty: "trampa",
    prompt: "¿Qué imprime? (cada console.log escribe una línea \"i j\").",
    code: code("js", `
outer: for (let i = 0; i < 3; i++) {
  for (let j = 0; j < 3; j++) {
    if (j === 1) continue outer;
    if (i === 2) break outer;
    console.log(i, j);
  }
}
console.log("fin");
`),
    options: opts(
      "0 0\n1 0\nfin",
      "0 0\n0 2\n1 0\n1 2\nfin",
      "0 0\n1 0\n2 0\nfin",
      "0 0\nfin",
    ),
    correct: "a",
    explanation:
      "continue outer salta a la siguiente iteración del bucle de fuera, no del de dentro. Con i = 0: j = 0 imprime \"0 0\" y en j = 1 se pasa a i = 1. Con i = 1: igual, imprime \"1 0\". Con i = 2: la primera comprobación de j (0) no es 1, pero entonces se cumple i === 2 y break outer sale de los dos bucles antes de imprimir nada. Después se imprime \"fin\". Sin etiquetas, break y continue solo afectan al bucle más interno.",
  },
];
