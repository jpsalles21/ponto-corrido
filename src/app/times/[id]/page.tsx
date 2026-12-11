import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getTeam, TEAMS } from "@/lib/data-loader";
import { ClubDashboard } from "@/components/ClubDashboard";

export function generateStaticParams() {
  return TEAMS.map((t) => ({ id: t.id }));
}

export default async function ClubPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const team = getTeam(id);
  if (!team) notFound();

  return (
    <Suspense
      fallback={
        <div className="flex h-64 items-center justify-center text-[13px] text-[#66645E]">
          Carregando dados do clube...
        </div>
      }
    >
      <ClubDashboard team={team} />
    </Suspense>
  );
}
