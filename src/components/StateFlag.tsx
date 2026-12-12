import { cn } from "@/lib/utils";

interface StateFlagProps {
  state: string;
  showCode?: boolean;
  size?: "xs" | "sm" | "md";
  className?: string;
}

const FLAG_SIZES = {
  xs: "h-3 w-4.5",
  sm: "h-3.5 w-5",
  md: "h-4 w-6",
};

export function StateFlag({
  state,
  showCode = true,
  size = "sm",
  className,
}: StateFlagProps) {
  const uf = state.toUpperCase();
  return (
    <span
      title={uf}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-[4px] border border-[#E6E3DB] bg-[#FAF9F6] px-1.5 py-0.5 align-middle",
        className
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/logos/states/${uf}.png`}
        alt={`Bandeira ${uf}`}
        className={cn("rounded-[2px] object-cover shadow-[0_0_0_0.5px_rgba(0,0,0,0.12)]", FLAG_SIZES[size])}
        loading="lazy"
        decoding="async"
      />
      {showCode && (
        <span className="font-mono text-[11px] font-medium leading-none text-[#66645E]">
          {uf}
        </span>
      )}
    </span>
  );
}
