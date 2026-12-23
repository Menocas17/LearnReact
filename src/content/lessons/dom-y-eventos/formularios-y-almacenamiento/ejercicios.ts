import type { ExerciseDef } from "@/content/types";
import { miniDom } from "@/content/bugs/mini-dom";

/** Los tests usan un mini DOM (no hay document en el Web Worker ni en Node). */
const dom = { "/mini-dom.js": miniDom };

const leerFormulario: ExerciseDef = {
  id: "formularios-leer-formdata",
  title: "Convertir un FormData en un objeto limpio",
  concepts: ["dom.formularios"],
  instructions:
    "leerFormulario(datos) recibe un FormData y devuelve un objeto con sus valores. Recorta cada texto con trim(), ignora los que se quedan vacíos, y cuando un nombre aparece varias veces (un grupo de checkboxes) devuelve un array con todos sus valores en orden; si aparece una sola vez, el valor suelto. Ahora usa Object.fromEntries, que se queda solo con el último valor repetido y no recorta.",
  starter: {
    "/formulario.js": `export function leerFormulario(datos) {
  return Object.fromEntries(datos);
}
`,
  },
  tests: {
    "/formulario.test.js": `import { leerFormulario } from "./formulario";

function crear(entradas) {
  const datos = new FormData();
  for (const [clave, valor] of entradas) datos.append(clave, valor);
  return datos;
}

describe("leerFormulario", () => {
  test("devuelve los valores simples", () => {
    expect(leerFormulario(crear([["nombre", "Ana"], ["email", "ana@correo.dev"]]))).toEqual({
      nombre: "Ana",
      email: "ana@correo.dev",
    });
  });

  test("recorta los espacios de los textos", () => {
    expect(leerFormulario(crear([["nombre", "  Ana  "]]))).toEqual({ nombre: "Ana" });
  });

  test("ignora los campos que quedan vacíos", () => {
    const resultado = leerFormulario(crear([["nombre", "Ana"], ["mensaje", "   "], ["otro", ""]]));
    expect(resultado).toEqual({ nombre: "Ana" });
    expect("mensaje" in resultado).toBe(false);
  });

  test("agrupa en un array los nombres repetidos, en orden", () => {
    const resultado = leerFormulario(crear([["tag", "js"], ["nombre", "Ana"], ["tag", " react "], ["tag", "next"]]));
    expect(resultado).toEqual({ tag: ["js", "react", "next"], nombre: "Ana" });
  });

  test("un nombre que aparece una sola vez no se convierte en array", () => {
    expect(leerFormulario(crear([["tag", "js"]]))).toEqual({ tag: "js" });
  });
});
`,
  },
  solution: {
    "/formulario.js": `export function leerFormulario(datos) {
  const resultado = {};
  for (const [clave, valor] of datos.entries()) {
    if (typeof valor !== "string") continue;
    const limpio = valor.trim();
    if (limpio === "") continue;
    if (!Object.hasOwn(resultado, clave)) {
      resultado[clave] = limpio;
    } else if (Array.isArray(resultado[clave])) {
      resultado[clave].push(limpio);
    } else {
      resultado[clave] = [resultado[clave], limpio];
    }
  }
  return resultado;
}
`,
  },
  hints: [
    "datos.entries() (o un for...of sobre datos) da pares [nombre, valor], y el mismo nombre puede salir varias veces.",
    "Para cada par: recorta el valor, sáltalo si queda vacío, y mira si el resultado ya tiene esa clave.",
    "Si ya existe como string, conviértelo en [anterior, nuevo]; si ya es un array, añade con push.",
  ],
};

