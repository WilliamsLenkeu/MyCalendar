"use client";

import type { EventData } from "@/lib/types";
import { getDayNameShort, isToday } from "@/lib/date-utils";
import { TimeGrid } from "./TimeGrid";

interface Props {
  date: Date;
  events: EventData[];
  onSlotClick?: (start: Date, end: Date) => void;
  onEventClick?: (event: EventData) => void;
}

export function DayView({ date, events, onSlotClick, onEventClick }: Props) {
  const today = isToday(date);

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 border-b border-[#dadce0]">
        <div className="shrink-0" style={{ width: 56 }} />
        <div className="flex flex-1 flex-col items-center py-2">
          <span
            className="text-[11px] font-medium uppercase"
            style={{ color: today ? "var(--md-sys-color-primary)" : "#70757a" }}
          >
            {getDayNameShort(date)}
          </span>
          <span
            className="mt-0.5 flex h-11 w-11 items-center justify-center text-[22px] font-normal"
            style={{
              borderRadius: "50%",
              backgroundColor: today ? "var(--md-sys-color-primary)" : "transparent",
              color: today ? "#fff" : "#3c4043",
            }}
          >
            {date.getDate()}
          </span>
        </div>
      </div>
      <TimeGrid dates={[date]} events={events} onSlotClick={onSlotClick} onEventClick={onEventClick} />
    </div>
  );
}
