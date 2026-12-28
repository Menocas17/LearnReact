import type { NextConfig } from "next";
import createMDX from "@next/mdx";

const isProd = process.env.NODE_ENV === "production";

// CSP estática (el esquema con nonce obligaría a renderizar todo de forma dinámica y
// choca con Cache Components), por eso 'unsafe-inline'. En producción se aplica (enforcing);
// en desarrollo va en Report-Only porque Next dev necesita 'unsafe-eval' y websockets de HMR.
// Ver docs/seguridad.md.
const csp = [
  "default-src 'self'",
  // blob: es necesario: el runner de tests (iframe con origen opaco) crea un Worker desde un blob e importa módulos blob: (ver docs/seguridad.md).
  `script-src 'self' 'unsafe-inline' blob:${isProd ? "" : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://i.ytimg.com https://avatars.githubusercontent.com",
  "font-src 'self' data:",
  // En desarrollo, HMR de Next usa websockets al mismo host.
  `connect-src 'self'${isProd ? "" : " ws: wss:"}`,
  "worker-src 'self' blob:",
  "frame-src https://www.youtube-nocookie.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const securityHeaders = [
  { key: isProd ? "Content-Security-Policy" : "Content-Security-Policy-Report-Only", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  ...(isProd ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }] : []),
];

const nextConfig: NextConfig = {
  // Permite un build de producción aislado del de desarrollo (e2e/csp.spec.ts).
  distDir: process.env.NEXT_DIST_DIR || ".next",
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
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
