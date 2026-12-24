import type { ProjectGuide } from "@/content/types";

function List({ items, ordered = false }: { items: readonly string[]; ordered?: boolean }) {
  const Tag = ordered ? "ol" : "ul";
  return (
    <Tag className={`space-y-1.5 pl-5 text-sm ${ordered ? "list-decimal" : "list-disc"}`}>
      {items.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </Tag>
  );
}

/** Guía de un proyecto: enunciado, requisitos, ruta sugerida y la rúbrica con la que se evalúa. */
export function ProjectGuideView({ guide }: { guide: ProjectGuide }) {
  return (
    <div className="mt-4 space-y-5 border-t border-border pt-4">
      <p className="text-sm">{guide.brief}</p>

      <section className="space-y-2">
        <h4 className="text-sm font-semibold">Requisitos</h4>
        <List items={guide.requirements} />
      </section>

      <section className="space-y-2">
        <h4 className="text-sm font-semibold">Restricciones</h4>
        <List items={guide.constraints} />
      </section>

      <section className="space-y-2">
        <h4 className="text-sm font-semibold">Ruta sugerida</h4>
        <List items={guide.steps} ordered />
      </section>

      <section className="space-y-2">
        <h4 className="text-sm font-semibold">Qué entregas</h4>
        <p className="text-sm">{guide.deliverable}</p>
      </section>

      <section className="space-y-2">
        <h4 className="text-sm font-semibold">
          Rúbrica ({guide.passScore}/100 para superarlo)
        </h4>
        <ul className="space-y-2">
          {guide.rubric.map((c) => (
            <li key={c.id}>
              <details className="rounded-md border border-border px-3 py-2">
                <summary className="cursor-pointer text-sm font-medium">
                  {c.title} <span className="text-muted">· {c.points} pts</span>
                </summary>
                <dl className="mt-2 space-y-1.5 text-sm">
                  <div>
                    <dt className="inline font-medium">Qué se mira: </dt>
                    <dd className="inline text-muted">{c.evidence}</dd>
                  </div>
                  <div>
                    <dt className="inline font-medium">Completo ({c.points}): </dt>
                    <dd className="inline text-muted">{c.levels.full}</dd>
                  </div>
                  <div>
                    <dt className="inline font-medium">Parcial ({c.points / 2}): </dt>
                    <dd className="inline text-muted">{c.levels.partial}</dd>
                  </div>
                  <div>
                    <dt className="inline font-medium">Sin lograr (0): </dt>
                    <dd className="inline text-muted">{c.levels.none}</dd>
                  </div>
                </dl>
              </details>
            </li>
          ))}
        </ul>
      </section>

      <p className="rounded-md bg-subtle p-3 text-sm">
        Cuando termines, dime «evalúa {guide.projectId}» y pásame el enlace al repositorio (o la ruta
        del código). Lo evalúo con exactamente esta rúbrica.
      </p>
    </div>
  );
}
