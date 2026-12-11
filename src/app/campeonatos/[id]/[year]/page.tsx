import { notFound } from "next/navigation";
import { getAvailableYears, getCompetition, getCompetitions } from "@/lib/data-loader";
import { SeasonDetailDashboard } from "@/components/SeasonDetailDashboard";

export function generateStaticParams() {
  const params: { id: string; year: string }[] = [];
  for (const c of getCompetitions()) {
    for (const y of getAvailableYears(c.id)) {
      params.push({ id: c.id, year: String(y) });
    }
  }
  return params;
}

export default async function SeasonDetailPage({
  params,
}: {
  params: Promise<{ id: string; year: string }>;
}) {
  const { id, year } = await params;
  const competition = getCompetition(id);
  const yearNum = Number(year);
  if (!competition || Number.isNaN(yearNum)) notFound();
  if (!getAvailableYears(id).includes(yearNum)) notFound();

  return <SeasonDetailDashboard competition={competition} year={yearNum} />;
}
