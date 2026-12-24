import Link from "next/link";
import { Suspense } from "react";
import { blocks, modules } from "@/content/curriculum";
import { lessonsForModule } from "@/content/lessons";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getBookmark, getConceptStatuses, getLastCompletedRun, getOpenRun } from "@/lib/data/progress";
import { lessons } from "@/content/lessons";
import { moduleCounts, recommendedModule } from "@/lib/progress/summary";
import { Card } from "@/components/ui/card";
import { buttonClasses } from "@/components/ui/button";
import { StatusDot } from "@/components/status";

export default function HomePage() {
  return (
    <div className="space-y-8 sm:space-y-10">
      <section className="space-y-3">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">De JavaScript a React, sin vacíos</h1>
        <p className="max-w-2xl text-muted">
          {modules.length} módulos y {modules.reduce((n, m) => n + m.concepts.length, 0)} conceptos
          conectados por prerrequisitos. El diagnóstico detecta qué dominas, qué es frágil y dónde
          tienes huecos, y la ruta se adapta a eso.
        </p>
      </section>

      <section aria-labelledby="como-funciona" className="space-y-3">
        <h2 id="como-funciona" className="text-lg font-semibold">
          Cómo funciona
        </h2>
        <ol className="grid gap-3 sm:grid-cols-3">
          {[
            ["Diagnóstico", "Responde preguntas sin buscar nada para ver qué dominas."],
            ["Mapa", "Cada concepto queda como dominado, frágil o hueco."],
            ["Estudio", "Sigue la ruta recomendada: lecciones, ejercicios y proyecto."],
          ].map(([title, text], i) => (
            <li key={title} className="flex gap-3 rounded-lg border border-border bg-card p-4">
              <span
                aria-hidden
                className="grid size-7 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-medium text-primary"
              >
                {i + 1}
              </span>
              <div className="space-y-0.5">
                <p className="font-medium">{title}</p>
                <p className="text-sm text-muted">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <Suspense fallback={null}>
        <BookmarkCard />
      </Suspense>

      <Suspense fallback={<Card className="min-h-36 animate-pulse bg-subtle" aria-busy>Cargando tu progreso…</Card>}>
        <NextStep />
      </Suspense>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Currículo</h2>
        <div className="grid gap-3 sm:gap-4 md:grid-cols-2">
          {blocks.map((block) => (
            <Card key={block.id} className="space-y-2">
              <h3 className="font-medium">
                {block.id}. {block.title}
              </h3>
              <p className="text-sm text-muted">{block.description}</p>
              <ul className="-mx-2 text-sm">
                {modules
                  .filter((m) => m.block === block.id)
                  .map((m) => {
                    const lessonCount = lessonsForModule(m.id).length;
                    return (
                      <li key={m.id}>
                        <Link
                          href={`/modulos/${m.slug}`}
                          className="flex min-h-11 items-center justify-between gap-3 rounded-md px-2 py-2 hover:bg-subtle active:bg-subtle"
                        >
                          <span>
                            {m.number}. {m.title}
                          </span>
                          {lessonCount > 0 ? (
                            <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">
                              {lessonCount} lecciones
                            </span>
                          ) : (
                            <span className="shrink-0 text-xs text-muted">Próximamente</span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
              </ul>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}

async function NextStep() {
  const user = await getCurrentUser();
  const [openRun, lastRun, statuses] = await Promise.all([
    getOpenRun(user.id),
    getLastCompletedRun(user.id),
    getConceptStatuses(user.id),
  ]);

  if (openRun || !lastRun) {
    return (
      <Card className="space-y-3">
        <h2 className="font-semibold">{openRun ? "Tienes un diagnóstico a medias" : "Empieza por el diagnóstico"}</h2>
        <p className="text-sm text-muted">
          {openRun
            ? "Continúa donde lo dejaste. Al terminar verás tu mapa de conceptos."
            : "Antes de estudiar, averigua qué dominas de verdad. Así no repites lo que ya sabes ni te saltas lo que te falta."}
        </p>
        <Link href="/diagnostico" className={buttonClasses("primary", "w-full sm:w-auto")}>
          {openRun ? "Continuar diagnóstico" : "Hacer el diagnóstico"}
        </Link>
      </Card>
    );
  }

  const next = recommendedModule(modules, statuses);
  if (!next) {
    return (
      <Card>
        <p>No hay huecos ni conceptos frágiles en lo evaluado. Revisa el mapa para ver lo que queda sin evaluar.</p>
      </Card>
    );
  }
  const counts = moduleCounts(next, statuses);
  return (
    <Card className="space-y-3">
      <p className="text-sm text-muted">Siguiente paso recomendado</p>
      <h2 className="text-xl font-semibold">
        Módulo {next.number}: {next.title}
      </h2>
      <p className="flex flex-wrap gap-4 text-sm">
        <span className="flex items-center gap-1.5">
          <StatusDot status="hueco" /> {counts.hueco} huecos
        </span>
        <span className="flex items-center gap-1.5">
          <StatusDot status="fragil" /> {counts.fragil} frágiles
        </span>
        <span className="flex items-center gap-1.5">
          <StatusDot status="dominado" /> {counts.dominado} dominados
        </span>
      </p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Link href={`/modulos/${next.slug}`} className={buttonClasses("primary", "w-full sm:w-auto")}>
          Ir al módulo
        </Link>
        <Link href="/mapa" className={buttonClasses("secondary", "w-full sm:w-auto")}>
          Ver mapa completo
        </Link>
      </div>
    </Card>
  );
}

async function BookmarkCard() {
  const user = await getCurrentUser();
  const saved = await getBookmark(user.id);
  if (!saved) return null;
  const lesson = lessons.find((l) => l.id === saved.lessonId);
  if (!lesson) return null;
  return (
    <Card className="flex flex-col gap-3 border-primary/40 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-1">
        <p className="text-sm font-medium">🔖 Tu marcador · {lesson.title}</p>
        <p className="line-clamp-2 text-sm text-muted">“{saved.excerpt}…”</p>
      </div>
      <Link href={`/modulos/${lesson.id}#marcador`} className={buttonClasses()}>
        Ir a mi marcador
      </Link>
    </Card>
  );
}
