import Link from "next/link";
import { Suspense } from "react";
import { blocks, modules } from "@/content/curriculum";
import { bugs } from "@/content/bugs";
import { lessons, lessonsForModule } from "@/content/lessons";
import { getCurrentUser } from "@/lib/auth/current-user";
import {
  getBookmark,
  getCompletedLessons,
  getConceptStatuses,
  getLastCompletedRun,
  getOpenRun,
  getStartedLessons,
} from "@/lib/data/progress";
import { pickNextLesson } from "@/lib/progress/study";
import { moduleCounts, recommendedModule } from "@/lib/progress/summary";
import { Card } from "@/components/ui/card";
import { buttonClasses } from "@/components/ui/button";
import { StatusDot } from "@/components/status";

export default function HomePage() {
  return (
    <div className="space-y-8 sm:space-y-10">
      <section className="space-y-5 pt-2 sm:pt-6">
        <p className="text-sm font-medium text-primary">Aprende sin vacíos de conocimiento</p>
        <h1 className="max-w-3xl text-3xl font-semibold tracking-tight sm:text-5xl">
          De JavaScript a React, entendiendo de verdad cada paso
        </h1>
        <p className="max-w-2xl text-lg text-muted">
          Casi todos los cursos te enseñan a copiar. Aquí empiezas midiendo qué sabes, estudias solo lo
          que te falta y practicas arreglando bugs de tickets reales hasta que el concepto se te queda.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Link href="/diagnostico" className={buttonClasses("primary", "w-full sm:w-auto")}>
            Descubre tu nivel (unos 15 min)
          </Link>
          <Link href="/mapa" className={buttonClasses("secondary", "w-full sm:w-auto")}>
            Ver el mapa de conceptos
          </Link>
        </div>
        <ul className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted">
          <li>{modules.length} módulos</li>
          <li>{modules.reduce((n, m) => n + m.concepts.length, 0)} conceptos con prerrequisitos</li>
          <li>{lessons.length} lecciones publicadas</li>
          <li>{bugs.length} bugs para practicar</li>
        </ul>
      </section>

      <Suspense fallback={<Card className="min-h-52 animate-pulse bg-subtle sm:min-h-44" aria-busy>Cargando tu progreso…</Card>}>
        <NextStep />
      </Suspense>

      <section aria-labelledby="que-haras" className="space-y-3">
        <h2 id="que-haras" className="text-lg font-semibold">
          Así es cada lección
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {[
            ["Empiezas por un problema", "Cada lección abre con un ticket o un caso real que no sabes resolver todavía."],
            ["Predices antes de ver", "Respondes qué hará el código antes de ejecutarlo. Equivocarte aquí es parte del método."],
            ["Practicas con tests", "Escribes código en el navegador y unos tests te dicen si funciona, sin instalar nada."],
            ["Cierras el ticket", "Vuelves al problema inicial y lo resuelves con lo aprendido. Los bugs extra te dan repetición."],
          ].map(([title, text]) => (
            <li key={title} className="rounded-lg border border-border bg-card p-4">
              <p className="font-medium">{title}</p>
              <p className="mt-0.5 text-sm text-muted">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="expectativas" className="grid gap-3 sm:grid-cols-2">
        <Card className="space-y-2">
          <h2 id="expectativas" className="font-semibold">
            Qué puedes esperar
          </h2>
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
            <li>Una ruta que sale de tu diagnóstico, no un temario fijo.</li>
            <li>Explicaciones con metáforas y código que puedes ejecutar y modificar.</li>
            <li>Corrección de las respuestas en el servidor y progreso guardado.</li>
          </ul>
        </Card>
        <Card className="space-y-2">
          <h2 className="font-semibold">Qué se espera de ti</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
            <li>Responder el diagnóstico sin buscar nada: si no lo sabes, dilo.</li>
            <li>Escribir el código tú mismo antes de mirar la solución.</li>
            <li>Dedicar sesiones cortas pero constantes: una lección dura 15 a 30 minutos.</li>
          </ul>
        </Card>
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
  const [openRun, lastRun, statuses, completed, started, saved] = await Promise.all([
    getOpenRun(user.id),
    getLastCompletedRun(user.id),
    getConceptStatuses(user.id),
    getCompletedLessons(user.id),
    getStartedLessons(user.id),
    getBookmark(user.id),
  ]);
  const pick = pickNextLesson({
    modules,
    lessonsForModule,
    statuses,
    completed,
    started,
    bookmarkLessonId: saved?.lessonId,
  });

  if (openRun || (!lastRun && !pick?.resuming)) {
    return (
      <Card className="min-h-52 space-y-3 sm:min-h-44">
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

  if (pick) {
    const { lesson, module: mod, resuming } = pick;
    const moduleLessons = lessonsForModule(mod.id);
    const done = moduleLessons.filter((l) => completed.has(l.id)).length;
    const hasMark = saved?.lessonId === lesson.id;
    return (
      <Card className="min-h-52 space-y-3 border-primary/40 sm:min-h-44">
        <p className="text-sm text-muted">{resuming ? "Continuar donde lo dejaste" : "Siguiente paso recomendado"}</p>
        <h2 className="text-xl font-semibold">
          {resuming ? "Continuar" : "Empezar"}: {lesson.title}
        </h2>
        <p className="text-sm text-muted">
          Módulo {mod.number}: {mod.title} · {lesson.minutes} min
        </p>
        {hasMark && saved && (
          <p className="line-clamp-2 text-sm text-muted">🔖 “{saved.excerpt}…”</p>
        )}
        <div className="space-y-1">
          <div
            role="progressbar"
            aria-label={`Progreso del módulo ${mod.number}`}
            aria-valuemin={0}
            aria-valuemax={moduleLessons.length}
            aria-valuenow={done}
            aria-valuetext={`${done} de ${moduleLessons.length} lecciones completadas`}
            className="h-2 overflow-hidden rounded-full bg-subtle"
          >
            <div className="h-full bg-primary" style={{ width: `${(done / moduleLessons.length) * 100}%` }} />
          </div>
          <p className="text-xs text-muted">
            {done}/{moduleLessons.length} lecciones del módulo completadas
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Link
            href={hasMark ? `/modulos/${lesson.id}#marcador` : `/modulos/${lesson.id}`}
            className={buttonClasses("primary", "w-full sm:w-auto")}
          >
            {hasMark ? "Ir a mi marcador" : resuming ? "Continuar lección" : "Empezar lección"}
          </Link>
          <Link href={`/modulos/${mod.slug}`} className={buttonClasses("secondary", "w-full sm:w-auto")}>
            Ver el módulo
          </Link>
        </div>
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
