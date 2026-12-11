import { Suspense } from "react";
import { StandingsExplorer } from "@/components/StandingsExplorer";

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-64 items-center justify-center text-[13px] text-[#6E6E73]">
          Carregando classificação...
        </div>
      }
    >
      <StandingsExplorer />
    </Suspense>
  );
}
