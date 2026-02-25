"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  getCalendarGridDays,
  getDayNameMin,
  getMonthName,
  isSameDay,
  isSameMonth,
  isToday,
  addMonths,
} from "@/lib/date-utils";

interface Props {
  selectedDate: Date;
  onDateSelect: (d: Date) => void;
}

const spring = { type: "spring" as const, stiffness: 500, damping: 30 };

export function MiniCalendar({ selectedDate, onDateSelect }: Props) {
  const [viewMonth, setViewMonth] = useState(
    new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1)
  );

  const days = getCalendarGridDays(viewMonth);

  return (
    <div className="select-none px-4 pt-4 pb-2">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[14px] font-medium capitalize text-[#3c4043]">
          {getMonthName(viewMonth)} {viewMonth.getFullYear()}
        </span>
        <div className="flex gap-0.5">
          <motion.button
            onClick={() => setViewMonth((m) => addMonths(m, -1))}
            className="md3-icon-btn" style={{ width: 28, height: 28 }}
            whileTap={{ scale: 0.8 }} transition={spring}
          >
            <ChevronLeft size={14} color="#5f6368" />
          </motion.button>
          <motion.button
            onClick={() => setViewMonth((m) => addMonths(m, 1))}
            className="md3-icon-btn" style={{ width: 28, height: 28 }}
            whileTap={{ scale: 0.8 }} transition={spring}
          >
            <ChevronRight size={14} color="#5f6368" />
          </motion.button>
        </div>
      </div>

      <div className="grid grid-cols-7 text-center text-[10px] font-medium text-[#70757a]">
        {Array.from({ length: 7 }, (_, i) => (
          <span key={i} className="py-1">{getDayNameMin(i)}</span>
        ))}
      </div>

      <div className="grid grid-cols-7 text-center text-[12px]">
        {days.map((day, i) => {
          const inMonth = isSameMonth(day, viewMonth);
          const today = isToday(day);
          const selected = isSameDay(day, selectedDate);

          return (
            <motion.button
              key={i}
              className="relative mx-auto flex h-7 w-7 items-center justify-center rounded-full"
              style={{
                fontWeight: selected || today ? 600 : 400,
                color: selected ? "#fff" : today ? "var(--md-sys-color-primary)" : inMonth ? "#3c4043" : "#b0b0b0",
              }}
              whileHover={{ backgroundColor: "#f1f3f4" }}
              whileTap={{ scale: 0.88 }}
              transition={spring}
              onClick={() => onDateSelect(day)}
            >
              {selected && (
                <motion.span layoutId="miniCalSel" className="absolute inset-0 rounded-full bg-[var(--md-sys-color-primary)]" transition={spring} />
              )}
              {today && !selected && (
                <span className="absolute inset-0 rounded-full border-[1.5px] border-[var(--md-sys-color-primary)]" />
              )}
              <span className="relative z-10">{day.getDate()}</span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
