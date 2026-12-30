import { describe, expect, test } from "vitest";
import { allPassed, runWithBrowserRunner } from "../../../scripts/lib/run-in-browser-runner";

/** Ejecuta un componente + pruebas con el runner real y devuelve los fallos. */
async function run(component: string, tests: string) {
  const r = await runWithBrowserRunner({
    "/c.tsx": `import { useState } from "react";\n${component}`,
    "/c.test.tsx": `import { render } from "learnreact/dom";\nimport * as C from "./c";\n${tests}`,
  });
  expect(r.error).toBeUndefined();
  expect(r.results.filter((t) => !t.passed)).toEqual([]);
  expect(allPassed(r)).toBe(true);
}

describe("learnreact/dom: view.type y helpers", () => {
  for (const type of ["", ' type="text"', ' type="email"', ' type="number"', ' type="search"']) {
    test(`input controlado${type || " sin type"}`, async () => {
      await run(
        `export function F() { const [v, setV] = useState("a"); return <div><input value={v} onChange={(e) => setV(e.target.value)} /><p>{v}</p></div>; }`.replace("<input", `<input${type}`),
        `test("x", async () => { const view = await render(<C.F />); expect(view.value("input")).toBe("a"); await view.type("input", "12"); expect(view.text()).toBe("12"); expect(view.value("input")).toBe("12"); });`,
      );
    });
  }
  test("textarea controlado", async () => {
    await run(
      `export function F() { const [v, setV] = useState("ini"); return <div><textarea value={v} onChange={(e) => setV(e.target.value)} /><p>{v.length}</p></div>; }`,
      `test("x", async () => { const view = await render(<C.F />); expect(view.value("textarea")).toBe("ini"); await view.type("textarea", "hola"); expect(view.query("p")!.textContent).toBe("4"); expect(view.value("textarea")).toBe("hola"); await view.clear("textarea"); expect(view.query("p")!.textContent).toBe("0"); });`,
    );
  });
  test("textarea con hijo (defaultValue por children)", async () => {
    await run(
      `export function F() { const [v, setV] = useState("x"); return <div><textarea defaultValue="ini" onChange={(e) => setV(e.target.value)} /><p>{v}</p></div>; }`,
      `test("x", async () => { const view = await render(<C.F />); expect(view.value("textarea")).toBe("ini"); await view.type("textarea", "nuevo"); expect(view.query("p")!.textContent).toBe("nuevo"); });`,
    );
  });
  test("textarea con children como valor inicial", async () => {
    await run(
      `export function F() { const [v, setV] = useState("x"); return <div><textarea onChange={(e) => setV(e.target.value)}>{"inicial"}</textarea><p>{v}</p></div>; }`,
      `test("x", async () => { const view = await render(<C.F />); expect(view.value("textarea")).toBe("inicial"); await view.type("textarea", "nuevo"); expect(view.query("p")!.textContent).toBe("nuevo"); });`,
    );
  });
  test("input no controlado (defaultValue + ref)", async () => {
    await run(
      `import { useRef } from "react";
export function F() { const r = useRef<HTMLInputElement>(null); const [s, setS] = useState(""); return <div><input defaultValue="d" ref={r} /><button onClick={() => setS(r.current!.value)}>ok</button><p>{s}</p></div>; }`,
      `test("x", async () => { const view = await render(<C.F />); expect(view.value("input")).toBe("d"); await view.type("input", "z"); await view.click("button"); expect(view.text()).toContain("z"); });`,
    );
  });
  test("select controlado y no controlado", async () => {
    await run(
      `export function F() { const [v, setV] = useState("a"); const [u, setU] = useState("");
return <div><select value={v} onChange={(e) => setV(e.target.value)}><option value="a">A</option><option value="b">B</option></select><select defaultValue="a" onChange={(e) => setU(e.target.value)}><option value="a">A</option><option value="c">C</option></select><p>{v}{u}</p></div>; }`,
      `test("x", async () => { const view = await render(<C.F />); await view.change("select", "b"); expect(view.query("p")!.textContent).toBe("b"); await view.change(view.queryAll("select")[1]!, "c"); expect(view.query("p")!.textContent).toBe("bc"); });`,
    );
  });
  test("checkbox y radio", async () => {
    await run(
      `export function F() { const [c, setC] = useState(false); const [r, setR] = useState("a"); const [n, setN] = useState(0);
return <div><input type="checkbox" checked={c} onChange={(e) => setC(e.target.checked)} /><input type="radio" name="g" value="a" checked={r === "a"} onChange={() => setR("a")} /><input type="radio" name="g" value="b" checked={r === "b"} onChange={() => setR("b")} /><input type="checkbox" onChange={() => setN(n + 1)} /><p>{String(c)}{r}{n}</p></div>; }`,
      `test("x", async () => { const view = await render(<C.F />); expect(view.text()).toBe("falsea0");
await view.change('input[type="checkbox"]', true); expect(view.text()).toBe("truea0");
await view.change('input[value="b"]', true); expect(view.text()).toBe("trueb0");
await view.click('input[type="checkbox"]'); expect(view.text()).toBe("falseb0");
await view.change(view.queryAll('input[type="checkbox"]')[1]!, true); expect(view.text()).toBe("falseb1"); });`,
    );
  });
  test("click en checkbox controlado alterna", async () => {
    await run(
      `export function F() { const [c, setC] = useState(false); return <label><input type="checkbox" checked={c} onChange={(e) => setC(e.target.checked)} />{c ? "on" : "off"}</label>; }`,
      `test("x", async () => { const view = await render(<C.F />); await view.click("input"); expect(view.text()).toBe("on"); await view.click("input"); expect(view.text()).toBe("off"); });`,
    );
  });
  test("submit con preventDefault y sin él", async () => {
    await run(
      `export function F() { const [n, setN] = useState(0); const [d, setD] = useState(0);
return <div><form id="a" onSubmit={(e) => { e.preventDefault(); setN(n + 1); }}><button>go</button></form><form id="b" onSubmit={() => setD(d + 1)}></form><p>{n}-{d}</p></div>; }`,
      `test("x", async () => { const view = await render(<C.F />); const prevented = await view.submit("#a"); expect(prevented).toBe(true); expect(view.query("p")!.textContent).toBe("1-0"); const p2 = await view.submit("#b"); expect(p2).toBe(false); expect(view.query("p")!.textContent).toBe("1-1"); });`,
    );
  });
  test("click en botón submit envía el formulario", async () => {
    await run(
      `export function F() { const [n, setN] = useState(0); return <form onSubmit={(e) => { e.preventDefault(); setN(n + 1); }}><button type="submit">go</button><p>{n}</p></form>; }`,
      `test("x", async () => { const view = await render(<C.F />); await view.click("button"); expect(view.text()).toBe("go1"); });`,
    );
  });
  test("onInput nativo y eventos de teclado en input", async () => {
    await run(
      `export function F() { const [v, setV] = useState(""); return <div><input onInput={(e) => setV((e.target as HTMLInputElement).value)} /><p>{v}</p></div>; }`,
      `test("x", async () => { const view = await render(<C.F />); await view.type("input", "q"); expect(view.text()).toBe("q"); });`,
    );
  });
});