const preferencias: ExerciseDef = {
  id: "formularios-preferencias-seguras",
  title: "Leer y guardar la preferencia de tema sin romper la app",
  concepts: ["dom.storage"],
  instructions:
    "La preferencia se guarda como JSON con forma { v: 2, tema: \"claro\" | \"oscuro\" }. guardarPreferencias(storage, clave, tema) escribe ese JSON y devuelve true, o false si setItem lanza un error (cuota llena, modo privado). cargarPreferencias(storage, clave, porDefecto) devuelve { tema } solo si hay un valor guardado, es JSON válido y tiene exactamente esa forma (versión 2 y un tema permitido). En cualquier otro caso (clave inexistente, JSON corrupto, versión antigua, tema desconocido, getItem que lanza) devuelve porDefecto sin lanzar nunca. Ahora el JSON corrupto rompe la lectura y se acepta cualquier forma.",
  starter: {
    "/preferencias.js": `export function guardarPreferencias(storage, clave, tema) {
  storage.setItem(clave, tema);
  return true;
}

export function cargarPreferencias(storage, clave, porDefecto) {
  return JSON.parse(storage.getItem(clave)) ?? porDefecto;
}
`,
  },
  tests: {
    "/preferencias.test.js": `import { guardarPreferencias, cargarPreferencias } from "./preferencias";

function crearAlmacen(inicial = {}, { falla = false } = {}) {
  const datos = new Map(Object.entries(inicial));
  return {
    datos,
    getItem(clave) {
      if (falla) throw new Error("acceso denegado");
      return datos.has(clave) ? datos.get(clave) : null;
    },
    setItem(clave, valor) {
      if (falla) throw new Error("cuota excedida");
      datos.set(clave, String(valor));
    },
  };
}

const porDefecto = { tema: "claro" };

describe("cargarPreferencias", () => {
  test("devuelve el valor por defecto si no hay nada guardado", () => {
    expect(cargarPreferencias(crearAlmacen(), "prefs", porDefecto)).toEqual(porDefecto);
  });

  test("lee una preferencia válida", () => {
    const almacen = crearAlmacen({ prefs: JSON.stringify({ v: 2, tema: "oscuro" }) });
    expect(cargarPreferencias(almacen, "prefs", porDefecto)).toEqual({ tema: "oscuro" });
  });

  test("un JSON corrupto no lanza y devuelve el valor por defecto", () => {
    const almacen = crearAlmacen({ prefs: "{tema:'oscuro'" });
    expect(cargarPreferencias(almacen, "prefs", porDefecto)).toEqual(porDefecto);
  });

  test("rechaza formas antiguas o inesperadas", () => {
    const casos = [
      JSON.stringify("oscuro"),
      JSON.stringify({ tema: "oscuro" }),
      JSON.stringify({ v: 1, tema: "oscuro" }),
      JSON.stringify({ v: 2, tema: "rojo" }),
      JSON.stringify({ v: 2 }),
      JSON.stringify(["oscuro"]),
      "null",
      "[object Object]",
    ];
    for (const texto of casos) {
      const almacen = crearAlmacen({ prefs: texto });
      expect(cargarPreferencias(almacen, "prefs", porDefecto)).toEqual(porDefecto);
    }
  });

  test("si getItem lanza, devuelve el valor por defecto", () => {
    expect(cargarPreferencias(crearAlmacen({}, { falla: true }), "prefs", porDefecto)).toEqual(porDefecto);
  });
});

describe("guardarPreferencias", () => {
  test("guarda JSON versionado y devuelve true", () => {
    const almacen = crearAlmacen();
    expect(guardarPreferencias(almacen, "prefs", "oscuro")).toBe(true);
    expect(JSON.parse(almacen.datos.get("prefs"))).toEqual({ v: 2, tema: "oscuro" });
  });

  test("devuelve false (sin lanzar) si setItem falla", () => {
    expect(guardarPreferencias(crearAlmacen({}, { falla: true }), "prefs", "oscuro")).toBe(false);
  });

  test("lo guardado se puede volver a leer", () => {
    const almacen = crearAlmacen();
    guardarPreferencias(almacen, "prefs", "oscuro");
    expect(cargarPreferencias(almacen, "prefs", porDefecto)).toEqual({ tema: "oscuro" });
  });
});
`,
  },
  solution: {
    "/preferencias.js": `const VERSION = 2;
const TEMAS = ["claro", "oscuro"];

export function guardarPreferencias(storage, clave, tema) {
  try {
    storage.setItem(clave, JSON.stringify({ v: VERSION, tema }));
    return true;
  } catch {
    return false;
  }
}

export function cargarPreferencias(storage, clave, porDefecto) {
  try {
    const texto = storage.getItem(clave);
    if (texto === null) return porDefecto;
    const dato = JSON.parse(texto);
    const valido =
      typeof dato === "object" && dato !== null && dato.v === VERSION && TEMAS.includes(dato.tema);
    return valido ? { tema: dato.tema } : porDefecto;
  } catch {
    return porDefecto;
  }
}
`,
  },
  hints: [
    "Envuelve en try/catch tanto la lectura (getItem puede lanzar y JSON.parse lanza con JSON inválido) como la escritura.",
    "JSON.parse puede devolver null, un string, un array... Comprueba que sea un objeto no nulo antes de mirar sus propiedades.",
    "Valida dato.v === 2 y que dato.tema esté en la lista de temas permitidos; devuelve un objeto nuevo { tema } en lugar del parseado.",
  ],
};

