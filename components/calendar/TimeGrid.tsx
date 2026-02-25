"use client";

import { useEffect, useRef, useState } from "react";
import type { EventData } from "@/lib/types";
import { isSameDay } from "@/lib/date-utils";
import { EventBlock } from "./EventBlock";

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const HOUR_HEIGHT = 48;

interface Props {
  dates: Date[];
  events: EventData[];
  onSlotClick?: (start: Date, end: Date) => void;
  onEventClick?: (event: EventData) => void;
}

function getEventsForDay(events: EventData[], day: Date) {
  return events.filter((e) => {
    const eStart = new Date(e.startDateTime);
    const eEnd = new Date(e.endDateTime);
    return isSameDay(eStart, day) || isSameDay(eEnd, day) || (eStart < day && eEnd > day);
  });
}

function eventPosition(event: EventData, day: Date) {
  const eStart = new Date(event.startDateTime);
  const eEnd = new Date(event.endDateTime);
  const dayStart = new Date(day); dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(day); dayEnd.setHours(23, 59, 59, 999);
  const clampedStart = eStart < dayStart ? dayStart : eStart;
  const clampedEnd = eEnd > dayEnd ? dayEnd : eEnd;
  const startMin = clampedStart.getHours() * 60 + clampedStart.getMinutes();
  const endMin = clampedEnd.getHours() * 60 + clampedEnd.getMinutes();
  return {
    top: (startMin / 60) * HOUR_HEIGHT,
    height: ((endMin - startMin) / 60) * HOUR_HEIGHT,
  };
}

export function TimeGrid({ dates, events, onSlotClick, onEventClick }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [nowPos, setNowPos] = useState<number | null>(null);
  const [nowCol, setNowCol] = useState(-1);
  const [hoverSlot, setHoverSlot] = useState<{ col: number; hour: number } | null>(null);
  const scrolledRef = useRef(false);

  useEffect(() => {
    function tick() {
      const now = new Date();
      setNowPos(((now.getHours() * 60 + now.getMinutes()) / 60) * HOUR_HEIGHT);
      setNowCol(dates.findIndex((d) => isSameDay(d, now)));
    }
    tick();
    const id = setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, [dates]);

  useEffect(() => {
    if (containerRef.current && nowPos !== null && !scrolledRef.current) {
      containerRef.current.scrollTop = Math.max(0, nowPos - 200);
      scrolledRef.current = true;
    }
  }, [nowPos]);

  function handleClick(day: Date, e: React.MouseEvent<HTMLDivElement>) {
    if (!onSlotClick) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const y = e.clientY - rect.top;
    const totalMin = Math.floor((y / HOUR_HEIGHT) * 60);
    const hour = Math.floor(totalMin / 60);
    const min30 = Math.floor((totalMin % 60) / 30) * 30;
    const start = new Date(day); start.setHours(hour, min30, 0, 0);
    const end = new Date(start); end.setHours(start.getHours() + 1);
    onSlotClick(start, end);
  }

  function handleMouseMove(colIdx: number, e: React.MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const y = e.clientY - rect.top;
    const hour = Math.floor(y / HOUR_HEIGHT);
    setHoverSlot({ col: colIdx, hour: Math.min(hour, 23) });
  }

  return (
    <div ref={containerRef} className="flex-1 overflow-y-auto overflow-x-hidden">
      <div className="flex" style={{ minHeight: HOURS.length * HOUR_HEIGHT }}>
        <div className="shrink-0 border-r border-[#e0e0e0]" style={{ width: 56 }}>
          {HOURS.map((h) => (
            <div key={h} className="relative pr-2 text-right" style={{ height: HOUR_HEIGHT }}>
              {h > 0 && (
                <span className="absolute -top-[7px] right-2 text-[11px] font-medium text-[#70757a]" style={{ letterSpacing: "0.02em" }}>
                  {h.toString().padStart(2, "0")}:00
                </span>
              )}
            </div>
          ))}
        </div>

        <div className="flex-1" style={{ display: "grid", gridTemplateColumns: `repeat(${dates.length}, 1fr)` }}>
          {dates.map((day, colIdx) => {
            const dayEvents = getEventsForDay(events, day);
            return (
              <div
                key={colIdx}
                className="relative cursor-pointer border-r border-[#e0e0e0]"
                onClick={(e) => handleClick(day, e)}
                onMouseMove={(e) => handleMouseMove(colIdx, e)}
                onMouseLeave={() => setHoverSlot(null)}
              >
                {HOURS.map((h) => (
                  <div key={h} className="relative border-b border-[#f1f3f4]" style={{ height: HOUR_HEIGHT }}>
                    <div className="absolute left-0 right-0 top-1/2 border-b border-dotted border-[#f1f3f4]" />
                    {hoverSlot?.col === colIdx && hoverSlot?.hour === h && (
                      <div className="absolute inset-0 bg-[var(--md-sys-color-primary)] opacity-[0.04] transition-opacity" />
                    )}
                  </div>
                ))}

                {dayEvents.map((ev) => {
                  const pos = eventPosition(ev, day);
                  return <EventBlock key={ev.id} event={ev} top={pos.top} height={pos.height} onClick={onEventClick} />;
                })}

                {nowCol === colIdx && nowPos !== null && (
                  <div className="pointer-events-none absolute left-0 right-0 z-10" style={{ top: nowPos }}>
                    <div className="flex items-center">
                      <span className="-ml-[5px] h-3 w-3 rounded-full bg-[var(--cal-now-line)] shadow-sm" style={{ boxShadow: "0 0 4px rgba(234,67,53,0.4)" }} />
                      <span className="h-[2px] flex-1 bg-[var(--cal-now-line)]" />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
