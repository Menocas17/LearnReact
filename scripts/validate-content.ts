/**
 * Valida todo el contenido del curso. Se ejecuta en CI y antes de cada commit
 * de contenido: el contenido generado no se acepta solo porque "parece correcto".
 *
 *   pnpm validate:content            grafo, preguntas, snippets y ejercicios
 *   pnpm validate:content --videos   además comprueba que los videos existen (red)
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { concepts, modules } from "../src/content/curriculum";
import { diagnosticQuestions, diagnosticSections } from "../src/content/diagnostic";
import { bugs } from "../src/content/bugs";
import { lessons, publishedModules } from "../src/content/lessons";
import { projectGuides } from "../src/content/projects";
import { lessonIdsWithContent } from "./lib/mdx-registry";
import type { ExerciseDef, Question } from "../src/content/types";
import { checkLessonMdx } from "./lib/check-mdx";
import { checkGraph, checkQuestion, checkSections, type Problem } from "./lib/checks";
import { runExerciseVariants } from "./lib/run-exercise";
import { exampleExercises } from "../src/content/lessons/_ejemplos/ejercicios";
import { allPassed, runWithBrowserRunner } from "./lib/run-in-browser-runner";
import { normalizeOutput, runSnippet } from "./lib/run-snippet";

const problems: Problem[] = [];
const conceptIds = new Set(concepts.map((c) => c.id));
const moduleIds = new Set(modules.map((m) => m.id));

function section(title: string) {
  console.log(`\n▸ ${title}`);
}

// 1. Grafo de conceptos -------------------------------------------------------
section("Grafo de conceptos");
problems.push(...checkGraph(modules));
console.log(`  ${modules.length} módulos, ${concepts.length} conceptos`);

// 2. Preguntas -----------------------------------------------------------------
section("Preguntas");
problems.push(...checkSections(diagnosticSections, moduleIds));
const allQuestions: Question[] = [
  ...diagnosticQuestions,
  ...lessons.flatMap((l) => l.questions),
];
const questionIds = new Set<string>();
for (const q of allQuestions) {
  if (questionIds.has(q.id)) problems.push(`Pregunta duplicada: ${q.id}`);
  questionIds.add(q.id);
  problems.push(...checkQuestion(q, conceptIds));
}
console.log(`  ${diagnosticQuestions.length} de diagnóstico, ${allQuestions.length - diagnosticQuestions.length} de lecciones`);

// 3. Preguntas "predecir": la respuesta se verifica ejecutando el código --------
section("Ejecutando snippets de preguntas \"predecir\"");
const predict = allQuestions.filter((q) => q.kind === "predecir" && q.code);
await Promise.all(
  predict.map(async (q) => {
    const actual = await runSnippet(q.code!.source);
    const expected = normalizeOutput(q.options.find((o) => o.id === q.correct)?.text ?? "");
    if (actual !== expected) {
      problems.push(
        `Pregunta ${q.id}: la salida real no coincide con la respuesta correcta.\n    real:     ${JSON.stringify(actual)}\n    esperada: ${JSON.stringify(expected)}`,
      );
    }
    const others = q.options.filter((o) => o.id !== q.correct && normalizeOutput(o.text) === actual);
    if (others.length > 0) problems.push(`Pregunta ${q.id}: una opción incorrecta coincide con la salida real`);
  }),
);
console.log(`  ${predict.length} snippets ejecutados`);

// 4. Lecciones y ejercicios ----------------------------------------------------
section("Lecciones y ejercicios");
const exerciseIds = new Set<string>();
for (const lesson of lessons) {
  const where = `Lección ${lesson.id}`;
  const mod = modules.find((m) => m.id === lesson.moduleId);
  if (!mod) {
    problems.push(`${where}: módulo inexistente ${lesson.moduleId}`);
    continue;
  }
  if (lesson.id !== `${mod.slug}/${lesson.slug}`) problems.push(`${where}: el id debe ser ${mod.slug}/${lesson.slug}`);
  for (const c of lesson.concepts) if (!conceptIds.has(c)) problems.push(`${where}: concepto inexistente ${c}`);
  let source: string | undefined;
  try {
    source = await readFile(
      path.join(import.meta.dirname, "..", "src", "content", "lessons", mod.slug, lesson.slug, "leccion.mdx"),
      "utf8",
    );
  } catch {
    problems.push(`${where}: falta leccion.mdx`);
  }
  if (source !== undefined) {
    const mdxProblems = await checkLessonMdx(source, {
      questionIds: lesson.questions.map((q) => q.id),
      exerciseIds: lesson.exercises.map((e) => e.id),
    });
    for (const p of mdxProblems) problems.push(`${where}: ${p}`);
  }
  if (!lessonIdsWithContent.has(lesson.id)) problems.push(`${where}: falta su entrada en src/content/lessons/mdx.tsx`);
  for (const v of lesson.videos) {
    if (!/^[\w-]{11}$/.test(v.youtubeId)) problems.push(`${where}: youtubeId inválido ${v.youtubeId}`);
  }
  for (const ex of lesson.exercises) {
    if (exerciseIds.has(ex.id)) problems.push(`Ejercicio duplicado: ${ex.id}`);
    exerciseIds.add(ex.id);
    for (const c of ex.concepts) if (!conceptIds.has(c)) problems.push(`Ejercicio ${ex.id}: concepto inexistente ${c}`);
  }
}
const lessonIds = new Set(lessons.map((l) => l.id));
for (const bug of bugs) {
  if (exerciseIds.has(bug.id)) problems.push(`Bug con id repetido: ${bug.id}`);
  exerciseIds.add(bug.id);
  if (!moduleIds.has(bug.moduleId)) problems.push(`Bug ${bug.id}: módulo inexistente ${bug.moduleId}`);
  if (bug.lessonId && !lessonIds.has(bug.lessonId)) problems.push(`Bug ${bug.id}: lección inexistente ${bug.lessonId}`);
  for (const c of bug.concepts) if (!conceptIds.has(c)) problems.push(`Bug ${bug.id}: concepto inexistente ${c}`);
}
const allExercises = [...lessons.flatMap((l) => l.exercises), ...bugs];
// Vitest solo valida JavaScript puro; los ejercicios con TS/TSX (tests de tipos, React) solo
// existen en el runner propio, que es el mismo que usa el navegador.
const usesTsRunner = (ex: ExerciseDef) =>
  [ex.starter, ex.solution, ex.tests].some((files) => Object.keys(files).some((f) => /\.(?:tsx?|jsx)$/.test(f)));
const results = await runExerciseVariants(
  allExercises.filter((ex) => !usesTsRunner(ex)).flatMap((ex) => [
    { key: `${ex.id}--solucion`, files: ex.solution, tests: ex.tests },
    { key: `${ex.id}--inicial`, files: ex.starter, tests: ex.tests },
  ]),
);
for (const ex of allExercises.filter((e) => !usesTsRunner(e))) {
  if (!results.get(`${ex.id}--solucion`)) problems.push(`Ejercicio ${ex.id}: la solución no pasa los tests`);
  if (results.get(`${ex.id}--inicial`)) problems.push(`Ejercicio ${ex.id}: el código inicial ya pasa los tests`);
}
// El navegador usa otro runner (src/lib/test-runner): debe dar el mismo veredicto que Vitest.
process.on("unhandledRejection", () => {});
for (const ex of allExercises) {
  if (!allPassed(await runWithBrowserRunner({ ...ex.solution, ...ex.tests })))
    problems.push(`Ejercicio ${ex.id}: la solución no pasa en el runner del navegador`);
  if (allPassed(await runWithBrowserRunner({ ...ex.starter, ...ex.tests })))
    problems.push(`Ejercicio ${ex.id}: el código inicial pasa en el runner del navegador`);
}
console.log(`  ${lessons.length} lecciones, ${bugs.length} bugs, ${exerciseIds.size} ejercicios verificados (Vitest y runner del navegador)`);
// Ejemplos de las modalidades TS/TSX (no publicados): protegen las capacidades del runner.
for (const ex of exampleExercises) {
  if (!allPassed(await runWithBrowserRunner({ ...ex.solution, ...ex.tests })))
    problems.push(`Ejemplo ${ex.id}: la solución no pasa en el runner`);
  if (allPassed(await runWithBrowserRunner({ ...ex.starter, ...ex.tests })))
    problems.push(`Ejemplo ${ex.id}: el código inicial pasa en el runner`);
}
console.log(`  ${exampleExercises.length} ejemplos TS/TSX del runner verificados`);

// 4b. Guías de proyecto ---------------------------------------------------------
section("Proyectos");
{
  const allProjects = new Map(modules.flatMap((m) => m.projects.map((p) => [p.id, p] as const)));
  const conceptIds = new Set(modules.flatMap((m) => m.concepts.map((c) => c.id)));
  for (const g of projectGuides) {
    if (!allProjects.has(g.projectId)) problems.push(`Guía ${g.projectId}: el proyecto no existe en el currículo`);
    const total = g.rubric.reduce((n, c) => n + c.points, 0);
    if (total !== 100) problems.push(`Guía ${g.projectId}: la rúbrica suma ${total} puntos, no 100`);
    if (g.passScore <= 0 || g.passScore > 100) problems.push(`Guía ${g.projectId}: passScore fuera de rango`);
    if (new Set(g.rubric.map((c) => c.id)).size !== g.rubric.length)
      problems.push(`Guía ${g.projectId}: hay criterios con el mismo id`);
    for (const c of g.rubric) {
      for (const k of c.concepts)
        if (!conceptIds.has(k)) problems.push(`Guía ${g.projectId}: ${c.id} cita el concepto inexistente ${k}`);
    }
  }
  console.log(`  ${projectGuides.length} guías de proyecto`);
}

// 5. Cobertura de módulos publicados -------------------------------------------
section("Cobertura");
for (const moduleId of publishedModules) {
  const mod = modules.find((m) => m.id === moduleId);
  if (!mod) {
    problems.push(`Módulo publicado inexistente: ${moduleId}`);
    continue;
  }
  const inModule = lessons.filter((l) => l.moduleId === moduleId);
  for (const c of mod.concepts) {
    const lesson = inModule.some((l) => l.concepts.includes(c.id));
    const question = inModule.some((l) => l.questions.some((q) => q.concepts.includes(c.id)));
    const exercise = inModule.some((l) => l.exercises.some((e) => e.concepts.includes(c.id)));
    if (!lesson || !question || !exercise) {
      problems.push(
        `Módulo ${moduleId}: el concepto ${c.id} no está cubierto (lección: ${lesson}, pregunta: ${question}, ejercicio: ${exercise})`,
      );
    }
  }
}
const covered = new Set(lessons.flatMap((l) => l.concepts));
const diagnosed = new Set(diagnosticQuestions.flatMap((q) => q.concepts));
console.log(`  Conceptos con lección: ${covered.size}/${concepts.length}`);
console.log(`  Conceptos evaluados en el diagnóstico: ${diagnosed.size}/${concepts.length}`);
console.log(`  Módulos publicados: ${publishedModules.length}/${modules.length}`);

// 6. Videos (opcional, requiere red) --------------------------------------------
if (process.argv.includes("--videos")) {
  section("Videos (YouTube oEmbed)");
  for (const lesson of lessons) {
    for (const v of lesson.videos) {
      const url = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${v.youtubeId}`)}`;
      const res = await fetch(url);
      if (!res.ok) {
        problems.push(`Video ${v.youtubeId} (${lesson.id}): no disponible (HTTP ${res.status})`);
        continue;
      }
      const data = (await res.json()) as { title: string; author_name: string };
      if (data.title !== v.title || data.author_name !== v.channel) {
        problems.push(`Video ${v.youtubeId}: título/canal no coinciden ("${data.title}" — ${data.author_name})`);
      }
    }
  }
  console.log("  videos comprobados");
}

// Resultado --------------------------------------------------------------------
if (problems.length > 0) {
  // process.stderr.write: algunos ejercicios de React sustituyen console.error en el mismo proceso.
  process.stderr.write(`\n✗ ${problems.length} problema(s):\n\n`);
  for (const p of problems) process.stderr.write(`  - ${p}\n`);
  process.exit(1);
}
console.log("\n✓ Contenido válido");
// El código inicial de algunos ejercicios deja timers vivos a propósito (el bug): se sale explícitamente.
process.exit(0);
