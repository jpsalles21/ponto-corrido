import { notFound } from "next/navigation";
import { getCompetition, getCompetitions } from "@/lib/data-loader";
import { CompetitionDashboard } from "@/components/CompetitionDashboard";

export function generateStaticParams() {
  return getCompetitions().map((c) => ({ id: c.id }));
}

export default async function CompetitionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const competition = getCompetition(id);
  if (!competition) notFound();

  return <CompetitionDashboard competition={competition} />;
}
