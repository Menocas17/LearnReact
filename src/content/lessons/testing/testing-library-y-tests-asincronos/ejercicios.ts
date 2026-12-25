import type { ExerciseDef } from "@/content/types";

export const ejercicios: readonly ExerciseDef[] = [
  {
    id: "rtl-consultas-por-rol",
    title: "Un mini getByRole: buscar como lo haría un usuario",
    concepts: ["test.rtl"],
    instructions: `Tras el refactor del ticket #1207, la prueba que buscaba el botón por su rol ya no lo encontraba (y por eso avisó del bug). Vas a escribir una versión **simplificada** de las consultas por rol de Testing Library sobre un árbol de nodos de juguete (no es el DOM ni la librería real: modela su contrato).

Un nodo es \`{ tag, attrs?, children? }\`; un hijo puede ser un texto (string) u otro nodo. Implementa en \`/queries.js\`:

- \`roleOf(node)\`: el rol explícito (\`attrs.role\`) si existe; si no, el implícito: \`button\` → "button", \`a\` con \`href\` → "link" (sin \`href\` no tiene rol), \`h1\`…\`h6\` → "heading", \`ul\`/\`ol\` → "list", \`li\` → "listitem", \`nav\` → "navigation", \`textarea\` → "textbox", \`input\` de tipo \`checkbox\` → "checkbox" y de tipo \`text\` (o sin \`type\`) → "textbox". Un \`div\`, un \`span\`… no tienen rol (\`null\`).
- \`accessibleName(node)\`: \`attrs["aria-label"]\` si existe; si no, el texto del nodo y sus descendientes (los textos de los hijos se unen con un espacio), con los espacios colapsados y recortados.
- \`queryAllByRole(root, role, { name, hidden } = {})\`: todos los nodos (la raíz incluida), en orden de documento, con ese rol. \`name\` puede ser un string (igualdad exacta) o una RegExp. Un nodo con \`attrs.hidden === true\` o \`attrs["aria-hidden"] === "true"\` se excluye **junto con sus descendientes**, salvo que \`hidden: true\`.
- \`getAllByRole\`: como la anterior, pero lanza un Error si no hay ninguno.
- \`getByRole\`: lanza un Error si hay 0 (el mensaje empieza por \`Unable to find an accessible element with the role "<rol>"\`) o más de 1 (\`Found multiple elements with the role "<rol>"\`); si no, devuelve el nodo.
- \`queryByRole\`: devuelve \`null\` si hay 0, lanza el error de «múltiples» si hay más de 1, y si no el nodo.`,
    starter: {
      "/queries.js": `export function roleOf(node) {
  return null;
}

export function accessibleName(node) {
  return "";
}

export function queryAllByRole(root, role, options = {}) {
  return [];
}

export function getAllByRole(root, role, options = {}) {
  return [];
}

export function getByRole(root, role, options = {}) {
  return null;
}

export function queryByRole(root, role, options = {}) {
  return null;
}
`,
    },
    tests: {
      "/queries.test.js": `import { roleOf, accessibleName, queryAllByRole, getAllByRole, getByRole, queryByRole } from "./queries";

const el = (tag, attrs = {}, ...children) => ({ tag, attrs, children });

const page = el("div", {},
  el("h1", {}, "Invitaciones"),
  el("nav", {}, el("a", { href: "/inicio" }, "Inicio"), el("a", {}, "Sin enlace")),
  el("form", {},
    el("label", {}, "Correo"),
    el("input", { "aria-label": "Correo" }),
    el("div", { onClick: true }, "Invitar"),
    el("button", {}, "  Cancelar \\n "),
    el("button", { "aria-label": "Cerrar" }, "×"),
    el("div", { hidden: true }, el("button", {}, "Oculto")),
  ),
);

describe("roleOf", () => {
  test("roles implícitos", () => {
    expect(roleOf(el("button"))).toBe("button");
    expect(roleOf(el("a", { href: "/x" }))).toBe("link");
    expect(roleOf(el("a"))).toBeNull();
    expect(roleOf(el("h3"))).toBe("heading");
    expect(roleOf(el("ul"))).toBe("list");
    expect(roleOf(el("ol"))).toBe("list");
    expect(roleOf(el("li"))).toBe("listitem");
    expect(roleOf(el("nav"))).toBe("navigation");
    expect(roleOf(el("textarea"))).toBe("textbox");
    expect(roleOf(el("input"))).toBe("textbox");
    expect(roleOf(el("input", { type: "text" }))).toBe("textbox");
    expect(roleOf(el("input", { type: "checkbox" }))).toBe("checkbox");
  });

  test("un div con onClick no tiene rol; role explícito gana", () => {
    expect(roleOf(el("div", { onClick: true }))).toBeNull();
    expect(roleOf(el("span"))).toBeNull();
    expect(roleOf(el("div", { role: "button" }))).toBe("button");
    expect(roleOf(el("button", { role: "tab" }))).toBe("tab");
  });
});

describe("accessibleName", () => {
  test("aria-label gana; si no, el texto colapsado", () => {
    expect(accessibleName(el("button", { "aria-label": "Cerrar" }, "×"))).toBe("Cerrar");
    expect(accessibleName(el("button", {}, "  Cancelar \\n "))).toBe("Cancelar");
    expect(accessibleName(el("a", { href: "/" }, "Ver ", el("b", {}, "más")))).toBe("Ver más");
  });
});

describe("queryAllByRole", () => {
  test("filtra por rol y por nombre (string exacto o RegExp)", () => {
    expect(queryAllByRole(page, "button")).toHaveLength(2);
    expect(queryAllByRole(page, "button", { name: "Cancelar" })).toHaveLength(1);
    expect(queryAllByRole(page, "button", { name: "Cancel" })).toHaveLength(0);
    expect(queryAllByRole(page, "button", { name: /cerr/i })).toHaveLength(1);
    expect(queryAllByRole(page, "link").map(accessibleName)).toEqual(["Inicio"]);
  });

  test("el div con onClick no es un botón: la consulta no lo encuentra", () => {
    expect(queryAllByRole(page, "button", { name: "Invitar" })).toEqual([]);
  });

  test("los ocultos se excluyen con sus descendientes, salvo hidden: true", () => {
    expect(queryAllByRole(page, "button", { name: "Oculto" })).toHaveLength(0);
    expect(queryAllByRole(page, "button", { hidden: true })).toHaveLength(3);
    const ariaHidden = el("div", { "aria-hidden": "true" }, el("button", {}, "x"));
    expect(queryAllByRole(ariaHidden, "button")).toHaveLength(0);
  });

  test("incluye la raíz y respeta el orden de documento", () => {
    const root = el("li", {}, el("ul", {}, el("li", {}, "a"), el("li", {}, "b")));
    expect(queryAllByRole(root, "listitem")).toHaveLength(3);
    expect(queryAllByRole(root, "listitem").map(accessibleName)).toEqual(["a b", "a", "b"]);
  });
});

describe("getByRole / getAllByRole / queryByRole", () => {
  test("getByRole devuelve el único nodo", () => {
    expect(accessibleName(getByRole(page, "heading"))).toBe("Invitaciones");
    expect(accessibleName(getByRole(page, "button", { name: "Cerrar" }))).toBe("Cerrar");
  });

  test("getByRole lanza si no hay ninguno, con el mensaje de la librería", () => {
    expect(() => getByRole(page, "button", { name: "Invitar" })).toThrow('Unable to find an accessible element with the role "button"');
    expect(() => getByRole(page, "table")).toThrow('Unable to find an accessible element with the role "table"');
  });

  test("getByRole lanza si hay varios", () => {
    expect(() => getByRole(page, "button")).toThrow('Found multiple elements with the role "button"');
  });

  test("getAllByRole lanza solo si no hay ninguno", () => {
    expect(getAllByRole(page, "button")).toHaveLength(2);
    expect(() => getAllByRole(page, "table")).toThrow("Unable to find an accessible element");
  });

  test("queryByRole: null si no hay, error si hay varios", () => {
    expect(queryByRole(page, "table")).toBeNull();
    expect(queryByRole(page, "button", { name: "Invitar" })).toBeNull();
    expect(queryByRole(page, "heading")).not.toBeNull();
    expect(() => queryByRole(page, "button")).toThrow("Found multiple elements");
  });
});
`,
    },
    solution: {
      "/queries.js": `const IMPLICIT = {
  button: "button",
  nav: "navigation",
  ul: "list",
  ol: "list",
  li: "listitem",
  textarea: "textbox",
  h1: "heading",
  h2: "heading",
  h3: "heading",
  h4: "heading",
  h5: "heading",
  h6: "heading",
};

export function roleOf(node) {
  const attrs = node.attrs ?? {};
  if (attrs.role) return attrs.role;
  if (node.tag === "a") return attrs.href !== undefined ? "link" : null;
  if (node.tag === "input") {
    const type = attrs.type ?? "text";
    if (type === "checkbox") return "checkbox";
    return type === "text" ? "textbox" : null;
  }
  return IMPLICIT[node.tag] ?? null;
}

function textOf(node) {
  if (typeof node === "string") return node;
  return (node.children ?? []).map(textOf).join(" ");
}

export function accessibleName(node) {
  const label = node.attrs?.["aria-label"];
  if (label !== undefined) return label;
  return textOf(node).replace(/\\s+/g, " ").trim();
}

function isHidden(node) {
  const attrs = node.attrs ?? {};
  return attrs.hidden === true || attrs["aria-hidden"] === "true";
}

function nameMatches(name, expected) {
  if (expected === undefined) return true;
  return expected instanceof RegExp ? expected.test(name) : name === expected;
}

export function queryAllByRole(root, role, options = {}) {
  const found = [];
  function visit(node) {
    if (typeof node === "string") return;
    if (!options.hidden && isHidden(node)) return;
    if (roleOf(node) === role && nameMatches(accessibleName(node), options.name)) found.push(node);
    for (const child of node.children ?? []) visit(child);
  }
  visit(root);
  return found;
}

function describeQuery(role, options) {
  return options.name === undefined ? '"' + role + '"' : '"' + role + '" and name "' + options.name + '"';
}

export function getAllByRole(root, role, options = {}) {
  const found = queryAllByRole(root, role, options);
  if (found.length === 0) {
    throw new Error("Unable to find an accessible element with the role " + describeQuery(role, options));
  }
  return found;
}

export function queryByRole(root, role, options = {}) {
  const found = queryAllByRole(root, role, options);
  if (found.length > 1) throw new Error("Found multiple elements with the role " + describeQuery(role, options));
  return found[0] ?? null;
}

export function getByRole(root, role, options = {}) {
  const found = getAllByRole(root, role, options);
  if (found.length > 1) throw new Error("Found multiple elements with the role " + describeQuery(role, options));
  return found[0];
}
`,
    },
    hints: [
      "Haz una única función interna que recorra el árbol en profundidad (visita el nodo y luego sus hijos) y que ignore los strings; las otras cinco se escriben encima de ella.",
      "Si el nodo está oculto, no lo recojas ni bajes a sus hijos: así los descendientes también quedan fuera.",
      "getByRole = getAllByRole (lanza si hay 0) + comprobar que no hay más de 1. queryByRole = queryAllByRole + el mismo comprobante de «varios», pero devolviendo null si no hay ninguno.",
    ],
  },
  {
    id: "rtl-formulario-accesible",
    title: "Un formulario que se puede probar como un usuario",
    language: "tsx",
    concepts: ["test.rtl"],
    instructions: `El formulario de invitaciones del ticket #1207 no tenía etiqueta asociada al campo y «Invitar» era un \`<div onClick>\`. Las pruebas de abajo buscan los controles **como un usuario** (la etiqueta «Correo» → su campo; un \`<button>\` llamado «Invitar»), igual que haría \`getByLabelText\`/\`getByRole\`. Aquí no está Testing Library: los helpers de las pruebas son una simplificación sobre el DOM de linkedom.

Arregla \`InviteForm\` en \`/invite-form.tsx\`:

- el campo de correo debe tener su \`<label>\` asociado (con \`htmlFor\`/\`id\`; el texto de la etiqueta es «Correo»);
- «Invitar» debe ser un \`<button type="submit">\` dentro de un \`<form>\`;
- al enviar, \`event.preventDefault()\`; si el correo (recortado) está vacío, muestra \`<p role="alert">Escribe un correo</p>\` y no llames a \`onInvite\`; si no, llama a \`onInvite(correoRecortado)\` y muestra \`<p role="status">Invitación enviada a <correo></p>\`.`,
    starter: {
      "/invite-form.tsx": `import { useState } from "react";

export function InviteForm({ onInvite }: { onInvite: (email: string) => void }) {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  function send() {
    onInvite(email);
    setMessage("Invitación enviada a " + email);
  }

  return (
    <div>
      <div>Correo</div>
      <input value={email} onChange={(e) => setEmail(e.target.value)} />
      <div onClick={send}>Invitar</div>
      <p>{message}</p>
    </div>
  );
}
`,
    },
    tests: {
      "/invite-form.test.tsx": `import { render } from "learnreact/dom";
import { InviteForm } from "./invite-form";

// Helpers que imitan consultas de Testing Library (simplificados).
function getByLabelText(view: any, text: string) {
  const label = view.queryAll("label").find((l: Element) => (l.textContent ?? "").trim() === text);
  if (!label) throw new Error('Unable to find a label with the text of: ' + text);
  const id = label.getAttribute("for");
  const control = id ? view.container.querySelector("#" + id) : label.querySelector("input");
  if (!control) throw new Error('Found a label with the text of: ' + text + ", however no form control was found associated to that label.");
  return control;
}
function getByButton(view: any, name: string) {
  const found = view.queryAll("button").filter((b: Element) => (b.textContent ?? "").trim() === name);
  if (found.length !== 1) throw new Error('Unable to find an accessible element with the role "button" and name "' + name + '"');
  return found[0];
}

test("el campo se encuentra por su etiqueta y el botón por su rol", async () => {
  const view = await render(<InviteForm onInvite={() => {}} />);
  expect(getByLabelText(view, "Correo").tagName).toBe("INPUT");
  expect(getByButton(view, "Invitar").getAttribute("type")).toBe("submit");
  expect(view.query("form")).not.toBeNull();
});

test("al enviar con un correo válido se avisa y se confirma", async () => {
  const calls: string[] = [];
  const view = await render(<InviteForm onInvite={(e) => calls.push(e)} />);
  await view.type(getByLabelText(view, "Correo"), "  ana@dev.test ");
  await view.click(getByButton(view, "Invitar"));
  expect(calls).toEqual(["ana@dev.test"]);
  expect(view.query('[role="status"]')?.textContent).toBe("Invitación enviada a ana@dev.test");
  expect(view.query('[role="alert"]')).toBeNull();
});

test("con el campo vacío muestra un alert y no invita", async () => {
  const calls: string[] = [];
  const view = await render(<InviteForm onInvite={(e) => calls.push(e)} />);
  await view.type(getByLabelText(view, "Correo"), "   ");
  await view.click(getByButton(view, "Invitar"));
  expect(calls).toEqual([]);
  expect(view.query('[role="alert"]')?.textContent).toBe("Escribe un correo");
  expect(view.query('[role="status"]')).toBeNull();
});

test("el envío del formulario se previene (no recarga la página)", async () => {
  const view = await render(<InviteForm onInvite={() => {}} />);
  const prevented = await view.submit("form");
  expect(prevented).toBe(true);
});
`,
    },
    solution: {
      "/invite-form.tsx": `import { useState } from "react";

export function InviteForm({ onInvite }: { onInvite: (email: string) => void }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  function send(event: React.FormEvent) {
    event.preventDefault();
    const clean = email.trim();
    if (!clean) {
      setStatus({ kind: "error", text: "Escribe un correo" });
      return;
    }
    onInvite(clean);
    setStatus({ kind: "ok", text: "Invitación enviada a " + clean });
  }

  return (
    <form onSubmit={send}>
      <label htmlFor="invite-email">Correo</label>
      <input id="invite-email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <button type="submit">Invitar</button>
      {status?.kind === "error" && <p role="alert">{status.text}</p>}
      {status?.kind === "ok" && <p role="status">{status.text}</p>}
    </form>
  );
}
`,
    },
    hints: [
      "Un <label htmlFor=\"x\"> apunta al campo con id=\"x\": ahí es donde getByLabelText encuentra el control.",
      "Un clic en un <button type=\"submit\"> dentro de un <form> dispara el evento submit del formulario: pon el manejador en onSubmit, no en onClick.",
      "Recorta el correo una sola vez y reutiliza el valor limpio para validar, para onInvite y para el mensaje.",
    ],
  },
  {
    id: "async-wait-for",
    title: "waitFor y findBy: reintentar hasta que deje de fallar",
    concepts: ["test.async"],
    instructions: `El segundo síntoma del ticket #1207: el test comprobaba «Invitación enviada» justo después del clic y fallaba de forma intermitente porque el mensaje aparece tras una petición. Escribe una versión **simplificada** de \`waitFor\` y \`findBy\` (no es la librería real: no usa \`MutationObserver\` ni temporizadores; modela su contrato con un reloj inyectable) en \`/wait-for.js\`:

\`waitFor(callback, { timeout = 1000, interval = 50, now = () => Date.now(), sleep = (ms) => new Promise((r) => setTimeout(r, ms)) } = {})\`:

1. Ejecuta \`callback\` **inmediatamente** (puede ser síncrono o asíncrono).
2. Si devuelve un valor (o una promesa que se cumple), \`waitFor\` se cumple con ese valor, **sea cual sea, también \`false\` o \`undefined\`**: solo un \`throw\`/rechazo provoca un reintento.
3. Si lanza, se anota el error; si ya han pasado \`timeout\` ms o más desde el inicio (\`now() - inicio >= timeout\`), \`waitFor\` rechaza con **ese último error**. Si no, espera \`interval\` ms con \`sleep(interval)\` y reintenta.

\`findBy(getBy, options)\` es \`waitFor(getBy, options)\`: reintenta una consulta que lanza si no encuentra.`,
    starter: {
      "/wait-for.js": `export async function waitFor(callback, options = {}) {
  return callback();
}

export function findBy(getBy, options = {}) {
  return getBy();
}
`,
    },
    tests: {
      "/wait-for.test.js": `import { waitFor, findBy } from "./wait-for";

// Reloj falso: dormir solo hace avanzar el tiempo. Corta si alguien reintenta sin fin.
function fakeClock() {
  let t = 0;
  let sleeps = 0;
  return {
    now: () => t,
    sleep: async (ms) => {
      if (++sleeps > 10000) throw new Error("bucle sin fin: waitFor no respeta el timeout");
      t += ms;
    },
    time: () => t,
  };
}

test("si el callback funciona a la primera, no espera", async () => {
  const clock = fakeClock();
  const result = await waitFor(() => "listo", clock);
  expect(result).toBe("listo");
  expect(clock.time()).toBe(0);
});

test("reintenta mientras lance y se cumple con el valor que devuelve", async () => {
  const clock = fakeClock();
  let intentos = 0;
  const result = await waitFor(() => {
    intentos++;
    if (intentos < 4) throw new Error("aún no");
    return "ya";
  }, clock);
  expect(result).toBe("ya");
  expect(intentos).toBe(4);
  expect(clock.time()).toBe(150);
});

test("devolver false NO reintenta: solo reintenta lo que lanza", async () => {
  const clock = fakeClock();
  let intentos = 0;
  const result = await waitFor(() => {
    intentos++;
    return false;
  }, clock);
  expect(result).toBe(false);
  expect(intentos).toBe(1);
});

test("con un callback asíncrono, un rechazo también reintenta", async () => {
  const clock = fakeClock();
  let intentos = 0;
  const result = await waitFor(async () => {
    intentos++;
    if (intentos < 3) throw new Error("red");
    return intentos;
  }, clock);
  expect(result).toBe(3);
});

test("al agotar el timeout rechaza con el ÚLTIMO error", async () => {
  const clock = fakeClock();
  let intentos = 0;
  await expect(
    waitFor(() => {
      intentos++;
      throw new Error("fallo " + intentos);
    }, { ...clock, timeout: 200, interval: 50 }),
  ).rejects.toThrow("fallo 5");
  expect(intentos).toBe(5);
  expect(clock.time()).toBe(200);
});

test("valores por defecto: 1000 ms de timeout y 50 ms de intervalo", async () => {
  const clock = fakeClock();
  let intentos = 0;
  await expect(
    waitFor(() => {
      intentos++;
      throw new Error("x");
    }, clock),
  ).rejects.toThrow("x");
  expect(intentos).toBe(21);
  expect(clock.time()).toBe(1000);
});

test("findBy reintenta una consulta que lanza hasta que el elemento aparece", async () => {
  const clock = fakeClock();
  const dom = [];
  setTimeout(() => dom.push("Invitación enviada"), 0);
  const getBy = () => {
    if (dom.length === 0) throw new Error("Unable to find an element");
    return dom[0];
  };
  const sleepYield = async (ms) => {
    await new Promise((r) => setTimeout(r, 1));
    await clock.sleep(ms);
  };
  await expect(findBy(getBy, { now: clock.now, sleep: sleepYield })).resolves.toBe("Invitación enviada");
});
`,
    },
    solution: {
      "/wait-for.js": `export async function waitFor(
  callback,
  { timeout = 1000, interval = 50, now = () => Date.now(), sleep = (ms) => new Promise((r) => setTimeout(r, ms)) } = {},
) {
  const start = now();
  while (true) {
    let lastError;
    try {
      return await callback();
    } catch (error) {
      lastError = error;
    }
    if (now() - start >= timeout) throw lastError;
    await sleep(interval);
  }
}

export function findBy(getBy, options = {}) {
  return waitFor(getBy, options);
}
`,
    },
    hints: [
      "Un bucle while (true) con try { return await callback(); } catch (e) { … } hace el trabajo: el return sale del bucle con el valor, sea cual sea.",
      "Anota el error en el catch; después del try/catch comprueba el tiempo transcurrido: si ya toca, lanza ese error; si no, await sleep(interval).",
      "Acepta las opciones por destructuring con valores por defecto, incluido el parámetro entero (= {}), para que waitFor(cb) funcione sin opciones.",
    ],
  },
  {
    id: "async-render-hook",
    title: "Probar un hook asíncrono con renderHook",
    language: "tsx",
    concepts: ["test.async"],
    instructions: `El tercer síntoma del ticket #1207: el hook que carga la lista de invitados enseñaba datos de una petición vieja cuando cambiaba el equipo. Aquí el runner trae un \`renderHook\` propio de \`learnreact/dom\` (parecido al de Testing Library: \`result.current\`, \`rerender\`, \`act\`) y las pruebas controlan las promesas a mano, sin temporizadores.

Implementa \`useAsyncData(load)\` en \`/use-async-data.ts\`, donde \`load\` es una función que devuelve una promesa. Devuelve un objeto \`{ status, data?, error? }\`:

- al montar y cada vez que cambia la **identidad** de \`load\`: estado \`{ status: "loading" }\` y se llama a \`load()\`;
- si la promesa se cumple: \`{ status: "success", data }\`; si se rechaza: \`{ status: "error", error }\`;
- si \`load\` cambia (o el componente se desmonta) antes de que llegue una respuesta, esa respuesta **se ignora**.`,
    starter: {
      "/use-async-data.ts": `import { useEffect, useState } from "react";

type State<T> = { status: "loading" | "success" | "error"; data?: T; error?: unknown };

export function useAsyncData<T>(load: () => Promise<T>): State<T> {
  const [state] = useState<State<T>>({ status: "loading" });
  useEffect(() => {
    load();
  }, [load]);
  return state;
}
`,
    },
    tests: {
      "/use-async-data.test.tsx": `import { renderHook } from "learnreact/dom";
import { useAsyncData } from "./use-async-data";

function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

test("empieza en loading y pasa a success con los datos", async () => {
  const d = deferred<string[]>();
  const load = () => d.promise;
  const { result, act } = await renderHook(() => useAsyncData(load));
  expect(result.current.status).toBe("loading");
  await act(async () => {
    d.resolve(["Ana", "Luz"]);
  });
  expect(result.current.status).toBe("success");
  expect(result.current.data).toEqual(["Ana", "Luz"]);
});

test("si la promesa se rechaza, pasa a error", async () => {
  const d = deferred<string>();
  const load = () => d.promise;
  const { result, act } = await renderHook(() => useAsyncData(load));
  await act(async () => {
    d.reject(new Error("500"));
  });
  expect(result.current.status).toBe("error");
  expect((result.current.error as Error).message).toBe("500");
});

test("llama a load una vez por cada identidad de load", async () => {
  let calls = 0;
  const load = () => {
    calls++;
    return new Promise<string>(() => {});
  };
  const { rerender } = await renderHook(() => useAsyncData(load));
  await rerender();
  await rerender();
  expect(calls).toBe(1);
});

test("ignora la respuesta vieja cuando cambia load (carrera)", async () => {
  const equipoA = deferred<string>();
  const equipoB = deferred<string>();
  let load = () => equipoA.promise;
  const { result, rerender, act } = await renderHook(() => useAsyncData(load));

  load = () => equipoB.promise;
  await rerender();
  expect(result.current.status).toBe("loading");

  await act(async () => {
    equipoA.resolve("datos de A");
  });
  expect(result.current.status).toBe("loading");
  expect(result.current.data).toBeUndefined();

  await act(async () => {
    equipoB.resolve("datos de B");
  });
  expect(result.current.status).toBe("success");
  expect(result.current.data).toBe("datos de B");
});

test("al cambiar load vuelve a loading aunque ya hubiera datos", async () => {
  const a = deferred<string>();
  let load = () => a.promise;
  const { result, rerender, act } = await renderHook(() => useAsyncData(load));
  await act(async () => {
    a.resolve("A");
  });
  expect(result.current.status).toBe("success");
  const b = deferred<string>();
  load = () => b.promise;
  await rerender();
  expect(result.current.status).toBe("loading");
});

test("una respuesta tardía tras desmontar no rompe nada", async () => {
  const d = deferred<string>();
  const load = () => d.promise;
  const hook = await renderHook(() => useAsyncData(load));
  await hook.unmount();
  d.resolve("tarde");
  await new Promise((r) => setTimeout(r, 5));
  expect(hook.result.current.status).toBe("loading");
});
`,
    },
    solution: {
      "/use-async-data.ts": `import { useEffect, useState } from "react";

type State<T> = { status: "loading" | "success" | "error"; data?: T; error?: unknown };

export function useAsyncData<T>(load: () => Promise<T>): State<T> {
  const [state, setState] = useState<State<T>>({ status: "loading" });

  useEffect(() => {
    let ignore = false;
    setState({ status: "loading" });
    load().then(
      (data) => {
        if (!ignore) setState({ status: "success", data });
      },
      (error) => {
        if (!ignore) setState({ status: "error", error });
      },
    );
    return () => {
      ignore = true;
    };
  }, [load]);

  return state;
}
`,
    },
    hints: [
      "useEffect con [load] como dependencia se vuelve a ejecutar justo cuando cambia la identidad de load.",
      "Una variable local ignore dentro del efecto, puesta a true en la función de limpieza, descarta las respuestas de efectos ya sustituidos o desmontados.",
      "Al empezar el efecto, ponle el estado a loading: así, si había datos de una carga anterior, no se muestran mientras llega la nueva.",
    ],
  },
];
