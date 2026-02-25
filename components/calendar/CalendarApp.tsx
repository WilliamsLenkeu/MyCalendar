"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type {
  CalendarView,
  CalendarUser,
  CalendarData,
  EventData,
  ModalState,
} from "@/lib/types";
import {
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  addDays,
  addWeeks,
  addMonths,
  startOfDay,
} from "@/lib/date-utils";
import { Plus } from "lucide-react";
import { CalendarHeader } from "./CalendarHeader";
import { Sidebar } from "./Sidebar";
import { WeekView } from "./WeekView";
import { MonthView } from "./MonthView";
import { DayView } from "./DayView";
import { EventModal } from "./EventModal";
import { EventDetailModal } from "./EventDetailModal";
import { BottomNav } from "./BottomNav";

interface Props {
  user: CalendarUser;
}

function getViewRange(date: Date, view: CalendarView) {
  switch (view) {
    case "day":
      return { start: startOfDay(date), end: addDays(startOfDay(date), 1) };
    case "week":
      return { start: startOfWeek(date), end: addDays(endOfWeek(date), 1) };
    case "month": {
      const ms = startOfMonth(date);
      const me = endOfMonth(date);
      return { start: startOfWeek(ms), end: addDays(endOfWeek(me), 1) };
    }
  }
}

function useIsMobile() {
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    setMobile(mq.matches);
    const handler = (e: MediaQueryListEvent) => setMobile(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);
  return mobile;
}

