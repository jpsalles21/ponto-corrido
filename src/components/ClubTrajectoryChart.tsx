"use client";

import type { ClubSeasonSummary } from "@/lib/types";

interface ClubTrajectoryChartProps {
  seasons: ClubSeasonSummary[];
  selectedYears: number[];
  palette: string[];
}

export function ClubTrajectoryChart({
  seasons,
  selectedYears,
  palette,
}: ClubTrajectoryChartProps) {
  const chosen = selectedYears
    .map((y, idx) => ({
      summary: seasons.find((s) => s.year === y),
      color: palette[idx % palette.length],
    }))
    .filter((item): item is { summary: ClubSeasonSummary; color: string } => Boolean(item.summary));

  if (chosen.length === 0) {
    return (
      <div className="flex h-[200px] items-center justify-center text-[13px] text-[#8A877F]">
        Selecione ao menos uma temporada acima para comparar a evolução.
      </div>
    );
  }

  const width = 760;
  const height = 220;
  const padL = 34;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const xForRound = (r: number) => padL + ((r - 1) / 37) * plotW;
  const yForPos = (pos: number) => padT + ((pos - 1) / 19) * plotH;

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-[220px] w-full min-w-[540px] select-none"
        role="img"
        aria-label="Trajetória de posições por temporada"
      >
        {[1, 4, 10, 17, 20].map((pos) => {
          const y = yForPos(pos);
          const isG4 = pos === 4;
          const isZ4 = pos === 17;
          return (
            <g key={pos}>
              <line
                x1={padL}
                x2={width - padR}
                y1={y}
                y2={y}
                stroke={isG4 ? "#146C43" : isZ4 ? "#B91C1C" : "#E6E3DB"}
                strokeOpacity={isG4 || isZ4 ? 0.35 : 0.9}
                strokeDasharray={isG4 || isZ4 ? "3 3" : undefined}
                strokeWidth={1}
              />
              <text
                x={padL - 8}
                y={y + 3.5}
                textAnchor="end"
                className="fill-[#8A877F] font-mono text-[10px]"
              >
                {pos}º
              </text>
            </g>
          );
        })}

        {chosen.map(({ summary, color }) => {
          const path = summary.roundPositions
            .map((pos, idx) => `${idx === 0 ? "M" : "L"} ${xForRound(idx + 1)},${yForPos(pos)}`)
            .join(" ");
          const lastPos = summary.roundPositions[summary.roundPositions.length - 1];
          return (
            <g key={summary.year}>
              <path
                d={path}
                fill="none"
                stroke={color}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle
                cx={xForRound(summary.roundPositions.length)}
                cy={yForPos(lastPos)}
                r={3.5}
                fill={color}
                stroke="#FFFFFF"
                strokeWidth={1.5}
              />
            </g>
          );
        })}

        {[1, 5, 10, 15, 19, 23, 28, 33, 38].map((r) => (
          <text
            key={r}
            x={xForRound(r)}
            y={height - 8}
            textAnchor="middle"
            className="fill-[#8A877F] font-mono text-[10px]"
          >
            R{r}
          </text>
        ))}
      </svg>
    </div>
  );
}
