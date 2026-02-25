"use client";

import type { EventData } from "@/lib/types";
import { addDays, getDayNameShort, isToday } from "@/lib/date-utils";
import { TimeGrid } from "./TimeGrid";

interface Props {
  weekStart: Date;
  events: EventData[];
  onSlotClick?: (start: Date, end: Date) => void;
  onEventClick?: (event: EventData) => void;
}

export function WeekView({ weekStart, events, onSlotClick, onEventClick }: Props) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 border-b border-[#dadce0]">
        <div className="shrink-0" style={{ width: 56 }} />
        <div className="grid flex-1" style={{ gridTemplateColumns: "repeat(7, 1fr)" }}>
          {days.map((day, i) => {
            const today = isToday(day);
            return (
              <div key={i} className="flex flex-col items-center border-r border-[#dadce0] py-2">
                <span
                  className="text-[11px] font-medium uppercase"
                  style={{ color: today ? "var(--md-sys-color-primary)" : "#70757a" }}
                >
                  {getDayNameShort(day)}
                </span>
                <span
                  className="mt-0.5 flex h-11 w-11 items-center justify-center text-[22px] font-normal"
                  style={{
                    borderRadius: "50%",
                    backgroundColor: today ? "var(--md-sys-color-primary)" : "transparent",
                    color: today ? "#fff" : "#3c4043",
                  }}
                >
                  {day.getDate()}
                </span>
              </div>
            );
          })}
        </div>
      </div>
      <TimeGrid dates={days} events={events} onSlotClick={onSlotClick} onEventClick={onEventClick} />
    </div>
  );
}
