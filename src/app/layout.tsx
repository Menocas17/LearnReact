import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import { Nav, NavLinks } from "@/components/nav";
import { ThemeToggle } from "@/components/theme-toggle";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "LearnReact",
  description: "De los fundamentos de JavaScript a React avanzado, sin vacíos.",
  applicationName: "LearnReact",
  openGraph: {
    title: "LearnReact",
    description: "De los fundamentos de JavaScript a React avanzado, sin vacíos.",
    siteName: "LearnReact",
    locale: "es_ES",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbfbfa" },
    { media: "(prefers-color-scheme: dark)", color: "#121211" },
  ],
};

// Aplica el tema guardado antes del primer pintado (evita el parpadeo).
const themeScript = `try{var t=localStorage.getItem("theme");var d=t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);var c=document.documentElement.classList;c.add(d?"dark":"light")}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" suppressHydrationWarning data-scroll-behavior="smooth" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        <a
          href="#contenido"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:text-primary-foreground"
        >
          Saltar al contenido
        </a>

        <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-6 px-4">
            <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
              <span
                aria-hidden
                className="grid size-7 place-items-center rounded-md bg-primary font-mono text-xs text-primary-foreground"
              >
                {"</>"}
              </span>
              LearnReact
            </Link>
            <div className="flex items-center gap-2">
              <nav aria-label="Principal" className="hidden md:block">
                <Suspense fallback={<NavLinks variant="top" pathname="" />}>
                  <Nav variant="top" />
                </Suspense>
              </nav>
              <ThemeToggle />
            </div>
          </div>
        </header>

        <main id="contenido" className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 pb-28 sm:py-8 md:pb-10">
          {children}
        </main>

        <footer className="mx-auto hidden w-full max-w-5xl px-4 pb-8 text-xs text-muted md:block">
          <p>
            Los videos de las lecciones son de terceros (YouTube).{" "}
            <a
              href="https://github.com/Menocas17/LearnReact"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-2 hover:text-foreground"
            >
              Código en GitHub
            </a>
          </p>
        </footer>

        {/* En móvil la navegación va abajo, al alcance del pulgar. */}
        <nav
          aria-label="Principal (móvil)"
          className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
        >
          <Suspense fallback={<NavLinks variant="bottom" pathname="" />}>
            <Nav variant="bottom" />
          </Suspense>
        </nav>
      </body>
    </html>
  );
}
