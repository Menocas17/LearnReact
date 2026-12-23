import type { ProjectGuide } from "../types";

export const guidesM04: readonly ProjectGuide[] = [
  {
    projectId: "p04-todo-vanilla",
    brief:
      "Vas a construir una aplicación de tareas sin ningún framework, solo HTML, CSS y JavaScript. No es un ejercicio de aprender a hacer una lista de tareas: es un ejercicio de **sentir el problema que React resuelve**. Haz las cosas bien: un único estado, una función que dibuja la interfaz desde ese estado, un solo escucha para toda la lista y datos guardados de forma segura. Cuando llegues a React, cada decisión tendrá su equivalente.",
    requirements: [
      "Añadir una tarea desde un formulario (el texto se recorta y no se admiten vacías).",
      "Marcar una tarea como hecha y deshacerlo.",
      "Eliminar una tarea.",
      "Editar el texto de una tarea (doble clic, o un botón Editar, y Enter para guardar, Escape para cancelar).",
      "Filtrar por Todas, Pendientes y Hechas, y mostrar cuántas quedan pendientes.",
      "Las tareas sobreviven a recargar la página (localStorage).",
      "Si el contenido guardado está corrupto o tiene una forma inesperada, la app arranca vacía en lugar de romperse.",
    ],
    constraints: [
      "HTML, CSS y JavaScript puro con módulos ES. Sin frameworks ni librerías de UI.",
      "El estado vive en una única variable (o módulo). Nada de leer el estado del DOM.",
      "Una función render(estado) dibuja la lista. No se manipula el DOM suelto desde los manejadores de eventos: los manejadores cambian el estado y llaman a render.",
      "Un solo escucha de eventos para los clics de la lista (delegación). No se añade un escucha por tarea.",
      "El texto del usuario nunca pasa por innerHTML.",
    ],
    steps: [
      "Define la forma del estado: { tareas: [{ id, texto, hecha }], filtro } y escribe funciones puras que lo transformen (añadir, alternar, eliminar, editar), con sus tests.",
      "Escribe render(estado). Empieza reconstruyendo toda la lista; después piensa qué pierdes al hacerlo (foco, estado de un input) y arréglalo donde importe.",
      "Conecta el formulario y un escucha delegado en la lista con closest y data-atributos.",
      "Añade la persistencia: guarda tras cada cambio, y al arrancar lee con JSON.parse dentro de try/catch y valida la forma.",
      "Revisa la accesibilidad: etiquetas, nombres accesibles de los botones, uso del teclado y dónde queda el foco tras añadir o borrar.",
      "Publica el resultado (GitHub Pages o Vercel) y escribe un README con una captura y la decisión de diseño que más te costó.",
    ],
    deliverable:
      "Enlace al repositorio público y, si es posible, a la versión desplegada. Si lo trabajas en esta sesión, la ruta del código. Debe poder abrirse con un servidor estático sin pasos de compilación.",
    passScore: 70,
    rubric: [
      {
        id: "ui-desde-estado",
        title: "UI = f(estado)",
        points: 20,
        concepts: ["dom.render-desde-estado"],
        evidence: "Dónde se guarda el estado, qué hace render y qué hacen los manejadores de eventos.",
        levels: {
          full: "Un único estado; render(estado) dibuja todo; los manejadores solo cambian el estado y llaman a render. Nunca se lee el estado del DOM.",
          partial: "Hay estado y render, pero algunos manejadores modifican el DOM directamente o se lee el estado de los elementos.",
          none: "No hay estado explícito: la verdad está en el DOM.",
        },
      },
      {
        id: "inmutabilidad",
        title: "Transformaciones puras e inmutables",
        points: 10,
        concepts: ["js.inmutabilidad", "js.metodos-array"],
        evidence: "Funciones que añaden, alternan, eliminan y editan tareas, y sus tests.",
        levels: {
          full: "Cada transformación devuelve un estado nuevo con map, filter o spread, sin mutar el anterior, y está probada.",
          partial: "Funcionan, pero alguna muta el array o los objetos, o no tienen tests.",
          none: "Mutaciones por todas partes (push, splice, tarea.hecha = ...).",
        },
      },
      {
        id: "delegacion",
        title: "Delegación de eventos",
        points: 15,
        concepts: ["dom.delegacion", "dom.propagacion"],
        evidence: "Cuántos addEventListener hay y dónde; cómo identifica la tarea (closest + data-id).",
        levels: {
          full: "Un solo escucha en la lista, con closest para localizar el botón y la fila, y sin stopPropagation innecesarios.",
          partial: "Hay delegación, pero con target a pelo (falla al hacer clic en un hijo del botón) o se añaden escuchas por tarea en algún caso.",
          none: "Un escucha por cada elemento de la lista, que se vuelve a registrar en cada render.",
        },
      },
      {
        id: "seguridad",
        title: "Datos del usuario tratados como texto",
        points: 10,
        concepts: ["dom.manipulacion"],
        evidence: "Buscar innerHTML y insertAdjacentHTML en el código. Probar con <img src=x onerror=alert(1)> como tarea.",
        levels: {
          full: "Todo el texto del usuario va por textContent o por value; la tarea maliciosa se ve como texto.",
          partial: "El texto va seguro, pero hay innerHTML con otros datos sin escapar.",
          none: "La tarea maliciosa ejecuta código.",
        },
      },
      {
        id: "persistencia",
        title: "Persistencia robusta",
        points: 15,
        concepts: ["dom.storage", "js.json", "js.errores"],
        evidence: "Código que lee y escribe en localStorage. Probar a corromper la clave a mano.",
        levels: {
          full: "JSON.parse dentro de try/catch, valida la forma de lo leído, usa una clave con nombre propio (idealmente con versión) y arranca vacía si algo falla.",
          partial: "Guarda y recupera, pero se rompe con datos corruptos o no valida la forma.",
          none: "No persiste, o JSON.parse sin protección rompe la app.",
        },
      },
      {
        id: "formularios",
        title: "Formulario y teclado",
        points: 10,
        concepts: ["dom.formularios", "dom.eventos"],
        evidence: "El manejador de submit, la edición con Enter y Escape.",
        levels: {
          full: "Usa el evento submit con preventDefault, recorta el texto, rechaza vacíos, y la edición responde a Enter y Escape sin romper el foco.",
          partial: "Funciona con el ratón, pero depende de un clic en el botón en lugar de submit, o la edición no usa el teclado.",
          none: "Recarga la página al enviar o admite tareas vacías.",
        },
      },
      {
        id: "accesibilidad",
        title: "Accesibilidad básica",
        points: 10,
        concepts: ["a11y.fundamentos", "html.formularios"],
        evidence: "Etiquetas del formulario, nombre accesible de los botones, navegación solo con teclado, foco tras añadir y borrar.",
        levels: {
          full: "Campos con label, botones con nombre accesible, todo manejable con teclado y el foco se coloca con criterio tras las acciones.",
          partial: "Se puede usar con teclado, pero faltan etiquetas o el foco se pierde al borrar.",
          none: "Solo funciona con ratón o hay controles sin nombre.",
        },
      },
      {
        id: "entrega",
        title: "Entrega y README",
        points: 10,
        concepts: [],
        evidence: "El repositorio, el historial de commits y el README.",
        levels: {
          full: "Se abre sin compilar, README con captura y decisiones, y commits que cuentan una historia.",
          partial: "Funciona, pero README pobre o un único commit gigante.",
          none: "No se puede ejecutar o no hay README.",
        },
      },
    ],
  },
];
