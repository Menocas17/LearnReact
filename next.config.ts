import type { NextConfig } from "next";
import createMDX from "@next/mdx";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Las rutas /ts-libs leen los lib.*.d.ts del paquete typescript en tiempo de ejecución.
  outputFileTracingIncludes: { "/ts-libs/*": ["./node_modules/typescript/lib/lib.*.d.ts"] },
  pageExtensions: ["ts", "tsx", "mdx"],
  // PGlite (Postgres en WASM) se usa en desarrollo local; debe quedarse fuera del bundle.
  serverExternalPackages: ["@electric-sql/pglite"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

const withMDX = createMDX({
  options: {
    // Con Turbopack los plugins se pasan por nombre (deben ser serializables).
    remarkPlugins: ["remark-gfm"],
  },
});

export default withMDX(nextConfig);
