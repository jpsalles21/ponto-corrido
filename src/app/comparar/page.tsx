import { Suspense } from "react";
import { TableComparator } from "@/components/TableComparator";

export default function ComparePage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-64 items-center justify-center text-[13px] text-[#66645E]">
          Carregando comparador...
        </div>
      }
    >
      <TableComparator />
    </Suspense>
  );
}
