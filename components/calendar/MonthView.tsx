"use client";

import { motion } from "framer-motion";
import type { EventData } from "@/lib/types";
import { getCalendarGridDays, getDayNameMin, isSameDay, isSameMonth, isToday } from "@/lib/date-utils";
import { EventChip } from "./EventChip";

interface Props {
  currentDate: Date;
  events: EventData[];
  onDayClick: (d: Date) => void;
  onEventClick?: (event: EventData) => void;
}

const MAX_VISIBLE = 3;

function eventsForDay(events: EventData[], day: Date) {
  return events.filter((e) => isSameDay(new Date(e.startDateTime), day));
}

export function MonthView({ currentDate, events, onDayClick, onEventClick }: Props) {
  const days = getCalendarGridDays(currentDate);

  return (
    <div className="flex h-full flex-col">
      <div className="grid shrink-0 grid-cols-7 border-b border-[#e0e0e0]">
        {Array.from({ length: 7 }, (_, i) => (
          <div key={i} className="border-r border-[#f1f3f4] py-2.5 text-center text-[11px] font-semibold uppercase tracking-wider text-[#70757a]">
            {getDayNameMin(i)}
          </div>
        ))}
      </div>

      <div className="grid flex-1 grid-cols-7 grid-rows-6">
        {days.map((day, i) => {
          const inMonth = isSameMonth(day, currentDate);
          const today = isToday(day);
          const dayEvts = eventsForDay(events, day);
          const overflow = dayEvts.length - MAX_VISIBLE;

          return (
            <motion.div
              key={i}
              className="flex cursor-pointer flex-col border-b border-r border-[#f1f3f4] p-1 transition-colors"
              style={{ minHeight: 90, background: !inMonth ? "#fafafa" : "transparent" }}
              onClick={() => onDayClick(day)}
              whileHover={{ backgroundColor: inMonth ? "#f1f3f4" : "#f5f5f5" }}
            >
              <span
                className="mb-1 flex h-7 w-7 items-center justify-center self-end text-[12px] transition-transform"
                style={{
                  borderRadius: "50%",
                  backgroundColor: today ? "var(--md-sys-color-primary)" : "transparent",
                  color: today ? "#fff" : inMonth ? "#3c4043" : "#bdc1c6",
                  fontWeight: today ? 600 : 400,
                }}
              >
                {day.getDate()}
              </span>
              <div className="flex flex-col gap-[3px] overflow-hidden">
                {dayEvts.slice(0, MAX_VISIBLE).map((ev) => (
                  <EventChip key={ev.id} event={ev} onClick={onEventClick} />
                ))}
                {overflow > 0 && (
                  <span className="mt-0.5 px-1 text-[10px] font-semibold text-[var(--md-sys-color-primary)]">
                    +{overflow} de plus
                  </span>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
