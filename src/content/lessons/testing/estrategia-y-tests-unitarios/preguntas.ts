import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "testunit-calls-por-referencia",
    kind: "predecir",
    concepts: ["test.unitarios"],
    difficulty: "trampa",
    prompt:
      "Este espía hecho a mano guarda los argumentos de cada llamada, igual que mock.calls en Vitest. Se llama con un objeto y después se modifica ese objeto. ¿Qué imprime?",
    code: code("js", `
function crearEspia() {
  const espia = (...args) => {
    espia.calls.push(args);
  };
  espia.calls = [];
  return espia;
}

const guardar = crearEspia();
const pedido = { lineas: 1 };
guardar(pedido);
pedido.lineas = 2;
console.log(guardar.calls[0][0].lineas + "|" + guardar.calls.length);
`),
    options: opts("1|1", "2|1", "1|2", "2|2"),
    correct: "b",
    explanation:
      "El espía guarda la referencia al objeto, no una copia: cuando pedido cambia, lo que ve calls[0][0] cambia también (2), y solo hubo una llamada (1). Vitest hace lo mismo: la documentación de mock.calls avisa de que los objetos se guardan por referencia, así que una aserción como toHaveBeenCalledWith(pedido) lee el estado actual del objeto, no el de la llamada (comprobado con Vitest 5.1.2).",
  },
  {
    id: "testunit-hoisting-modelo",
    kind: "predecir",
    concepts: ["test.unitarios"],
    difficulty: "trampa",
    prompt:
      "Vitest mueve las llamadas a vi.mock al principio del archivo, antes de los imports y del resto del código. Este modelo ejecuta una «fábrica» antes o después de declarar la constante que usa. ¿Qué imprime?",
    code: code("js", `
const resultados = [];
function ejecutar(fabrica) {
  try {
    resultados.push(fabrica());
  } catch (error) {
    resultados.push(error.name);
  }
}

ejecutar(() => externa); // como si estuviera «elevada» por encima de la declaración
const externa = 1;
ejecutar(() => externa); // ya declarada
console.log(resultados.join("|"));
`),
    options: opts("1|1", "undefined|1", "ReferenceError|ReferenceError", "ReferenceError|1"),
    correct: "d",
    explanation:
      "Una const no se puede leer antes de su declaración (zona muerta temporal): la primera llamada lanza ReferenceError y la segunda ya devuelve 1. Es exactamente lo que le pasa a una fábrica de vi.mock que usa una variable declarada en el archivo: como vi.mock se eleva, la fábrica se ejecuta antes de que exista la variable (Vitest muestra «Cannot access 'externa' before initialization»). La salida es vi.hoisted.",
  },
  {
    id: "testunit-mutantes-modelo",
    kind: "predecir",
    concepts: ["test.estrategia"],
    difficulty: "base",
    prompt:
      "Una función aplica un 50% de descuento a socios. Tres mutantes son versiones con un error pequeño. Una suite «solo sin descuento» y una suite completa se ejecutan contra los mutantes. ¿Qué mutantes sobreviven (pasan todos los casos) en cada suite?",
    code: code("js", `
const mutantes = {
  a: (s) => s,
  b: (s, socio) => (socio ? s * 0.25 : s),
  c: (s) => s * 0.5,
};

function sobreviven(casos) {
  return (
    Object.keys(mutantes)
      .filter((nombre) => casos.every(([s, socio, esperado]) => mutantes[nombre](s, socio) === esperado))
      .join("+") || "ninguno"
  );
}

const soloSinDescuento = [[100, false, 100]];
const completa = [[100, false, 100], [100, true, 50]];
console.log(sobreviven(soloSinDescuento) + "|" + sobreviven(completa));
`),
    options: opts("a+b|ninguno", "a+b|a+b", "c|ninguno", "a+b+c|ninguno"),
    correct: "a",
    explanation:
      "Con el caso sin descuento, a (devuelve el subtotal) y b (solo se equivoca con socios) dan 100 y sobreviven; c da 50 y muere. Con el caso de socio añadido, a da 100 (esperado 50), b da 25 y c falla el primer caso: no sobrevive ninguno. Un mutante que sobrevive es un error que tu suite no habría detectado, aunque la cobertura de líneas sea alta.",
  },
  {
    id: "testunit-mockreset",
    kind: "opcion",
    concepts: ["test.unitarios"],
    difficulty: "trampa",
    prompt:
      "En Vitest 5.1.2, ¿qué devuelve la última llamada y cuántas llamadas están registradas justo después de ella?",
    code: code("ts", `
const f = vi.fn(() => "impl");
f.mockReturnValue("otro");
f(); // devuelve "otro"
f.mockReset();
const valor = f();
console.log(valor, f.mock.calls.length);
`),
    options: opts("undefined y 1", "\"otro\" y 2", "\"impl\" y 1", "\"impl\" y 2"),
    correct: "c",
    explanation:
      "mockReset borra el historial (hace lo mismo que mockClear) y además reinicia la implementación; para vi.fn(impl) la documentación dice que vuelve a impl, no a una función vacía (solo vi.fn() sin implementación queda devolviendo undefined). Así, la llamada tras el reset devuelve \"impl\" y es la única registrada. Comprobado con Vitest 5.1.2. Si necesitas conservar el comportamiento y solo vaciar el historial, usa mockClear.",
  },
  {
    id: "testunit-restoreallmocks",
    kind: "opcion",
    concepts: ["test.unitarios"],
    difficulty: "trampa",
    prompt:
      "En Vitest 5.1.2, ¿qué imprime este código y por qué?",
    code: code("ts", `
const obj = { saludo: () => "real" };
const espia = vi.spyOn(obj, "saludo").mockReturnValue("falso");
obj.saludo(); // "falso"
vi.restoreAllMocks();
console.log(obj.saludo(), espia.mock.calls.length);
`),
    options: opts(
      "\"real\" y 1: el método original vuelve a estar en el objeto, y el historial del espía no se borra.",
      "\"falso\" y 1: restoreAllMocks solo limpia el historial.",
      "\"real\" y 0: restoreAllMocks restaura el método y vacía el historial.",
      "\"real\" y 2: la llamada posterior también se registra en el espía.",
    ),
    correct: "a",
    explanation:
      "vi.restoreAllMocks restaura las implementaciones originales de los espías creados con vi.spyOn y, según la documentación, no borra el historial ni reinicia la implementación del espía. Tras restaurar, obj.saludo es otra vez la función original, así que la llamada siguiente no pasa por el espía (1 llamada registrada). Si quieres además vaciar el historial, usa mockRestore sobre ese espía (que también lo reinicia) o vi.clearAllMocks. Comprobado con Vitest 5.1.2.",
  },
  {
    id: "testunit-vi-mock-hoisted",
    kind: "opcion",
    concepts: ["test.unitarios"],
    difficulty: "trampa",
    prompt:
      "Este archivo de test falla al empezar con «Cannot access 'externa' before initialization». ¿Qué arreglo funciona (comprobado con Vitest 5.1.2)?",
    code: code("ts", `
import { vi, test, expect } from "vitest";

const externa = vi.fn(() => 1);
vi.mock("./cupones", () => ({ obtenerCupon: externa }));

import { obtenerCupon } from "./cupones";

test("usa el mock", () => {
  expect(obtenerCupon("A")).toBe(1);
});
`),
    options: opts(
      "Mover la línea de vi.mock por debajo de los imports: así «externa» ya existe cuando se ejecuta.",
      "Declarar externa con let en lugar de const.",
      "Envolver el import de ./cupones en try/catch.",
      "Crear el mock con const { externa } = vi.hoisted(() => ({ externa: vi.fn(() => 1) })) y usarlo en la fábrica.",
    ),
    correct: "d",
    explanation:
      "vi.mock se eleva al principio del archivo, pase lo que pase con su posición: la fábrica se ejecuta antes de que se inicialice la variable (la documentación avisa de que no puede usar variables del ámbito exterior salvo las de vi.hoisted). let tiene la misma zona muerta que const, y try/catch no cambia el orden. vi.hoisted ejecuta su función también al principio y devuelve el valor para que la fábrica lo use; es la forma documentada (comprobado: con vi.hoisted el test pasa).",
  },
  {
    id: "testunit-llamada-interna",
    kind: "opcion",
    concepts: ["test.unitarios"],
    difficulty: "trampa",
    prompt:
      "El módulo mod.ts exporta a() y b(), y a() llama a b() dentro del mismo archivo. En el test se espía b del módulo y se le fija el valor \"falso-b\". ¿Qué devuelve mod.a() (Vitest 5.1.2)?",
    code: code("ts", `
// mod.ts
export function b() { return "real-b"; }
export function a() { return "a:" + b(); }

// mod.test.ts
import * as mod from "./mod";
vi.spyOn(mod, "b").mockReturnValue("falso-b");
console.log(mod.a());
`),
    options: opts("\"a:falso-b\"", "\"a:real-b\"", "Lanza un error: no se puede espiar un export.", "\"falso-b\""),
    correct: "b",
    explanation:
      "La guía de mocking de Vitest lo advierte: el mock solo afecta al acceso desde fuera del módulo; si una función del módulo llama a otra del mismo módulo, usa la definición original. Medido: mod.a() devolvió \"a:real-b\" mientras que mod.b() directo devolvió \"falso-b\". Por eso conviene diseñar el código con dependencias que se puedan sustituir (pasarlas como parámetro) en vez de depender de sustituir llamadas internas.",
  },
  {
    id: "testunit-cobertura-sin-aserciones",
    kind: "opcion",
    concepts: ["test.estrategia"],
    difficulty: "base",
    prompt:
      "Este test pasa y el informe de cobertura de Vitest (proveedor v8) marca el archivo descuento.ts con 100% de sentencias, ramas, funciones y líneas. ¿Qué demuestra ese 100%?",
    code: code("ts", `
// descuento.ts
export function descuento(subtotal: number, esSocio: boolean): number {
  if (esSocio) return subtotal * 0.9;
  return subtotal;
}

// descuento.test.ts
test("ejecuta todo", () => {
  descuento(100, true);
  descuento(100, false);
});
`),
    options: opts(
      "Que el cálculo del descuento es correcto en las dos ramas.",
      "Que no se puede introducir ningún error en descuento.ts sin que un test falle.",
      "Que todas las sentencias y ramas se ejecutaron durante los tests; no que se comprobara ningún resultado.",
      "Que el test es un test unitario bien escrito.",
    ),
    correct: "c",
    explanation:
      "Lo medimos: este test sin una sola aserción dio 100% en las cuatro métricas. La cobertura dice qué código se ejecutó, no qué se verificó: sirve para encontrar lo que ningún test toca, no para demostrar que lo cubierto esté bien. Por eso se complementa con aserciones sobre el resultado y, si quieres medir la capacidad de detectar errores, con mutation testing.",
  },
  {
    id: "testunit-trofeo",
    kind: "opcion",
    concepts: ["test.estrategia"],
    difficulty: "base",
    prompt:
      "Kent C. Dodds presentó el «testing trophy» en 2018. Según su propia descripción, ¿cuál de estas afirmaciones es correcta?",
    options: opts(
      "Tiene cuatro capas: estática (tipos y linter), unitarios, integración y E2E, y es una guía de retorno de inversión (confianza frente a tiempo), no una norma.",
      "Tiene tres capas, unitarios, integración y E2E; los tipos y el linter no cuentan porque no ejecutan el código.",
      "Propone que la inmensa mayoría de los tests sean unitarios con todas las dependencias sustituidas por mocks.",
      "Propone probar solo con E2E, porque son los únicos que se parecen al uso real.",
    ),
    correct: "a",
    explanation:
      "Dodds añadió la capa estática (comprobación de tipos y linter) como base, y define unidad como una función, clase u objeto con lógica y test de integración como el que prueba varias unidades colaborando. Explica el trofeo como retorno de inversión, donde «retorno» es confianza e «inversión» es tiempo, y defiende que cuanto más se parecen tus tests a cómo se usa el software, más confianza dan (de ahí «mayormente integración»). Son sus definiciones de trabajo, no un estándar, y existen otras.",
  },
  {
    id: "testunit-test-atado-a-implementacion",
    kind: "opcion",
    concepts: ["test.estrategia", "test.unitarios"],
    difficulty: "trampa",
    prompt:
      "Dos tests prueban totalConCupon, que internamente usa una función privada del módulo utils llamada redondear. Después se renombra redondear y se fusiona dentro de otra función, sin cambiar lo que devuelve totalConCupon. ¿Qué ocurre?",
    code: code("ts", `
test("A", () => {
  const espia = vi.spyOn(utils, "redondear");
  totalConCupon(19.99, "DIEZ");
  expect(espia).toHaveBeenCalledWith(17.991);
});

test("B", () => {
  expect(totalConCupon(19.99, "DIEZ")).toBe(17.99);
});
`),
    options: opts(
      "A y B siguen en verde: el comportamiento no ha cambiado.",
      "A y B fallan: cualquier cambio en el módulo rompe sus tests.",
      "A sigue en verde y B falla, porque B es el que depende del redondeo.",
      "A falla (el espía no encuentra la propiedad) y B sigue en verde: A estaba atado a la implementación, B al comportamiento.",
    ),
    correct: "d",
    explanation:
      "A comprueba cómo se calcula (qué función interna se llama y con qué), y deja de funcionar al refactorizar aunque el resultado sea el mismo: con una propiedad que ya no existe, vi.spyOn lanza un error («The property … is not defined on the object», medido). B comprueba lo que ve quien usa la función, y sigue en verde. Los tests atados a la implementación son los que hacen que «cada refactor rompa treinta tests» sin proteger nada que el usuario note.",
  },
  {
    id: "testunit-reloj-falso",
    kind: "opcion",
    concepts: ["test.unitarios"],
    difficulty: "base",
    prompt:
      "Con Vitest 5.1.2: se activan los timers falsos, se fija la hora y se programa un callback a 1000 ms que anota la hora. ¿Qué hora anota el callback tras avanzar el reloj 1000 ms?",
    code: code("ts", `
vi.useFakeTimers();
vi.setSystemTime(new Date("2026-01-02T03:04:05Z"));
const cb = vi.fn(() => new Date().toISOString());
setTimeout(cb, 1000);
vi.advanceTimersByTime(999);
vi.advanceTimersByTime(1);
// cb.mock.results[0].value ?
`),
    options: opts(
      "\"2026-01-02T03:04:05.000Z\": setSystemTime congela la hora.",
      "\"2026-01-02T03:04:06.000Z\": avanzar los timers también avanza la hora falsa.",
      "La hora real del ordenador, porque Date no se sustituye.",
      "Un error: setSystemTime y setTimeout no se pueden combinar.",
    ),
    correct: "b",
    explanation:
      "Medido: tras 999 ms el callback aún no se había ejecutado (hora falsa 03:04:05.999Z); al avanzar 1 ms más se ejecutó y anotó 2026-01-02T03:04:06.000Z. Con useFakeTimers el reloj es falso y avanza con advanceTimersByTime; la guía de Vitest dice que useFakeTimers también cambia Date y que setSystemTime no se restablece solo (hay que llamar a vi.useRealTimers()). Así se prueba código con retardos o caducidades sin esperar de verdad.",
  },
];
