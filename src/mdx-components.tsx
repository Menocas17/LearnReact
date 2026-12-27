import type { MDXComponents } from "mdx/types";
import { isValidElement, type ReactNode } from "react";
import { AntesDeSeguir, Respuesta } from "@/components/lesson/antes-de-seguir";
import { Callout } from "@/components/lesson/callout";
import { CodeBlock } from "@/components/lesson/code-block";
import { Ejercicio } from "@/components/lesson/ejercicio";
import { Pregunta } from "@/components/lesson/pregunta";
import { Profundiza } from "@/components/lesson/profundiza";
import { slugify } from "@/lib/slug";

/** Texto plano de un nodo React (los títulos pueden llevar `código` dentro). */
function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

const components: MDXComponents = {
  h2: ({ children, ...props }) => (
    <h2
      id={slugify(textOf(children))}
      className="mt-12 scroll-mt-20 text-xl font-semibold tracking-tight sm:text-2xl"
      {...props}
    >
      {children}
    </h2>
  ),
  h3: ({ children, ...props }) => (
    <h3 id={slugify(textOf(children))} className="mt-8 scroll-mt-20 text-lg font-semibold" {...props}>
      {children}
    </h3>
  ),
  ul: (props) => <ul className="list-disc space-y-1.5 pl-6" {...props} />,
  ol: (props) => <ol className="list-decimal space-y-1.5 pl-6" {...props} />,
  blockquote: (props) => (
    <blockquote className="space-y-2 border-l-4 border-primary/40 pl-4" {...props} />
  ),
  hr: () => <hr className="my-10 border-border" />,
  a: (props) => <a className="text-primary underline underline-offset-2 hover:decoration-2" {...props} />,
  code: (props) => <code className="rounded bg-subtle px-1.5 py-0.5 font-mono text-[0.9em]" {...props} />,
  // Las tablas anchas se desplazan en horizontal en lugar de romper el diseño en móvil.
  table: (props) => (
    <div className="my-2 overflow-x-auto rounded-md border border-border" tabIndex={0}>
      <table className="w-full min-w-[30rem] border-collapse text-left text-sm leading-normal" {...props} />
    </div>
  ),
  // Una celda de cabecera vacía (esquina de una tabla cruzada) se pinta como celda normal:
  // un <th> sin texto no tiene nombre accesible.
  th: ({ children, ...props }) =>
    textOf(children).trim() === "" ? (
      <td className="border-b border-border bg-subtle px-3 py-2" {...props} />
    ) : (
      <th className="border-b border-border bg-subtle px-3 py-2 font-semibold" {...props}>
        {children}
      </th>
    ),
  td: (props) => <td className="border-t border-border px-3 py-2 align-top" {...props} />,
  pre: CodeBlock,
  AntesDeSeguir,
  Respuesta,
  Profundiza,
  Callout,
  Pregunta,
  Ejercicio,
};

export function useMDXComponents(): MDXComponents {
  return components;
}