const envio: ExerciseDef = {
  id: "formularios-manejador-submit",
  title: "El formulario de contacto que no recarga la página",
  concepts: ["dom.formularios", "dom.eventos"],
  instructions:
    "conectarFormulario(form, enviar) escucha el evento submit del form. En cada envío debe cancelar la acción por defecto (preventDefault), leer los valores de #nombre y #mensaje recortados con trim() y, si alguno queda vacío, escribir \"Completa todos los campos.\" en el textContent de #error y NO llamar a enviar. Si los dos tienen texto, vacía #error y llama a enviar({ nombre, mensaje }) con los valores ya recortados. Devuelve una función que quita el escucha. Ahora recarga la página (no cancela nada), manda los espacios y no valida.",
  starter: {
    "/contacto.js": `export function conectarFormulario(form, enviar) {
  form.addEventListener("submit", () => {
    enviar({
      nombre: form.querySelector("#nombre").value,
      mensaje: form.querySelector("#mensaje").value,
    });
  });
}
`,
  },
  tests: {
    ...dom,
    "/contacto.test.js": `import { h, Event } from "./mini-dom";
import { conectarFormulario } from "./contacto";

function crear(nombre, mensaje) {
  const form = h(
    "form",
    {},
    h("input", { id: "nombre", value: nombre }),
    h("textarea", { id: "mensaje", value: mensaje }),
    h("p", { id: "error", text: "" }),
  );
  return form;
}

function enviar(form) {
  const evento = new Event("submit");
  form.dispatchEvent(evento);
  return evento;
}

describe("conectarFormulario", () => {
  test("cancela la acción por defecto en cada envío", () => {
    const form = crear("Ana", "Hola");
    conectarFormulario(form, () => {});
    expect(enviar(form).defaultPrevented).toBe(true);
  });

  test("también la cancela cuando hay errores", () => {
    const form = crear("", "");
    conectarFormulario(form, () => {});
    expect(enviar(form).defaultPrevented).toBe(true);
  });

  test("envía los valores recortados", () => {
    const form = crear("  Ana ", "  Hola, necesito ayuda  ");
    const recibidos = [];
    conectarFormulario(form, (datos) => recibidos.push(datos));
    enviar(form);
    expect(recibidos).toEqual([{ nombre: "Ana", mensaje: "Hola, necesito ayuda" }]);
  });

  test("no envía y muestra el error si un campo solo tiene espacios", () => {
    const form = crear("Ana", "   ");
    const recibidos = [];
    conectarFormulario(form, (datos) => recibidos.push(datos));
    enviar(form);
    expect(recibidos).toHaveLength(0);
    expect(form.querySelector("#error").textContent).toBe("Completa todos los campos.");
  });

  test("limpia el error cuando el siguiente envío es válido", () => {
    const form = crear("", "Hola");
    const recibidos = [];
    conectarFormulario(form, (datos) => recibidos.push(datos));
    enviar(form);
    form.querySelector("#nombre").value = "Ana";
    enviar(form);
    expect(form.querySelector("#error").textContent).toBe("");
    expect(recibidos).toEqual([{ nombre: "Ana", mensaje: "Hola" }]);
  });

  test("devuelve una función que quita el escucha", () => {
    const form = crear("Ana", "Hola");
    let llamadas = 0;
    const quitar = conectarFormulario(form, () => llamadas++);
    quitar();
    enviar(form);
    expect(llamadas).toBe(0);
  });
});
`,
  },
  solution: {
    "/contacto.js": `export function conectarFormulario(form, enviar) {
  function alEnviar(evento) {
    evento.preventDefault();
    const nombre = form.querySelector("#nombre").value.trim();
    const mensaje = form.querySelector("#mensaje").value.trim();
    const error = form.querySelector("#error");
    if (!nombre || !mensaje) {
      error.textContent = "Completa todos los campos.";
      return;
    }
    error.textContent = "";
    enviar({ nombre, mensaje });
  }
  form.addEventListener("submit", alEnviar);
  return () => form.removeEventListener("submit", alEnviar);
}
`,
  },
  hints: [
    "El escucha recibe el evento: llama a evento.preventDefault() lo primero, antes de cualquier return.",
    "Lee los dos valores con .value.trim() y comprueba si alguno es una cadena vacía.",
    "Guarda el manejador en una función con nombre para poder devolver () => form.removeEventListener(...).",
  ],
};

