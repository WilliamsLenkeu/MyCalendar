"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type {
  CalendarView,
  CalendarUser,
  CalendarData,
  EventData,
  ModalState,
  CreateMode,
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
import { Plus, Sparkles, PenLine, WifiOff, RefreshCw } from "lucide-react";
import { useOnlineStatus, useServiceWorker } from "@/lib/use-offline";
import {
  saveEventsLocally,
  getLocalEvents,
  saveCalendarsLocally,
  getLocalCalendars,
  queueOfflineAction,
  getPendingActions,
  clearPendingActions,
} from "@/lib/offline-store";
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
  const online = useOnlineStatus();
  const { triggerSync } = useServiceWorker();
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
  const [hasAi, setHasAi] = useState(false);
  const [createMenuOpen, setCreateMenuOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);

  const touchStartX = useRef(0);
  const touchStartY = useRef(0);
  const isInitialMount = useRef(true);

  useEffect(() => {
    if (!isMobile) setSidebarOpen(true);
    else setSidebarOpen(false);
  }, [isMobile]);

  useEffect(() => {
    getPendingActions().then((a) => setPendingCount(a.length)).catch(() => {});
  }, []);

  useEffect(() => {
    if (online && pendingCount > 0) {
      syncNow();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [online]);

  async function syncNow() {
    setSyncing(true);
    try {
      const actions = await getPendingActions();
      for (const action of actions) {
        const res = await fetch(action.url, {
          method: action.method,
          headers: { "Content-Type": "application/json" },
          body: action.body ? JSON.stringify(action.body) : undefined,
        });
        if (!res.ok) break;
      }
      await clearPendingActions();
      setPendingCount(0);
      triggerSync();
      await fetchCalendars();
      await fetchEvents();
    } catch { /* silencieux */ }
    finally { setSyncing(false); }
  }

  const fetchCalendars = useCallback(async () => {
    try {
      const res = await fetch("/api/calendars");
      if (res.ok) {
        const data: CalendarData[] = await res.json();
        setCalendars(data);
        saveCalendarsLocally(data).catch(() => {});
        setVisibleCalendarIds((prev) => {
          if (prev.size === 0) return new Set(data.map((c) => c.id));
          return prev;
        });
        return;
      }
    } catch { /* réseau indisponible */ }

    const local = await getLocalCalendars().catch(() => []);
    if (local.length > 0) {
      setCalendars(local);
      setVisibleCalendarIds((prev) => {
        if (prev.size === 0) return new Set(local.map((c) => c.id));
        return prev;
      });
    }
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
        saveEventsLocally(data).catch(() => {});
        return;
      }
    } catch { /* réseau indisponible */ }

    const local = await getLocalEvents().catch(() => []);
    if (local.length > 0) {
      const start = range.start.getTime();
      const end = range.end.getTime();
      setEvents(
        local.filter((e) => {
          const eStart = new Date(e.startDateTime).getTime();
          const eEnd = new Date(e.endDateTime).getTime();
          return eStart < end && eEnd > start;
        }),
      );
    }
    setLoading(false);
  }, [currentDate, view]);

  const fetchBootstrap = useCallback(async () => {
    const range = getViewRange(currentDate, view);
    try {
      const params = new URLSearchParams({
        start: range.start.toISOString(),
        end: range.end.toISOString(),
      });
      const res = await fetch(`/api/calendar/bootstrap?${params}`);
      if (res.ok) {
        const data = await res.json();
        setCalendars(data.calendars ?? []);
        setEvents(data.events ?? []);
        setHasAi(!!data.hasAi && online);
        setVisibleCalendarIds((prev) => {
          const cals = data.calendars ?? [];
          if (prev.size === 0 && cals.length > 0) return new Set(cals.map((c: CalendarData) => c.id));
          return prev;
        });
        saveCalendarsLocally(data.calendars ?? []).catch(() => {});
        saveEventsLocally(data.events ?? []).catch(() => {});
        return { reminders: data.reminders ?? [] };
      }
    } catch { /* réseau indisponible */ }

    const [localCals, localEvents] = await Promise.all([
      getLocalCalendars().catch(() => []),
      getLocalEvents().catch(() => []),
    ]);
    if (localCals.length > 0) {
      setCalendars(localCals);
      setVisibleCalendarIds((prev) => (prev.size === 0 ? new Set(localCals.map((c) => c.id)) : prev));
    }
    if (localEvents.length > 0) {
      const start = range.start.getTime();
      const end = range.end.getTime();
      setEvents(localEvents.filter((e) => {
        const eStart = new Date(e.startDateTime).getTime();
        const eEnd = new Date(e.endDateTime).getTime();
        return eStart < end && eEnd > start;
      }));
    }
    return { reminders: [] };
  }, [currentDate, view, online]);

  useEffect(() => {
    if (!online) setHasAi(false);
  }, [online]);

  useEffect(() => {
    setLoading(true);
    if (isInitialMount.current) {
      isInitialMount.current = false;
      fetchBootstrap().then(() => setLoading(false));
    } else {
      fetchEvents().finally(() => setLoading(false));
    }
  }, [currentDate, view, fetchBootstrap, fetchEvents]);

  useEffect(() => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (Notification.permission === "default") Notification.requestPermission();
    if (Notification.permission !== "granted") return;

    const notified = new Set<string>();
    const REMINDER_INTERVAL_MS = 60_000;

    function showReminders(items: { reminderId: string; title: string; startDateTime: string; calendarName: string; offsetMinutes: number }[]) {
      for (const r of items) {
        if (notified.has(r.reminderId)) continue;
        notified.add(r.reminderId);
        const when = r.offsetMinutes > 0 ? `Dans ${r.offsetMinutes} min` : "Maintenant";
        const startStr = new Date(r.startDateTime).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
        new Notification(`${when} — ${r.title}`, {
          body: `Début à ${startStr} · ${r.calendarName}`,
          tag: r.reminderId,
          icon: "/icon-192.png",
        });
      }
    }

    async function check() {
      if (document.hidden) return;
      try {
        const res = await fetch("/api/reminders/upcoming");
        if (!res.ok) return;
        const items = await res.json();
        showReminders(items);
      } catch { /* silencieux */ }
    }

    const interval = setInterval(check, REMINDER_INTERVAL_MS);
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

  function openCreateModal(start?: Date, end?: Date, mode?: CreateMode) {
    setCreateMenuOpen(false);
    const now = new Date();
    let effectiveStart = start ?? now;
    let effectiveEnd = end ?? new Date(now.getTime() + 3600000);
    if (effectiveStart.getTime() < now.getTime()) {
      effectiveStart = now;
      effectiveEnd = new Date(now.getTime() + 3600000);
    }
    setModal({
      open: true,
      defaultStart: effectiveStart,
      defaultEnd: effectiveEnd,
      mode: mode ?? "manual",
    });
  }

  function handleCreateClick() {
    if (hasAi && online) setCreateMenuOpen((p) => !p);
    else openCreateModal();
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
    const isEdit = !!modal.editEvent;
    const url = isEdit ? `/api/events/${modal.editEvent!.id}` : "/api/events";
    const method = isEdit ? "PUT" : "POST";

    if (!online) {
      await queueOfflineAction({ url, method, body: data });
      setPendingCount((c) => c + 1);
      const cal = calendars.find((c) => c.id === data.calendarId) ?? { id: data.calendarId, name: "", color: "#8b5e34", isDefault: false };
      const tempEvent: EventData = {
        id: `offline_${Date.now()}`,
        title: data.title,
        description: data.description || null,
        location: data.location || null,
        startDateTime: data.startDateTime,
        endDateTime: data.endDateTime,
        calendarId: data.calendarId,
        recurrenceType: (data.recurrenceType as EventData["recurrenceType"]) || null,
        recurrenceInterval: null,
        recurrenceCount: null,
        recurrenceUntil: null,
        calendar: cal,
      };
      setEvents((prev) => [...prev, tempEvent]);
      closeModal();
      return;
    }

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        closeModal();
        await fetchEvents();
      }
    } catch {
      await queueOfflineAction({ url, method, body: data });
      setPendingCount((c) => c + 1);
      closeModal();
    }
  }

  async function handleDeleteEvent(id: string) {
    if (!online) {
      await queueOfflineAction({ url: `/api/events/${id}`, method: "DELETE" });
      setPendingCount((c) => c + 1);
      setEvents((prev) => prev.filter((e) => e.id !== id));
      closeDetail();
      return;
    }

    try {
      const res = await fetch(`/api/events/${id}`, { method: "DELETE" });
      if (res.ok) {
        closeDetail();
        await fetchEvents();
      }
    } catch {
      await queueOfflineAction({ url: `/api/events/${id}`, method: "DELETE" });
      setPendingCount((c) => c + 1);
      closeDetail();
    }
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
        onCreate={handleCreateClick}
        onToggleSidebar={() => setSidebarOpen((p) => !p)}
        user={user}
        hasAi={hasAi}
        createMenuOpen={createMenuOpen}
        onCreateManual={() => openCreateModal(undefined, undefined, "manual")}
        onCreateAi={() => openCreateModal(undefined, undefined, "ai")}
        onCloseCreateMenu={() => setCreateMenuOpen(false)}
      />

      <AnimatePresence>
        {(!online || syncing || pendingCount > 0) && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className={`flex items-center gap-2 px-4 py-1.5 text-[12px] font-medium ${
              !online
                ? "bg-[#fef7e0] text-[#b06000]"
                : syncing
                  ? "bg-[#e8f0fe] text-[#1967d2]"
                  : "bg-[#e6f4ea] text-[#188038]"
            }`}>
              {!online ? (
                <>
                  <WifiOff size={14} className="shrink-0" />
                  <span>Mode hors ligne — les fonctions IA sont désactivées</span>
                  {pendingCount > 0 && (
                    <span className="ml-auto rounded-full bg-[#b06000]/10 px-2 py-0.5 text-[10px]">
                      {pendingCount} en attente
                    </span>
                  )}
                </>
              ) : syncing ? (
                <>
                  <RefreshCw size={14} className="shrink-0 animate-spin" />
                  <span>Synchronisation en cours...</span>
                </>
              ) : (
                <>
                  <RefreshCw size={14} className="shrink-0" />
                  <span>{pendingCount} modification{pendingCount > 1 ? "s" : ""} en attente</span>
                  <button
                    onClick={syncNow}
                    className="ml-auto rounded-full bg-[#188038]/10 px-2.5 py-0.5 text-[11px] font-medium hover:bg-[#188038]/20 transition-colors"
                  >
                    Synchroniser
                  </button>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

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
          hasAi={hasAi}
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
            <div className="fixed right-4 z-30" style={{ bottom: 80 }}>
              <AnimatePresence>
                {createMenuOpen && hasAi && (
                  <>
                    <motion.div
                      className="fixed inset-0 bg-black/20"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      onClick={() => setCreateMenuOpen(false)}
                    />
                    <motion.button
                      onClick={() => openCreateModal(undefined, undefined, "ai")}
                      className="absolute right-0 flex items-center gap-2 rounded-2xl bg-white px-4 py-3 shadow-lg ring-1 ring-black/5 whitespace-nowrap"
                      style={{ bottom: 124 }}
                      initial={{ opacity: 0, y: 20, scale: 0.8 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 20, scale: 0.8 }}
                      transition={{ type: "spring", stiffness: 400, damping: 25, delay: 0.03 }}
                    >
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#fdf6ef]">
                        <Sparkles size={20} className="text-[#8b5e34]" />
                      </span>
                      <span className="text-[13px] font-medium text-[#3c4043]">Planifier avec l&apos;IA</span>
                    </motion.button>
                    <motion.button
                      onClick={() => openCreateModal(undefined, undefined, "manual")}
                      className="absolute right-0 flex items-center gap-2 rounded-2xl bg-white px-4 py-3 shadow-lg ring-1 ring-black/5 whitespace-nowrap"
                      style={{ bottom: 64 }}
                      initial={{ opacity: 0, y: 20, scale: 0.8 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 20, scale: 0.8 }}
                      transition={{ type: "spring", stiffness: 400, damping: 25 }}
                    >
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f1f3f4]">
                        <PenLine size={20} className="text-[#5f6368]" />
                      </span>
                      <span className="text-[13px] font-medium text-[#3c4043]">Créer manuellement</span>
                    </motion.button>
                  </>
                )}
              </AnimatePresence>

              <motion.button
                onClick={handleCreateClick}
                className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--md-sys-color-primary)] text-white"
                style={{ boxShadow: "0 4px 12px rgba(139,94,52,0.35)" }}
                whileTap={{ scale: 0.9 }}
                animate={{ rotate: createMenuOpen ? 45 : 0 }}
                transition={{ type: "spring", stiffness: 400, damping: 25 }}
              >
                <Plus size={28} strokeWidth={2.5} />
              </motion.button>
            </div>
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
            hasAi={hasAi}
            mode={modal.mode}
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
