import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import { Nav, NavLinks } from "@/components/nav";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "LearnReact",
  description: "De los fundamentos de JavaScript a React avanzado, sin vacíos.",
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


export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" data-scroll-behavior="smooth" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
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
            <nav aria-label="Principal" className="hidden md:block">
              <Suspense fallback={<NavLinks variant="top" pathname="" />}>
                <Nav variant="top" />
              </Suspense>
            </nav>
          </div>
        </header>

        <main id="contenido" className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 pb-28 sm:py-8 md:pb-10">
          {children}
        </main>

        <footer className="mx-auto w-full max-w-5xl px-4 pb-24 text-xs text-muted md:pb-6">
          <nav aria-label="Información legal" className="flex gap-4">
            <Link href="/privacidad" className="underline underline-offset-4">
              Privacidad
            </Link>
            <Link href="/cuenta" className="underline underline-offset-4">
              Mi cuenta
            </Link>
          </nav>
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
