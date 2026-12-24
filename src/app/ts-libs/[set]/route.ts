import { libSets } from "@/lib/test-runner/ts-lib-files";

const sets = Object.keys(libSets);

// Se genera en la compilación: son archivos del paquete `typescript`, no dependen del usuario.
export function generateStaticParams() {
  return sets.map((set) => ({ set }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ set: string }> }) {
  const { set } = await params;
  if (!Object.hasOwn(libSets, set)) return new Response("Conjunto de librerías desconocido", { status: 404 });
  return Response.json(libSets[set as keyof typeof libSets](), { headers: { "Cache-Control": "public, max-age=86400" } });
}
