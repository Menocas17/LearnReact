"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type Item = { href: string; label: string; match: string[]; icon: ReactNode };

const iconProps = {
  width: 22,
  height: 22,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

export const navItems: Item[] = [
  {
    href: "/",
    label: "Inicio",
    match: [],
    icon: (
      <svg {...iconProps}>
        <path d="M3 11.5 12 4l9 7.5" />
        <path d="M5 10v10h14V10" />
      </svg>
    ),
  },
  {
    href: "/diagnostico",
    label: "Diagnóstico",
    match: ["/diagnostico"],
    icon: (
      <svg {...iconProps}>
        <rect x="5" y="4" width="14" height="17" rx="2" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    ),
  },
  {
    href: "/mapa",
    label: "Mapa",
    match: ["/mapa", "/modulos"],
    icon: (
      <svg {...iconProps}>
        <path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2z" />
        <path d="M9 4v14M15 6v14" />
      </svg>
    ),
  },
  {
    href: "/bugs",
    label: "Bugs",
    match: ["/bugs"],
    icon: (
      <svg {...iconProps}>
        <path d="M8 2l1.9 1.9M16 2l-1.9 1.9M9 7.1V6a3 3 0 0 1 6 0v1.1" />
        <path d="M12 20a6 6 0 0 1-6-6v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2a6 6 0 0 1-6 6zM12 20v-9M6 13H2M22 13h-4M6 17l-3 2M18 17l3 2" />
      </svg>
    ),
  },
  {
    href: "/progreso",
    label: "Progreso",
    match: ["/progreso"],
    icon: (
      <svg {...iconProps}>
        <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
      </svg>
    ),
  },
];

function isActive(item: Item, pathname: string) {
  if (item.href === "/") return pathname === "/";
  return [item.href, ...item.match].some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/** Enlaces de navegación. `pathname` vacío = sin enlace activo (fallback del Suspense). */
export function NavLinks({ variant, pathname }: { variant: "top" | "bottom"; pathname: string }) {
  if (variant === "top") {
    return (
      <ul className="flex items-center gap-1">
        {navItems.map((item) => {
          const active = isActive(item, pathname);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-md px-3 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-primary hover:bg-subtle hover:text-foreground",
                  active ? "bg-subtle font-medium text-foreground" : "text-muted",
                )}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    );
  }
  return (
    <ul className="mx-auto grid max-w-lg grid-cols-5">
      {navItems.map((item) => {
        const active = isActive(item, pathname);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-md text-[11px] transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary",
                active ? "font-medium text-primary" : "text-muted active:text-foreground",
              )}
            >
              {item.icon}
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function Nav({ variant }: { variant: "top" | "bottom" }) {
  return <NavLinks variant={variant} pathname={usePathname()} />;
}
