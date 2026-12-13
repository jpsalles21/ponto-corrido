"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart3,
  Gamepad2,
  GitCompareArrows,
  Menu,
  Search,
  Shield,
  Sparkles,
  Table2,
  Users,
  X,
} from "lucide-react";
import { TEAMS, TEAMS_BY_ID } from "@/lib/data-loader";
import { PLAYERS, PLAYERS_BY_ID } from "@/lib/players-data";
import { cn } from "@/lib/utils";
import { ClubBadge } from "./ClubBadge";
import { ThemeToggle } from "./ThemeToggle";

const QUICK_CLUBS = [
  "gremio",
  "flamengo",
  "palmeiras",
  "internacional",
  "corinthians",
  "sao-paulo",
];

function getRouteContext(pathname: string): { section: string; title: string } {
  if (pathname === "/") return { section: "Explorar", title: "Classificação" };
  if (pathname.startsWith("/e-se")) return { section: "Explorar", title: "E Se? (Simulador)" };
  if (pathname.startsWith("/comparar")) return { section: "Explorar", title: "Comparar Tabelas" };
  if (pathname.startsWith("/historico")) return { section: "Explorar", title: "Ranking Histórico" };
  if (pathname.startsWith("/campeonatos/serie-a/")) {
    const year = pathname.split("/")[3];
    return { section: "Série A", title: `Raio-X ${year}` };
  }
  if (pathname.startsWith("/campeonatos/serie-b/")) {
    const year = pathname.split("/")[3];
    return { section: "Série B", title: `Raio-X ${year}` };
  }
  if (pathname === "/campeonatos/serie-a") {
    return { section: "Campeonatos", title: "Série A (2006–2026)" };
  }
  if (pathname === "/campeonatos/serie-b") {
    return { section: "Campeonatos", title: "Série B (2006–2026)" };
  }
  if (pathname.startsWith("/times/")) {
    const id = pathname.split("/")[2];
    const team = TEAMS_BY_ID[id];
    return { section: "Clubes", title: team?.name ?? "Clube" };
  }
  if (pathname.startsWith("/jogadores/")) {
    const id = pathname.split("/")[2];
    const player = PLAYERS_BY_ID[id];
    return { section: "Jogadores", title: player?.name ?? "Jogador" };
  }
  if (pathname === "/jogadores") return { section: "Explorar", title: "Jogadores & Artilharia" };
  if (pathname.startsWith("/minijogos")) return { section: "Explorar", title: "Minijogos (18)" };
  if (pathname === "/times") return { section: "Clubes", title: "Todos os Clubes" };
  return { section: "Ponto Corrido", title: "Brasileirão" };
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  const context = useMemo(() => getRouteContext(pathname), [pathname]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return TEAMS.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.shortName.toLowerCase().includes(q) ||
        t.code.toLowerCase().includes(q) ||
        t.state.toLowerCase().includes(q)
    ).slice(0, 5);
  }, [searchQuery]);

  const playerSearchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return PLAYERS.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.fullName.toLowerCase().includes(q)
    ).slice(0, 5);
  }, [searchQuery]);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false);
    setSearchQuery("");
    setSearchFocused(false);
  }, [pathname]);

  // Cmd+K / Ctrl+K shortcut focuses sidebar search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setMobileOpen(true);
        requestAnimationFrame(() => searchRef.current?.focus());
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Click outside search dropdown closes it
  useEffect(() => {
    if (!searchFocused) return;
    const handleDown = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener("mousedown", handleDown);
    return () => document.removeEventListener("mousedown", handleDown);
  }, [searchFocused]);

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#F4F2EC]">
      {/* Brand */}
      <div className="flex h-15 items-center justify-between border-b border-[#E6E3DB] px-4">
        <Link href="/" className="group flex items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logos/competitions/serie-a.svg"
            alt="Ponto Corrido"
            className="h-7 w-7 object-contain transition-transform duration-200 group-hover:scale-[1.04]"
          />
          <div className="leading-none">
            <span className="font-serif block text-[19px] font-medium tracking-[-0.02em] text-[#141413]">
              Ponto Corrido
            </span>
            <span className="font-mono mt-0.5 block text-[10px] uppercase tracking-[0.08em] text-[#8A877F]">
              2006 – 2026
            </span>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Fechar menu"
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[#66645E] hover:bg-[#E6E3DB]/60 lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Live Club Search */}
      <div ref={searchBoxRef} className="relative border-b border-[#E6E3DB] p-3">
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#8A877F]" />
          <input
            ref={searchRef}
            type="text"
            value={searchQuery}
            onFocus={() => setSearchFocused(true)}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && searchResults.length > 0) {
                router.push(`/times/${searchResults[0].id}`);
              } else if (e.key === "Enter" && playerSearchResults.length > 0) {
                router.push(`/jogadores/${playerSearchResults[0].id}`);
              } else if (e.key === "Escape") {
                setSearchFocused(false);
                searchRef.current?.blur();
              }
            }}
            placeholder="Buscar clube ou jogador..."
            className="h-8.5 w-full rounded-md border border-[#E2DFD6] bg-white pl-8 pr-11 text-[12.5px] text-[#141413] placeholder:text-[#9A978F] outline-none transition-colors focus:border-[#141413]"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Limpar busca"
              className="absolute right-2.5 cursor-pointer text-[#8A877F] hover:text-[#141413]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            <kbd className="pointer-events-none absolute right-2 rounded border border-[#E6E3DB] bg-[#F7F6F2] px-1.5 py-0.5 font-mono text-[9.5px] text-[#8A877F]">
              ⌘K
            </kbd>
          )}
        </div>

        {/* Instant Search Popover */}
        <AnimatePresence>
          {searchFocused && searchQuery.trim().length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.12 }}
              className="absolute left-3 right-3 top-[52px] z-50 overflow-hidden rounded-lg border border-[#DDD9CE] bg-white shadow-[0_12px_28px_rgba(20,20,19,0.14)]"
            >
              {searchResults.length === 0 && playerSearchResults.length === 0 ? (
                <div className="px-3 py-4 text-center text-[12px] text-[#8A877F]">
                  Nenhum resultado encontrado
                </div>
              ) : (
                <div className="max-h-72 overflow-y-auto divide-y divide-[#EFECE5]">
                  {searchResults.map((team) => (
                    <Link
                      key={team.id}
                      href={`/times/${team.id}`}
                      className="flex items-center justify-between px-3 py-2 text-[12.5px] transition-colors hover:bg-[#F7F6F2]"
                    >
                      <span className="flex min-w-0 items-center gap-2 font-medium text-[#141413]">
                        <ClubBadge team={team} size="xs" />
                        <span className="truncate">{team.name}</span>
                      </span>
                      <span className="font-mono text-[10.5px] text-[#8A877F]">{team.state}</span>
                    </Link>
                  ))}
                  {playerSearchResults.map((p) => (
                    <Link
                      key={p.id}
                      href={`/jogadores/${p.id}`}
                      className="flex items-center justify-between px-3 py-2 text-[12.5px] transition-colors hover:bg-[#F7F6F2]"
                    >
                      <span className="flex min-w-0 items-center gap-2 font-medium text-[#141413]">
                        <span className="font-mono rounded bg-[#F2F0EA] px-1 py-0.5 text-[9px] text-[#66645E]">
                          {p.position}
                        </span>
                        <span className="truncate">{p.name}</span>
                      </span>
                      <span className="font-mono text-[10.5px] text-[#8A877F]">{p.goals}G</span>
                    </Link>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Navigation Sections */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {/* Explorar */}
        <div>
          <p className="font-mono mb-1.5 px-2.5 text-[10px] font-medium uppercase tracking-[0.09em] text-[#8A877F]">
            Explorar
          </p>
          <div className="space-y-0.5">
            {[
              { href: "/", label: "Classificação", icon: Table2, active: pathname === "/" },
              {
                href: "/e-se",
                label: "E Se? (Simulador)",
                icon: Sparkles,
                active: pathname.startsWith("/e-se"),
              },
              {
                href: "/comparar",
                label: "Comparar Tabelas",
                icon: GitCompareArrows,
                active: pathname.startsWith("/comparar"),
              },
              {
                href: "/historico",
                label: "Ranking Histórico",
                icon: BarChart3,
                active: pathname.startsWith("/historico"),
              },
              {
                href: "/jogadores",
                label: "Jogadores & Artilharia",
                icon: Users,
                active: pathname.startsWith("/jogadores"),
              },
              {
                href: "/minijogos",
                label: "Minijogos (18)",
                icon: Gamepad2,
                active: pathname.startsWith("/minijogos"),
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors",
                    item.active
                      ? "bg-[#141413] text-[#FAF9F6]"
                      : "text-[#4A4843] hover:bg-[#EAE7DF] hover:text-[#141413]"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0 opacity-85" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Campeonatos */}
        <div>
          <p className="font-mono mb-1.5 px-2.5 text-[10px] font-medium uppercase tracking-[0.09em] text-[#8A877F]">
            Campeonatos
          </p>
          <div className="space-y-0.5">
            {[
              {
                href: "/campeonatos/serie-a",
                label: "Brasileirão Série A",
                logo: "/logos/competitions/serie-a.svg",
                active: pathname.startsWith("/campeonatos/serie-a"),
              },
              {
                href: "/campeonatos/serie-b",
                label: "Brasileirão Série B",
                logo: "/logos/competitions/serie-b.svg",
                active: pathname.startsWith("/campeonatos/serie-b"),
              },
            ].map((comp) => (
              <Link
                key={comp.href}
                href={comp.href}
                className={cn(
                  "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors",
                  comp.active
                    ? "bg-[#141413] text-[#FAF9F6]"
                    : "text-[#4A4843] hover:bg-[#EAE7DF] hover:text-[#141413]"
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={comp.logo} alt="" className="h-4 w-4 shrink-0 object-contain" />
                <span>{comp.label}</span>
              </Link>
            ))}
          </div>
        </div>

        {/* Clubes */}
        <div>
          <p className="font-mono mb-1.5 px-2.5 text-[10px] font-medium uppercase tracking-[0.09em] text-[#8A877F]">
            Clubes
          </p>
          <Link
            href="/times"
            className={cn(
              "flex items-center justify-between rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors",
              pathname === "/times"
                ? "bg-[#141413] text-[#FAF9F6]"
                : "text-[#4A4843] hover:bg-[#EAE7DF] hover:text-[#141413]"
            )}
          >
            <span className="flex items-center gap-2.5">
              <Shield className="h-4 w-4 shrink-0 opacity-85" />
              Todos os Clubes
            </span>
            <span
              className={cn(
                "font-mono text-[10.5px]",
                pathname === "/times" ? "text-[#FAF9F6]/70" : "text-[#8A877F]"
              )}
            >
              {TEAMS.length}
            </span>
          </Link>

          <div className="mt-2 grid grid-cols-2 gap-1 px-1">
            {QUICK_CLUBS.map((id) => {
              const t = TEAMS_BY_ID[id];
              if (!t) return null;
              const active = pathname === `/times/${id}`;
              return (
                <Link
                  key={id}
                  href={`/times/${id}`}
                  className={cn(
                    "flex items-center gap-1.5 rounded-[5px] px-2 py-1.5 text-[12px] transition-colors",
                    active
                      ? "bg-[#141413] font-medium text-[#FAF9F6]"
                      : "text-[#4A4843] hover:bg-[#EAE7DF] hover:text-[#141413]"
                  )}
                >
                  <ClubBadge team={t} size="xs" />
                  <span className="truncate">{t.shortName}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-[#E6E3DB] px-4 py-3">
        <div className="flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logos/competitions/cbf.svg"
            alt="CBF"
            className="h-4 w-4 object-contain opacity-85"
          />
          <span className="font-mono text-[10.5px] text-[#66645E]">Séries A & B</span>
        </div>
        <span className="font-mono text-[10px] text-[#9A978F]">42 edições</span>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#FAF9F6] text-[#141413]">
      {/* Desktop Persistent Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[256px] border-r border-[#E6E3DB] lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-[#141413]/40 backdrop-blur-[2px]"
            />
            <motion.aside
              initial={{ x: -272 }}
              animate={{ x: 0 }}
              exit={{ x: -272 }}
              transition={{ type: "spring", stiffness: 420, damping: 38 }}
              className="fixed inset-y-0 left-0 z-10 w-[268px] border-r border-[#E6E3DB] shadow-2xl"
            >
              {sidebarContent}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col overflow-x-clip lg:pl-[256px]">
        {/* Refined Editorial Top Header */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-2 border-b border-[#E6E3DB] bg-[#FAF9F6]/90 px-3 backdrop-blur-md sm:h-15 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Abrir menu"
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[#E6E3DB] bg-white text-[#141413] hover:border-[#141413] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="flex min-w-0 items-center gap-1.5 text-[12.5px] sm:gap-2 sm:text-[13px]">
              <span className="font-mono hidden shrink-0 text-[11px] uppercase tracking-[0.08em] text-[#8A877F] sm:inline">
                {context.section}
              </span>
              <span className="hidden text-[#C7C3B8] sm:inline">/</span>
              <span className="truncate font-medium text-[#141413]">{context.title}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/comparar"
              className={cn(
                "hidden items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[12px] font-medium transition-colors sm:inline-flex",
                pathname.startsWith("/comparar")
                  ? "border-[#141413] bg-[#141413] text-[#FAF9F6]"
                  : "border-[#E6E3DB] bg-white text-[#141413] hover:border-[#141413]"
              )}
            >
              <GitCompareArrows className="h-3.5 w-3.5" />
              Comparar tabelas
            </Link>

            <div className="hidden items-center gap-1 rounded-md border border-[#E6E3DB] bg-white p-0.5 md:flex">
              <Link
                href="/campeonatos/serie-a"
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-[4px] px-2 py-1 text-[11.5px] font-medium transition-colors",
                  pathname.startsWith("/campeonatos/serie-a")
                    ? "bg-[#141413] text-[#FAF9F6]"
                    : "text-[#66645E] hover:bg-[#F2F0EA] hover:text-[#141413]"
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/logos/competitions/serie-a.svg" alt="" className="h-3.5 w-3.5 object-contain" />
                Série A
              </Link>
              <Link
                href="/campeonatos/serie-b"
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-[4px] px-2 py-1 text-[11.5px] font-medium transition-colors",
                  pathname.startsWith("/campeonatos/serie-b")
                    ? "bg-[#141413] text-[#FAF9F6]"
                    : "text-[#66645E] hover:bg-[#F2F0EA] hover:text-[#141413]"
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/logos/competitions/serie-b.svg" alt="" className="h-3.5 w-3.5 object-contain" />
                Série B
              </Link>
            </div>

            <ThemeToggle />
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1240px] flex-1 px-3 pb-16 pt-4 sm:px-6 sm:pb-24 sm:pt-7 lg:px-10">
          {children}
        </main>
      </div>
    </div>
  );
}
