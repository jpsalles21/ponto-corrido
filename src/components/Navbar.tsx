"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Classificação", match: (p: string) => p === "/" },
  { href: "/times", label: "Clubes", match: (p: string) => p.startsWith("/times") },
  { href: "/historico", label: "Ranking Histórico", match: (p: string) => p.startsWith("/historico") },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-[#E6E3DB] bg-[#FAF9F6]/92 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1220px] items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="group flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logos/competitions/serie-a.svg"
            alt="Campeonato Brasileiro Série A"
            className="h-7 w-7 object-contain transition-transform duration-200 group-hover:scale-[1.04]"
          />
          <div className="flex items-baseline gap-2">
            <span className="font-serif text-[19px] font-medium tracking-[-0.02em] text-[#141413]">
              Ponto Corrido
            </span>
            <span className="hidden font-mono text-[11px] text-[#8A877F] sm:inline">
              2006–2026
            </span>
          </div>
        </Link>

        <nav className="flex h-full items-center gap-6">
          {NAV_ITEMS.map((item) => {
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative flex h-full items-center text-[13.5px] font-medium transition-colors duration-150",
                  active ? "text-[#141413]" : "text-[#66645E] hover:text-[#141413]"
                )}
              >
                <span>{item.label}</span>
                {active && (
                  <motion.span
                    layoutId="navbar-editorial-underline"
                    transition={{ type: "spring", stiffness: 500, damping: 40 }}
                    className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#141413]"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 sm:flex">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logos/competitions/cbf.svg"
            alt="CBF"
            className="h-4 w-4 object-contain opacity-90"
          />
          <span className="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#66645E]">
            Séries A & B
          </span>
        </div>
      </div>
    </header>
  );
}
