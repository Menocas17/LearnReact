import type { ProjectGuide } from "../types";

export const guidesM03: readonly ProjectGuide[] = [
  {
    projectId: "p03-store",
    brief:
      "Vas a construir la mini biblioteca de estado que hay detrás de herramientas como Zustand o Redux: una caja que guarda un estado, deja que cualquiera lo lea, lo actualice y se suscriba a sus cambios. Es el mejor ejercicio para unir closures (el estado vive en una variable privada), inmutabilidad (cada cambio crea un estado nuevo) y colecciones (los suscriptores). Además es exactamente el contrato que React espera de una store externa.",
    requirements: [
      "createStore(estadoInicial) devuelve { getState, setState, subscribe, reset }.",
      "setState acepta un objeto parcial (se fusiona) o una función (estadoActual) => parcial. Siempre crea un objeto de estado nuevo.",
      "subscribe(listener) registra un escucha, lo llama tras cada cambio con (estadoNuevo, estadoAnterior) y devuelve una función para darse de baja. Darse de baja dos veces no falla.",
      "subscribeSelector(selector, listener): el escucha solo se ejecuta cuando el valor seleccionado cambia (comparación con Object.is).",
      "Si setState no cambia nada realmente (mismos valores), no se notifica a nadie y getState devuelve la misma referencia.",
      "reset() vuelve al estado inicial y notifica.",
      "Ejemplo funcional: un contador y una lista de tareas usando la store sin framework.",
    ],
    constraints: [
      "Sin dependencias. El estado es privado: solo se accede mediante la API.",
      "getState nunca devuelve una referencia que permita mutar el estado interno sin pasar por setState (congela el estado en desarrollo o documenta cómo evitarlo).",
      "Un escucha que lanza una excepción no debe impedir que se notifique a los demás.",
    ],
    steps: [
      "Escribe primero los tests de la API (getState, setState, subscribe).",
      "Implementa con un closure: una variable para el estado y un Set para los suscriptores.",
      "Añade selectores y la comparación con Object.is.",
      "Pruébala con un ejemplo en HTML y, si te animas, con useSyncExternalStore en un componente de React.",
      "Documenta la API y un ejemplo de uso en el README.",
    ],
    deliverable:
      "Enlace a un repositorio público (o la ruta del código) con la librería, sus tests, un ejemplo ejecutable y el README.",
    passScore: 70,
    rubric: [
      {
        id: "api",
        title: "API completa y correcta",
        points: 20,
        concepts: ["js.closures"],
        evidence: "Los tests de la API y la lectura del código de createStore.",
        levels: {
          full: "Todos los métodos existen, hacen lo que dice el enunciado y los argumentos de los escuchas son los pedidos.",
          partial: "Falta un método (reset, subscribeSelector) o alguno no cubre todos los casos (por ejemplo setState sin función).",
          none: "Faltan varios métodos o no funcionan.",
        },
      },
      {
        id: "closures",
        title: "Estado privado con closures",
        points: 15,
        concepts: ["js.closures", "patrones.modulo-factory"],
        evidence: "Dónde vive el estado y cómo se accede a él.",
        levels: {
          full: "El estado y los suscriptores están en el closure; desde fuera no hay forma de tocarlos salvo por la API.",
          partial: "Funciona, pero el estado se expone como propiedad del objeto devuelto o hay un this mal usado.",
          none: "Estado global o accesible y modificable desde fuera.",
        },
      },
      {
        id: "inmutabilidad",
        title: "Inmutabilidad real",
        points: 20,
        concepts: ["js.inmutabilidad", "js.valor-referencia"],
        evidence: "setState: ¿crea un objeto nuevo? ¿Un test comprueba que el estado anterior no cambió? ¿Qué pasa si el consumidor muta lo que recibe de getState?",
        levels: {
          full: "Cada cambio produce un objeto nuevo, el anterior queda intacto (hay un test) y el estado no puede mutarse desde fuera por accidente.",
          partial: "Crea objetos nuevos, pero la protección contra mutación externa no existe o no hay test.",
          none: "setState muta el estado existente.",
        },
      },
      {
        id: "suscriptores",
        title: "Suscripciones sin fugas ni sorpresas",
        points: 20,
        concepts: ["js.map-set", "patrones.observer"],
        evidence: "Estructura de suscriptores, la función de baja, duplicados y la ejecución si un escucha lanza error o se da de baja durante la notificación.",
        levels: {
          full: "Usa un Set, la baja es idempotente, un escucha que falla no impide los demás y darse de baja durante una notificación no corrompe el recorrido.",
          partial: "Altas y bajas funcionan, pero alguna de las situaciones raras no está contemplada.",
          none: "Las bajas no funcionan o los suscriptores se acumulan.",
        },
      },
      {
        id: "selectores",
        title: "Selectores y notificaciones mínimas",
        points: 15,
        concepts: ["js.valor-referencia", "react.stale-closures"],
        evidence: "subscribeSelector y el caso de setState sin cambios reales.",
        levels: {
          full: "Solo notifica cuando el valor seleccionado cambia por Object.is; setState sin cambio no notifica y conserva la referencia.",
          partial: "Notifica solo en cambios, pero compara con === o JSON.stringify, o no conserva la referencia.",
          none: "Notifica siempre.",
        },
      },
      {
        id: "docs-ejemplo",
        title: "Tests, ejemplo y README",
        points: 10,
        concepts: [],
        evidence: "Tests, ejemplo ejecutable y README.",
        levels: {
          full: "Tests de lo anterior, un ejemplo que funciona y un README con la API.",
          partial: "Falta una de las tres cosas.",
          none: "Faltan dos o más.",
        },
      },
    ],
  },
];
