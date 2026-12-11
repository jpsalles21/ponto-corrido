import type { ClinchInfo, ExternalQualifier } from "@/lib/types";
import { cn } from "@/lib/utils";

interface ClinchBadgeProps {
  clinch: ClinchInfo;
  compact?: boolean;
}

const STYLES: Record<ClinchInfo["type"], { label: string; className: string }> = {
  champion: {
    label: "Campeão",
    className: "bg-[#FEF3C7] text-[#92400E]",
  },
  promoted: {
    label: "Acesso",
    className: "bg-[#146C43]/12 text-[#0F5132]",
  },
  relegated: {
    label: "Rebaixado",
    className: "bg-[#FEE2E2] text-[#991B1B]",
  },
};

export function ClinchBadge({ clinch, compact = false }: ClinchBadgeProps) {
  const cfg = STYLES[clinch.type];

  return (
    <span className="group/clinch relative inline-flex shrink-0 items-center">
      <span
        className={cn(
          "font-mono tabular-nums inline-flex cursor-default items-center rounded-[3px] px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.04em]",
          cfg.className
        )}
      >
        {compact ? `R${clinch.round}` : cfg.label}
      </span>

      <span
        role="tooltip"
        className="pointer-events-none invisible absolute left-full top-1/2 z-50 ml-2 w-max max-w-[260px] -translate-x-1 -translate-y-1/2 rounded-md bg-[#141413] px-2.5 py-1.5 font-sans text-[11px] font-normal normal-case tracking-normal text-[#FAF9F6] opacity-0 shadow-[0_6px_20px_rgba(20,20,19,0.22)] transition-all duration-150 group-hover/clinch:visible group-hover/clinch:translate-x-0 group-hover/clinch:opacity-100"
      >
        {clinch.note}
        <span className="absolute right-full top-1/2 -translate-y-1/2 border-4 border-transparent border-r-[#141413]" />
      </span>
    </span>
  );
}

const COMP_SHORT: Record<string, string> = {
  "Copa do Brasil": "CdB",
  Libertadores: "Lib",
  "Sul-Americana": "Sula",
};

export function ExternalQualifierBadge({ qualifier }: { qualifier: ExternalQualifier }) {
  const short = COMP_SHORT[qualifier.competition] ?? qualifier.competition;
  return (
    <span className="group/ext relative inline-flex shrink-0 items-center">
      <span className="font-mono inline-flex cursor-default items-center rounded-[3px] bg-[#146C43]/12 px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.04em] text-[#0F5132]">
        via {short}
      </span>
      <span
        role="tooltip"
        className="pointer-events-none invisible absolute left-full top-1/2 z-50 ml-2 w-max max-w-[270px] -translate-x-1 -translate-y-1/2 rounded-md bg-[#141413] px-2.5 py-1.5 font-sans text-[11px] font-normal normal-case tracking-normal text-[#FAF9F6] opacity-0 shadow-[0_6px_20px_rgba(20,20,19,0.22)] transition-all duration-150 group-hover/ext:visible group-hover/ext:translate-x-0 group-hover/ext:opacity-100"
      >
        {qualifier.reason} · vaga na Libertadores a partir da {qualifier.fromRound}ª rodada
        <span className="absolute right-full top-1/2 -translate-y-1/2 border-4 border-transparent border-r-[#141413]" />
      </span>
    </span>
  );
}
