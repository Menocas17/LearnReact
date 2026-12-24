import { libSets } from "@/lib/test-runner/ts-lib-files";

// Se genera en la compilación: son archivos del paquete `typescript`, no dependen del usuario.
export function GET() {
  return Response.json(libSets.es2022(), { headers: { "Cache-Control": "public, max-age=86400" } });
}