const slideVariants = {
  enter: (dir: number) => ({ x: dir > 0 ? 60 : -60, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (dir: number) => ({ x: dir > 0 ? -60 : 60, opacity: 0 }),
};

type DetailState = { open: false } | { open: true; event: EventData };

export function CalendarApp({ user }: Props) {
  const isMobile = useIsMobile();
  const [view, setView] = useState<CalendarView>("week");
  const [currentDate, setCurrentDate] = useState(new Date());
  const [calendars, setCalendars] = useState<CalendarData[]>([]);
  const [visibleCalendarIds, setVisibleCalendarIds] = useState<Set<string>>(new Set());
  const [events, setEvents] = useState<EventData[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<ModalState>({ open: false });
  const [detail, setDetail] = useState<DetailState>({ open: false });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [navDirection, setNavDirection] = useState(1);

  const touchStartX = useRef(0);
  const touchStartY = useRef(0);

  useEffect(() => {
    if (!isMobile) setSidebarOpen(true);
    else setSidebarOpen(false);
  }, [isMobile]);

  const fetchCalendars = useCallback(async () => {
    try {
      const res = await fetch("/api/calendars");
      if (res.ok) {
        const data: CalendarData[] = await res.json();
        setCalendars(data);
        setVisibleCalendarIds((prev) => {
          if (prev.size === 0) return new Set(data.map((c) => c.id));
          return prev;
        });
      }
    } catch { /* silencieux */ }
  }, []);

  const fetchEvents = useCallback(async () => {
    const range = getViewRange(currentDate, view);
    try {
      const params = new URLSearchParams({
        start: range.start.toISOString(),
        end: range.end.toISOString(),
      });
      const res = await fetch(`/api/events?${params}`);
      if (res.ok) {
        const data: EventData[] = await res.json();
        setEvents(data);
      }
    } catch { /* silencieux */ }
    finally { setLoading(false); }
  }, [currentDate, view]);

  useEffect(() => { fetchCalendars(); }, [fetchCalendars]);
  useEffect(() => { setLoading(true); fetchEvents(); }, [fetchEvents]);

  useEffect(() => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (Notification.permission === "default") Notification.requestPermission();
    if (Notification.permission !== "granted") return;

    const notified = new Set<string>();

    async function check() {
      try {
        const res = await fetch("/api/reminders/upcoming");
        if (!res.ok) return;
        const items = (await res.json()) as {
          reminderId: string;
          title: string;
          startDateTime: string;
          calendarName: string;
          offsetMinutes: number;
        }[];
        for (const r of items) {
          if (notified.has(r.reminderId)) continue;
          notified.add(r.reminderId);

          const when = r.offsetMinutes > 0
            ? `Dans ${r.offsetMinutes} min`
            : "Maintenant";
          const startStr = new Date(r.startDateTime).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

          new Notification(`${when} — ${r.title}`, {
            body: `Début à ${startStr} · ${r.calendarName}`,
            tag: r.reminderId,
            icon: "/icon-192.png",
          });
        }
      } catch { /* silencieux */ }
    }
    const interval = setInterval(check, 30_000);
    check();
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (modal.open || detail.open) return;
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT") return;

      switch (e.key) {
        case "t": case "T": navigate(0); break;
        case "d": case "D": setView("day"); break;
        case "w": case "W": setView("week"); break;
        case "m": case "M": setView("month"); break;
        case "ArrowLeft": navigate(-1); break;
        case "ArrowRight": navigate(1); break;
        case "c": case "C": if (!e.metaKey && !e.ctrlKey) openCreateModal(); break;
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  });

  function navigate(dir: -1 | 0 | 1) {
    if (dir !== 0) setNavDirection(dir);
    if (dir === 0) { setCurrentDate(new Date()); return; }
    switch (view) {
      case "day": setCurrentDate((d) => addDays(d, dir)); break;
      case "week": setCurrentDate((d) => addWeeks(d, dir)); break;
      case "month": setCurrentDate((d) => addMonths(d, dir)); break;
    }
  }

  function openCreateModal(start?: Date, end?: Date) {
    setModal({
      open: true,
      defaultStart: start ?? new Date(),
      defaultEnd: end ?? new Date(Date.now() + 3600000),
    });
  }

  function openEditModal(event: EventData) {
    setDetail({ open: false });
    setModal({ open: true, editEvent: event });
  }

  function closeModal() { setModal({ open: false }); }

  function openDetail(event: EventData) {
    setDetail({ open: true, event });
  }

  function closeDetail() { setDetail({ open: false }); }

  async function handleSaveEvent(data: {
    title: string;
    description: string;
    startDateTime: string;
    endDateTime: string;
    calendarId: string;
    recurrenceType: string;
    location: string;
  }) {
    try {
      const isEdit = !!modal.editEvent;
      const url = isEdit ? `/api/events/${modal.editEvent!.id}` : "/api/events";
      const method = isEdit ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        closeModal();
        await fetchEvents();
      }
    } catch { /* silencieux */ }
  }

  async function handleDeleteEvent(id: string) {
    try {
      const res = await fetch(`/api/events/${id}`, { method: "DELETE" });
      if (res.ok) {
        closeDetail();
        await fetchEvents();
      }
    } catch { /* silencieux */ }
  }

  function toggleCalendar(id: string) {
    setVisibleCalendarIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  function goToDay(date: Date) { setCurrentDate(date); setView("day"); }

  function handleTouchStart(e: React.TouchEvent) {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  }

  function handleTouchEnd(e: React.TouchEvent) {
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = e.changedTouches[0].clientY - touchStartY.current;
    if (Math.abs(dx) > 80 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      navigate(dx > 0 ? -1 : 1);
    }
  }

  const filteredEvents = events.filter((e) => visibleCalendarIds.has(e.calendarId));
  const weekStart = startOfWeek(currentDate);
  const viewKey = `${view}-${currentDate.toISOString()}`;

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-white">
      <CalendarHeader
        view={view}
        currentDate={view === "week" ? weekStart : currentDate}
        onViewChange={setView}
        onNavigate={navigate}
        onCreate={() => openCreateModal()}
        onToggleSidebar={() => setSidebarOpen((p) => !p)}
        user={user}
      />

      <div className="flex flex-1 overflow-hidden">
        <Sidebar
          currentDate={currentDate}
          onDateSelect={(d) => setCurrentDate(d)}
          calendars={calendars}
          visibleCalendarIds={visibleCalendarIds}
          onToggleCalendar={toggleCalendar}
          onRefreshCalendars={fetchCalendars}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />

        <main
          className="relative flex-1 overflow-auto bg-white pb-16 sm:pb-0"
          onTouchStart={isMobile ? handleTouchStart : undefined}
          onTouchEnd={isMobile ? handleTouchEnd : undefined}
        >
          {loading ? (
            <div className="h-full">
              <div className="flex border-b border-[#f1f3f4]">
                <div className="shrink-0" style={{ width: 56 }} />
                <div className="grid flex-1 gap-px" style={{ gridTemplateColumns: `repeat(${view === "day" ? 1 : 7}, 1fr)` }}>
                  {Array.from({ length: view === "day" ? 1 : 7 }, (_, i) => (
                    <div key={i} className="flex flex-col items-center gap-1.5 py-3">
                      <div className="shimmer-text h-3 w-6" />
                      <div className="shimmer-circle h-10 w-10" />
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex">
                <div className="shrink-0 space-y-0" style={{ width: 56 }}>
                  {Array.from({ length: 10 }, (_, i) => (
                    <div key={i} className="flex items-start justify-end pr-2" style={{ height: 48 }}>
                      <div className="shimmer-text mt-[-4px] h-3 w-8" />
                    </div>
                  ))}
                </div>
                <div className="flex-1 grid" style={{ gridTemplateColumns: `repeat(${view === "day" ? 1 : 7}, 1fr)` }}>
                  {Array.from({ length: view === "day" ? 1 : 7 }, (_, col) => (
                    <div key={col} className="border-r border-[#f1f3f4]">
                      {Array.from({ length: 10 }, (_, row) => (
                        <div key={row} className="relative border-b border-[#f1f3f4]" style={{ height: 48 }}>
                          {(row === 2 || row === 5 || row === 7) && col % 3 === 0 && (
                            <div className="shimmer absolute inset-x-1 top-1 bottom-1" style={{ animationDelay: `${col * 0.15 + row * 0.1}s` }} />
                          )}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <AnimatePresence mode="wait" custom={navDirection}>
              <motion.div
                key={viewKey}
                className="h-full"
                custom={navDirection}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ type: "spring", stiffness: 400, damping: 35, mass: 0.8 }}
              >
                {view === "week" && (
                  <WeekView weekStart={weekStart} events={filteredEvents} onSlotClick={(s, e) => openCreateModal(s, e)} onEventClick={openDetail} />
                )}
                {view === "month" && (
                  <MonthView currentDate={currentDate} events={filteredEvents} onDayClick={goToDay} onEventClick={openDetail} />
                )}
                {view === "day" && (
                  <DayView date={currentDate} events={filteredEvents} onSlotClick={(s, e) => openCreateModal(s, e)} onEventClick={openDetail} />
                )}
              </motion.div>
            </AnimatePresence>
          )}

          {isMobile && (
            <motion.button
              onClick={() => openCreateModal()}
              className="fixed right-4 z-30 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--md-sys-color-primary)] text-white"
              style={{ bottom: 80, boxShadow: "0 4px 12px rgba(139,94,52,0.35)" }}
              whileTap={{ scale: 0.9 }}
              whileHover={{ scale: 1.05 }}
              transition={{ type: "spring", stiffness: 400, damping: 25 }}
            >
              <Plus size={28} strokeWidth={2.5} />
            </motion.button>
          )}
        </main>
      </div>

      {isMobile && <BottomNav view={view} onViewChange={setView} />}

      <AnimatePresence>
        {modal.open && (
          <EventModal
            calendars={calendars}
            defaultStart={modal.defaultStart}
            defaultEnd={modal.defaultEnd}
            editEvent={modal.editEvent}
            onSave={handleSaveEvent}
            onClose={closeModal}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {detail.open && (
          <EventDetailModal
            event={detail.event}
            onEdit={() => openEditModal(detail.event)}
            onDelete={handleDeleteEvent}
            onClose={closeDetail}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
