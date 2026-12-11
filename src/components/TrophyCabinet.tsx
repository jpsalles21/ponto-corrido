"use client";

import { useMemo } from "react";
import { getClubTrophies } from "@/lib/data-loader";
import { cn } from "@/lib/utils";

interface TrophyCabinetProps {
  teamId: string;
  teamName: string;
}

function formatTrophyYears(years: number[]): string {
  const counts = new Map<number, number>();
  for (const y of years) {
    counts.set(y, (counts.get(y) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([y, c]) => (c > 1 ? `${y} (${c}×)` : String(y)))
    .join(", ");
}

export function TrophyCabinet({ teamId, teamName }: TrophyCabinetProps) {
  const entries = useMemo(() => getClubTrophies(teamId), [teamId]);
  const totalCount = useMemo(
    () => entries.reduce((sum, e) => sum + e.count, 0),
    [entries]
  );

  if (entries.length === 0) return null;

  return (
    <section className="space-y-3.5 border-b border-[#E6E3DB] pb-7">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-3">
          <h2 className="font-serif text-[23px] font-medium tracking-[-0.02em] text-[#141413]">
            Sala de Troféus
          </h2>
          <span className="font-mono text-[10.5px] uppercase tracking-[0.07em] text-[#8A877F]">
            Nacionais & Internacionais
          </span>
        </div>

        <span className="font-mono tabular-nums text-[12px] font-medium text-[#66645E]">
          {totalCount} {totalCount === 1 ? "título" : "títulos"}
        </span>
      </div>

      {/* Compact Horizontal Trophy Cards — no empty grey holes */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {entries.map(({ trophy, years, count }) => {
          const isMajor = trophy.tier <= 6;
          return (
            <div
              key={trophy.id}
              className="group flex items-center gap-3.5 rounded-lg border border-[#E6E3DB] bg-white px-3.5 py-3 transition-colors duration-150 hover:border-[#C7C3B8] hover:bg-[#FAF9F6]"
            >
              {/* Trophy Image */}
              <div className="flex h-12 w-10 shrink-0 items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={trophy.image}
                  alt={`Taça ${trophy.name} — ${teamName}`}
                  className="max-h-12 max-w-10 object-contain drop-shadow-[0_2px_4px_rgba(20,20,19,0.14)] transition-transform duration-200 group-hover:scale-[1.06]"
                  loading="lazy"
                  decoding="async"
                />
              </div>

              {/* Info */}
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="truncate text-[13.5px] font-semibold leading-tight text-[#141413]">
                    {trophy.name}
                  </h3>
                  <span
                    className={cn(
                      "font-mono tabular-nums shrink-0 rounded-[4px] px-1.5 py-0.5 text-[11.5px] font-bold leading-none",
                      isMajor
                        ? "bg-[#FEF3C7] text-[#92400E]"
                        : "bg-[#F2F0EA] text-[#141413]"
                    )}
                  >
                    ×{count}
                  </span>
                </div>
                <p className="font-mono tabular-nums mt-1 text-[11px] leading-snug text-[#66645E]">
                  {formatTrophyYears(years)}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
