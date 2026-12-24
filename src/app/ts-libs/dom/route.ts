import { libSets } from "@/lib/test-runner/ts-lib-files";

export function GET() {
  return Response.json(libSets.dom(), { headers: { "Cache-Control": "public, max-age=86400" } });
}
