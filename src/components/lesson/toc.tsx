import { readFile } from "node:fs/promises";
import path from "node:path";
import { slugify } from "@/lib/slug";

export type Heading = { id: string; title: string };

/** Títulos de nivel 2 de la lección, leídos del MDX (ignorando bloques de código). */
export async function getLessonHeadings(lessonId: string): Promise<Heading[]> {
  const file = path.join(process.cwd(), "src/content/lessons", lessonId, "leccion.mdx");
  const source = await readFile(file, "utf8");
  const headings: Heading[] = [];
  let inFence = false;
  for (const line of source.split("\n")) {
    if (line.trimStart().startsWith("```")) inFence = !inFence;
    if (inFence) continue;
    const match = /^## (.+)$/.exec(line);
    if (!match) continue;
    const title = match[1].replace(/[`*_]/g, "").trim();
    headings.push({ id: slugify(title), title });
  }
  return headings;
}

import { TocList, TocSummaryLabel } from "./toc-list";

/** Índice de la lección: desplegable en móvil, columna fija (sticky) en pantallas grandes. */
export function LessonToc({ headings, variant }: { headings: Heading[]; variant: "mobile" | "desktop" }) {
  if (headings.length < 3) return null;
  if (variant === "mobile") {
    return (
      <details className="group rounded-lg border border-border bg-card xl:hidden">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-4 py-2 text-sm font-medium">
          <TocSummaryLabel headings={headings} />
          <span aria-hidden className="shrink-0 text-muted transition-transform group-open:rotate-180">
            ▾
          </span>
        </summary>
        <nav aria-label="Índice de la lección" className="border-t border-border p-2">
          <TocList headings={headings} mobile />
        </nav>
      </details>
    );
  }
  return (
    <nav aria-label="Índice de la lección" className="max-h-[calc(100vh-6.5rem)] space-y-2 overflow-y-auto overscroll-contain">
      <p className="px-2 text-xs font-semibold tracking-wide text-muted uppercase">En esta lección</p>
      <TocList headings={headings} />
    </nav>
  );
}
