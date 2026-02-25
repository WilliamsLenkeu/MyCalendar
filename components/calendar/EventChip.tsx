"use client";

import type { EventData } from "@/lib/types";

interface Props {
  event: EventData;
  onClick?: (event: EventData) => void;
}

export function EventChip({ event, onClick }: Props) {
  const color = event.calendar?.color ?? "var(--md-sys-color-primary)";
  const startTime = new Date(event.startDateTime).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

  return (
    <div
      className="flex cursor-pointer items-center gap-1.5 truncate rounded-md px-1.5 py-[3px] text-[11px] transition-all hover:shadow-sm"
      style={{ backgroundColor: `${color}18`, color }}
      onClick={(e) => { e.stopPropagation(); onClick?.(event); }}
    >
      <span className="inline-block h-[7px] w-[7px] shrink-0 rounded-full" style={{ backgroundColor: color, boxShadow: `0 0 0 1.5px white, 0 0 0 2.5px ${color}` }} />
      <span className="truncate font-medium">{startTime} {event.title}</span>
    </div>
  );
}
