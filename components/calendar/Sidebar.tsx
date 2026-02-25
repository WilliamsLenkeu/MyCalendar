"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Calendar as CalendarIcon } from "lucide-react";
import type { CalendarData } from "@/lib/types";
import { MiniCalendar } from "./MiniCalendar";
import { CalendarList } from "./CalendarList";

interface Props {
  currentDate: Date;
  onDateSelect: (d: Date) => void;
  calendars: CalendarData[];
  visibleCalendarIds: Set<string>;
  onToggleCalendar: (id: string) => void;
  onRefreshCalendars: () => void;
  isOpen: boolean;
  onClose: () => void;
}

export function Sidebar({
  currentDate,
  onDateSelect,
  calendars,
  visibleCalendarIds,
  onToggleCalendar,
  onRefreshCalendars,
  isOpen,
  onClose,
}: Props) {
  return (
    <>
      {/* Desktop sidebar */}
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.aside
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: "var(--cal-sidebar-width)", opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="hidden md:block shrink-0 overflow-hidden border-r border-[#e0e0e0] bg-white"
          >
            <div style={{ width: "var(--cal-sidebar-width)" }} className="overflow-y-auto h-full">
              <MiniCalendar selectedDate={currentDate} onDateSelect={onDateSelect} />
              <div className="mx-4 border-t border-[#e0e0e0]" />
              <CalendarList calendars={calendars} visibleCalendarIds={visibleCalendarIds} onToggle={onToggleCalendar} onRefresh={onRefreshCalendars} />
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Mobile drawer overlay */}
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              className="fixed inset-0 z-40 bg-black/30 md:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
            />
            <motion.aside
              className="fixed left-0 top-0 bottom-0 z-50 w-[280px] overflow-y-auto bg-white shadow-xl md:hidden"
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "spring", stiffness: 400, damping: 35 }}
            >
              <div className="flex items-center gap-2 border-b border-[#e0e0e0] px-4 py-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--md-sys-color-primary)] shadow-sm">
                  <CalendarIcon size={18} color="white" strokeWidth={2.2} />
                </span>
                <span className="text-[18px] font-normal text-[#3c4043]">Mon Agenda</span>
              </div>
              <MiniCalendar selectedDate={currentDate} onDateSelect={(d) => { onDateSelect(d); onClose(); }} />
              <div className="mx-4 border-t border-[#e0e0e0]" />
              <CalendarList calendars={calendars} visibleCalendarIds={visibleCalendarIds} onToggle={onToggleCalendar} onRefresh={onRefreshCalendars} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