const sincronizar: ExerciseDef = {
  id: "formularios-evento-storage",
  title: "Sincronizar el tema entre pestañas",
  concepts: ["dom.storage", "dom.eventos"],
  instructions:
    "sincronizarTema(ventana, clave, alCambiar) escucha el evento storage de la ventana. Cuando otra pestaña cambia la clave indicada (evento.key === clave), llama a alCambiar(evento.newValue). Si otra pestaña vacía todo el almacenamiento con clear(), el evento llega con key null: en ese caso también llama a alCambiar(null). Ignora los cambios de otras claves. Devuelve una función que quita el escucha. Ahora reacciona a cualquier clave y no devuelve nada.",
  starter: {
    "/sincronizar.js": `export function sincronizarTema(ventana, clave, alCambiar) {
  ventana.addEventListener("storage", (evento) => {
    alCambiar(evento.newValue);
  });
}
`,
  },
  tests: {
    ...dom,
    "/sincronizar.test.js": `import { h, Event } from "./mini-dom";
import { sincronizarTema } from "./sincronizar";

function avisar(ventana, key, newValue) {
  ventana.dispatchEvent(Object.assign(new Event("storage"), { key, newValue }));
}

describe("sincronizarTema", () => {
  test("avisa del nuevo valor de la clave indicada", () => {
    const ventana = h("div", {});
    const vistos = [];
    sincronizarTema(ventana, "tema", (valor) => vistos.push(valor));
    avisar(ventana, "tema", "oscuro");
    expect(vistos).toEqual(["oscuro"]);
  });

  test("ignora los cambios de otras claves", () => {
    const ventana = h("div", {});
    const vistos = [];
    sincronizarTema(ventana, "tema", (valor) => vistos.push(valor));
    avisar(ventana, "carrito", "[]");
    expect(vistos).toEqual([]);
  });

  test("avisa con null cuando se borró la clave o se vació todo", () => {
    const ventana = h("div", {});
    const vistos = [];
    sincronizarTema(ventana, "tema", (valor) => vistos.push(valor));
    avisar(ventana, "tema", null);
    avisar(ventana, null, null);
    expect(vistos).toEqual([null, null]);
  });

  test("devuelve una función que deja de escuchar", () => {
    const ventana = h("div", {});
    const vistos = [];
    const dejar = sincronizarTema(ventana, "tema", (valor) => vistos.push(valor));
    dejar();
    avisar(ventana, "tema", "oscuro");
    expect(vistos).toEqual([]);
    expect(ventana.listeners).toHaveLength(0);
  });
});
`,
  },
  solution: {
    "/sincronizar.js": `export function sincronizarTema(ventana, clave, alCambiar) {
  function alAlmacenar(evento) {
    if (evento.key === clave || evento.key === null) alCambiar(evento.newValue);
  }
  ventana.addEventListener("storage", alAlmacenar);
  return () => ventana.removeEventListener("storage", alAlmacenar);
}
`,
  },
  hints: [
    "El evento trae key (qué clave cambió, o null si fue clear()) y newValue (el valor nuevo, o null si se borró).",
    "Filtra: avisa solo si key coincide con la clave o es null.",
    "Guarda el manejador en una función con nombre para poder quitarlo y devolver esa limpieza.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [leerFormulario, preferencias, envio, sincronizar];
