import { isValidElement, type ReactNode } from "react";
import { highlight } from "@/lib/highlight";
import { CopyButton } from "./copy-button";

type CodeProps = { className?: string; children?: ReactNode };

const LABELS: Record<string, string> = {
  js: "JavaScript",
  javascript: "JavaScript",
  ts: "TypeScript",
  typescript: "TypeScript",
  tsx: "TSX",
  jsx: "JSX",
  json: "JSON",
  bash: "Terminal",
  sh: "Terminal",
  shell: "Terminal",
  css: "CSS",
  html: "HTML",
  sql: "SQL",
  mdx: "MDX",
};

/** Reemplaza <pre><code class="language-x"> de MDX por código resaltado en el servidor. */
export async function CodeBlock({ children }: { children?: ReactNode }) {
  const code = isValidElement<CodeProps>(children) ? children.props : undefined;
  const source = typeof code?.children === "string" ? code.children.trimEnd() : "";
  const lang = code?.className?.replace("language-", "") || "text";
  const html = await highlight(source, lang);
  const label = lang === "text" ? null : (LABELS[lang] ?? lang);
  return (
    <figure className="overflow-hidden rounded-md border border-border bg-code-bg">
      <div className="flex items-center justify-between border-b border-border pr-1 pl-3">
        <span className="text-xs text-muted">{label}</span>
        <CopyButton text={source} />
      </div>
      <div
        tabIndex={0}
        role="region"
        aria-label={label ? `Código ${label}` : "Código"}
        className="overflow-x-auto p-3 text-[13px] sm:p-4 sm:text-sm [&_pre]:font-mono"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </figure>
  );
}
