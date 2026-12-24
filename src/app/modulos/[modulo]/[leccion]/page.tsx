import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  getConcept,
  getModuleById,
  getModuleBySlug,
  modules,
} from "@/content/curriculum";
import { getLesson, lessons, lessonsForModule } from "@/content/lessons";
import { lessonContent } from "@/content/lessons/mdx";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getBookmark, getCompletedLessons } from "@/lib/data/progress";
import { BookmarkControls } from "@/components/lesson/bookmark-controls";
import { Card } from "@/components/ui/card";
import { ReadingProgress } from "@/components/lesson/reading-progress";
import { VideoList } from "@/components/lesson/video";
import { LessonToc, getLessonHeadings } from "@/components/lesson/toc";
import { CompleteLessonButton } from "./complete-button";

export function generateStaticParams() {
  return lessons.map((l) => ({
    modulo: getModuleById(l.moduleId)!.slug,
    leccion: l.slug,
  }));
}

export async function generateMetadata({
  params,
}: PageProps<"/modulos/[modulo]/[leccion]">) {
  const { modulo, leccion } = await params;
  const mod = getModuleBySlug(modulo);
  const lesson = mod && getLesson(mod.id, leccion);
  return { title: lesson ? `${lesson.title} · LearnReact` : "Lección" };
}

export default function LessonPage({
  params,
}: PageProps<"/modulos/[modulo]/[leccion]">) {
  // params se lee dentro de Suspense para que el App Shell no dependa de la URL.
  return (
    <Suspense
      fallback={
        <div className="mx-auto h-96 max-w-3xl animate-pulse rounded-lg bg-subtle" />
      }
    >
      <Lesson params={params} />
    </Suspense>
  );
}

