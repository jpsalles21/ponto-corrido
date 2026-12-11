"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import type { Team } from "@/lib/types";

interface ClubBadgeProps {
  team: Team;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

const IMG_SIZES = {
  xs: "h-4.5 w-4.5",
  sm: "h-5.5 w-5.5",
  md: "h-9 w-9",
  lg: "h-14 w-14",
};

const FALLBACK_SIZES = {
  xs: "h-4.5 w-4.5 text-[8.5px] rounded-sm",
  sm: "h-5.5 w-5.5 text-[9px] rounded-sm",
  md: "h-9 w-9 text-[11px] rounded-md",
  lg: "h-14 w-14 text-[14px] rounded-lg",
};

export function ClubBadge({ team, size = "sm", className }: ClubBadgeProps) {
  const [imgError, setImgError] = useState(false);

  if (team.logo && !imgError) {
    return (
      <span
        className={cn(
          "inline-flex shrink-0 items-center justify-center",
          IMG_SIZES[size],
          className
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={team.logo}
          alt={`Escudo do ${team.name}`}
          onError={() => setImgError(true)}
          className="h-full w-full object-contain"
          loading="lazy"
          decoding="async"
        />
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center font-mono font-semibold tracking-tight text-white",
        FALLBACK_SIZES[size],
        className
      )}
      style={{ backgroundColor: team.color }}
      aria-hidden="true"
    >
      {team.code}
    </span>
  );
}
