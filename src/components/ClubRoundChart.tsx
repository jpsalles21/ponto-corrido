"use client";

import type { ClubRoundExtreme } from "@/lib/types";

interface ClubRoundChartProps {
  roundExtremes: ClubRoundExtreme[];
  selectedRound: number;
  onSelectRound: (round: number) => void;
  accentColor: string;
}

export function ClubRoundChart({
  roundExtremes,
  selectedRound,
  onSelectRound,
  accentColor,
}: ClubRoundChartProps) {
  const valid = roundExtremes.filter((r) => r.snapshots.length > 0);
  if (valid.length === 0) return null;

  const width = 780;
  const height = 225;
  const padL = 34;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const xForRound = (r: number) => padL + ((r - 1) / 37) * plotW;
  const yForPos = (pos: number) => padT + ((pos - 1) / 19) * plotH;

  const bestPoints = valid.map((d) => `${xForRound(d.round)},${yForPos(d.bestPosition)}`);
  const worstPoints = [...valid]
    .reverse()
    .map((d) => `${xForRound(d.round)},${yForPos(d.worstPosition)}`);
  const areaPath = `M ${bestPoints.join(" L ")} L ${worstPoints.join(" L ")} Z`;

  const avgLine = valid
    .map((d, i) => `${i === 0 ? "M" : "L"} ${xForRound(d.round)},${yForPos(d.avgPosition)}`)
    .join(" ");

  const bestLine = valid
    .map((d, i) => `${i === 0 ? "M" : "L"} ${xForRound(d.round)},${yForPos(d.bestPosition)}`)
    .join(" ");

  const worstLine = valid
    .map((d, i) => `${i === 0 ? "M" : "L"} ${xForRound(d.round)},${yForPos(d.worstPosition)}`)
    .join(" ");

  const current = valid.find((d) => d.round === selectedRound);

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-[225px] w-full min-w-[540px] select-none"
        role="img"
        aria-label="Amplitude de posições por rodada"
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

        <path d={areaPath} fill={accentColor} fillOpacity={0.09} />

        <path
          d={bestLine}
          fill="none"
          stroke="#146C43"
          strokeOpacity={0.6}
          strokeWidth={1.2}
          strokeDasharray="3 3"
        />
        <path
          d={worstLine}
          fill="none"
          stroke="#B91C1C"
          strokeOpacity={0.55}
          strokeWidth={1.2}
          strokeDasharray="3 3"
        />

        <path
          d={avgLine}
          fill="none"
          stroke="#141413"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {current && (
          <g>
            <line
              x1={xForRound(current.round)}
              x2={xForRound(current.round)}
              y1={padT}
              y2={height - padB}
              stroke="#141413"
              strokeWidth={1}
              strokeOpacity={0.35}
            />
            <circle
              cx={xForRound(current.round)}
              cy={yForPos(current.bestPosition)}
              r={3.5}
              fill="#146C43"
              stroke="#FFFFFF"
              strokeWidth={1.5}
            />
            <circle
              cx={xForRound(current.round)}
              cy={yForPos(current.worstPosition)}
              r={3.5}
              fill="#B91C1C"
              stroke="#FFFFFF"
              strokeWidth={1.5}
            />
            <circle
              cx={xForRound(current.round)}
              cy={yForPos(current.avgPosition)}
              r={4.5}
              fill="#141413"
              stroke="#FFFFFF"
              strokeWidth={1.75}
            />
          </g>
        )}

        {[1, 5, 10, 15, 19, 23, 28, 33, 38].map((r) => (
          <text
            key={r}
            x={xForRound(r)}
            y={height - 8}
            textAnchor="middle"
            className={
              r === selectedRound
                ? "fill-[#141413] font-mono text-[10px] font-semibold"
                : "fill-[#8A877F] font-mono text-[10px]"
            }
          >
            R{r}
          </text>
        ))}

        {valid.map((d) => {
          const x = xForRound(d.round);
          const colW = plotW / 37;
          return (
            <rect
              key={d.round}
              x={x - colW / 2}
              y={padT}
              width={colW}
              height={plotH}
              fill="transparent"
              className="cursor-pointer"
              onClick={() => onSelectRound(d.round)}
            >
              <title>
                Rodada {d.round}: Melhor {d.bestPosition}º · Média {d.avgPosition.toFixed(1)}º · Pior{" "}
                {d.worstPosition}º
              </title>
            </rect>
          );
        })}
      </svg>
    </div>
  );
}