async function Lesson({
  params,
}: Pick<PageProps<"/modulos/[modulo]/[leccion]">, "params">) {
  const { modulo, leccion } = await params;
  const mod = getModuleBySlug(modulo);
  const lesson = mod && getLesson(mod.id, leccion);
  const renderContent = lesson && lessonContent[lesson.id];
  if (!mod || !lesson || !renderContent) notFound();

  const siblings = lessonsForModule(mod.id);
  const position = siblings.findIndex((l) => l.id === lesson.id) + 1;
  const headings = await getLessonHeadings(lesson.id);

  return (
    <div className="mx-auto xl:grid xl:max-w-5xl xl:grid-cols-[minmax(0,46rem)_13rem] xl:justify-center xl:gap-12">
      <ReadingProgress />
      <article data-lesson-article className="min-w-0 space-y-8">
        <header className="space-y-3">
          <nav aria-label="Migas de pan" className="text-sm text-muted">
            <ol className="flex flex-wrap items-center gap-x-1.5">
              <li>
                <Link href="/mapa" className="inline-flex min-h-11 items-center hover:underline sm:min-h-0">
                  Mapa
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li>
                <Link
                  href={`/modulos/${mod.slug}`}
                  className="inline-flex min-h-11 items-center hover:underline sm:min-h-0"
                >
                  Módulo {mod.number}: {mod.title}
                </Link>
              </li>
            </ol>
          </nav>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {lesson.title}
          </h1>
          <p className="text-muted">{lesson.summary}</p>
          <div className="space-y-1 text-sm text-muted">
            <p>
              Lección {position} de {siblings.length} · {lesson.minutes} min
            </p>
            <p>
              Conceptos:{" "}
              {lesson.concepts.map((c) => getConcept(c)?.title ?? c).join(", ")}
            </p>
          </div>
          <LessonToc headings={headings} variant="mobile" />
        </header>

        <div
          data-lesson-content
          className="lesson-prose space-y-5 leading-relaxed"
        >
          {renderContent()}
        </div>
        <Suspense fallback={null}>
          <LessonBookmark lessonId={lesson.id} />
        </Suspense>

        {lesson.videos.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-xl font-semibold">Videos de refuerzo</h2>
            <VideoList videos={lesson.videos} />
          </section>
        )}

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">Fuentes</h2>
          <ul className="list-disc space-y-1.5 pl-5 text-sm">
            {lesson.sources.map((s) => (
              <li key={s.url} className="[overflow-wrap:anywhere]">
                <a
                  href={s.url}
                  className="text-primary hover:underline"
                  target="_blank"
                  rel="noreferrer"
                >
                  {s.title}
                </a>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted">
            Revisada el {lesson.reviewed.date}
            {lesson.reviewed.versions &&
              ` · ${Object.entries(lesson.reviewed.versions)
                .map(([k, v]) => `${k} ${v}`)
                .join(", ")}`}
          </p>
        </section>

        <Card>
          <Suspense
            fallback={<p className="text-sm text-muted">Cargando progreso…</p>}
          >
            <LessonCompletion lessonId={lesson.id} />
          </Suspense>
        </Card>

        <LessonNav
          moduleId={mod.id}
          moduleSlug={mod.slug}
          lessonId={lesson.id}
        />
      </article>
      <aside className="hidden xl:block xl:sticky xl:top-20 xl:self-start">
        <LessonToc headings={headings} variant="desktop" />
      </aside>
    </div>
  );
}

async function LessonCompletion({ lessonId }: { lessonId: string }) {
  const user = await getCurrentUser();
  const done = (await getCompletedLessons(user.id)).has(lessonId);
  return done ? (
    <p className="text-sm text-dominado">✓ Lección completada</p>
  ) : (
    <CompleteLessonButton lessonId={lessonId} />
  );
}

function LessonNav({
  moduleId,
  moduleSlug,
  lessonId,
}: {
  moduleId: string;
  moduleSlug: string;
  lessonId: string;
}) {
  const list = lessonsForModule(moduleId);
  const index = list.findIndex((l) => l.id === lessonId);
  const prev = list[index - 1];
  const next = list[index + 1];
  const nextModule = next ? undefined : modules[modules.findIndex((m) => m.id === moduleId) + 1];
  const card =
    "flex min-h-16 flex-col justify-center gap-0.5 rounded-lg border border-border bg-card px-4 py-3 transition-colors hover:bg-subtle active:bg-subtle focus-visible:outline-2 focus-visible:outline-primary";
  const forward = `${card} sm:items-end sm:text-right`;
  return (
    <nav aria-labelledby="que-sigue" className="space-y-3">
      <h2 id="que-sigue" className="text-sm font-semibold text-muted">
        {next ? "Siguiente paso" : "Has terminado el módulo"}
      </h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {prev ? (
          <Link href={`/modulos/${moduleSlug}/${prev.slug}`} className={card}>
            <span className="text-xs text-muted">← Anterior</span>
            <span className="font-medium">{prev.title}</span>
          </Link>
        ) : (
          <span className="hidden sm:block" />
        )}
        {next ? (
          <Link href={`/modulos/${moduleSlug}/${next.slug}`} className={`${forward} border-primary/50`}>
            <span className="text-xs text-muted">Siguiente →</span>
            <span className="font-medium">{next.title}</span>
          </Link>
        ) : (
          <Link href={`/modulos/${moduleSlug}`} className={`${forward} border-primary/50`}>
            <span className="text-xs text-muted">Volver al módulo →</span>
            <span className="font-medium">Repasa y practica el módulo</span>
          </Link>
        )}
      </div>
      {nextModule && (
        <Link
          href={`/modulos/${nextModule.slug}`}
          className="flex min-h-11 items-center text-sm text-primary hover:underline"
        >
          Después, el módulo {nextModule.number}: {nextModule.title} →
        </Link>
      )}
    </nav>
  );
}

async function LessonBookmark({ lessonId }: { lessonId: string }) {
  const user = await getCurrentUser();
  const saved = await getBookmark(user.id);
  return (
    <BookmarkControls
      lessonId={lessonId}
      saved={
        saved?.lessonId === lessonId
          ? { block: saved.block, excerpt: saved.excerpt }
          : null
      }
    />
  );
}
