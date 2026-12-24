/**
 * Localiza los especificadores de import REALES de un módulo JavaScript (ya transpilado).
 * Recorre el código con un tokenizador ligero que salta cadenas, plantillas literales (con sus
 * interpolaciones `${…}`, que sí son código), comentarios y expresiones regulares, de modo que
 * un `from "./x"` dentro de una cadena nunca se confunde con un import.
 *
 * Reconoce: `import … from "x"`, `export … from "x"`, `import "x"` e `import("x")`.
 */

export type ImportRef = {
  spec: string;
  /** Posición de la comilla de apertura y fin (exclusivo) de la cadena, para reemplazarla. */
  start: number;
  end: number;
};

type Token = { kind: "ident" | "punct" | "string" | "number" | "template" | "regex"; text: string; start: number; end: number };

const identStart = /[A-Za-z_$\u0080-\uffff]/;
const identPart = /[\w$\u0080-\uffff]/;
/** Tras estas palabras, un `/` abre una expresión regular (no es una división). */
const regexAfterKeyword = new Set([
  "return", "typeof", "instanceof", "in", "of", "new", "delete", "void", "throw", "case", "do", "else", "yield", "await",
]);

function tokenize(code: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const n = code.length;
  let prev: Token | undefined;
  /** Pila de llaves: `true` si la llave abre una interpolación de plantilla. */
  const braces: boolean[] = [];

  const push = (kind: Token["kind"], start: number, end: number) => {
    const token: Token = { kind, text: code.slice(start, end), start, end };
    prev = token;
    tokens.push(token);
    return token;
  };

  /** Lee el cuerpo de una plantilla desde `i` hasta el cierre o una `${`. Devuelve true si abrió `${`. */
  const readTemplate = (): boolean => {
    while (i < n) {
      const c = code[i];
      if (c === "\\") i += 2;
      else if (c === "`") {
        i++;
        return false;
      } else if (c === "$" && code[i + 1] === "{") {
        i += 2;
        return true;
      } else i++;
    }
    return false;
  };

  const startTemplate = (start: number) => {
    const opened = readTemplate();
    if (opened) {
      braces.push(true);
      push("punct", start, i); // `…${` se comporta como un signo de apertura
    } else push("template", start, i);
  };

  while (i < n) {
    const c = code[i];
    if (c === " " || c === "\t" || c === "\n" || c === "\r") {
      i++;
    } else if (c === "/" && code[i + 1] === "/") {
      while (i < n && code[i] !== "\n") i++;
    } else if (c === "/" && code[i + 1] === "*") {
      const close = code.indexOf("*/", i + 2);
      i = close < 0 ? n : close + 2;
    } else if (c === '"' || c === "'") {
      const start = i++;
      while (i < n && code[i] !== c && code[i] !== "\n") i += code[i] === "\\" ? 2 : 1;
      i = Math.min(i + 1, n);
      push("string", start, i);
    } else if (c === "`") {
      const start = i++;
      startTemplate(start);
    } else if (c === "}" && braces.length > 0 && braces[braces.length - 1]) {
      braces.pop();
      const start = i++;
      startTemplate(start);
    } else if (c === "{") {
      braces.push(false);
      push("punct", i, ++i);
    } else if (c === "}") {
      braces.pop();
      push("punct", i, ++i);
    } else if (c === "/") {
      const division =
        prev !== undefined &&
        (prev.kind === "number" ||
          prev.kind === "string" ||
          prev.kind === "template" ||
          prev.kind === "regex" ||
          (prev.kind === "ident" && !regexAfterKeyword.has(prev.text)) ||
          prev.text === ")" ||
          prev.text === "]" ||
          prev.text === "}");
      if (division) push("punct", i, ++i);
      else {
        const start = i++;
        let inClass = false;
        while (i < n && code[i] !== "\n") {
          const d = code[i];
          if (d === "\\") i++;
          else if (d === "[") inClass = true;
          else if (d === "]") inClass = false;
          else if (d === "/" && !inClass) break;
          i++;
        }
        i++; // `/` de cierre
        while (i < n && identPart.test(code[i])) i++; // banderas
        push("regex", start, i);
      }
    } else if (identStart.test(c)) {
      const start = i++;
      while (i < n && identPart.test(code[i])) i++;
      push("ident", start, i);
    } else if (c >= "0" && c <= "9") {
      const start = i++;
      while (i < n && /[\w.]/.test(code[i])) i++;
      push("number", start, i);
    } else {
      push("punct", i, ++i);
    }
  }
  return tokens;
}

export function findImports(code: string): ImportRef[] {
  const tokens = tokenize(code);
  const found: ImportRef[] = [];
  const isWord = (k: number, word: string) => tokens[k]?.kind === "ident" && tokens[k].text === word && tokens[k - 1]?.text !== ".";
  tokens.forEach((t, k) => {
    if (t.kind !== "string") return;
    const real =
      isWord(k - 1, "from") || // import … from "x"  /  export … from "x"
      isWord(k - 1, "import") || // import "x"
      (tokens[k - 1]?.text === "(" && isWord(k - 2, "import") && [")", ","].includes(tokens[k + 1]?.text)); // import("x")
    if (real) found.push({ spec: t.text.slice(1, -1), start: t.start, end: t.end });
  });
  return found;
}
