"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Calendar as CalendarIcon, BrainCircuit, Loader2, Check } from "lucide-react";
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
  hasAi?: boolean;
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
  hasAi,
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
              {hasAi && (
                <>
                  <div className="mx-4 border-t border-[#e0e0e0]" />
                  <AiAnalyzeButton currentDate={currentDate} />
                </>
              )}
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
              {hasAi && (
                <>
                  <div className="mx-4 border-t border-[#e0e0e0]" />
                  <AiAnalyzeButton currentDate={currentDate} />
                </>
              )}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

function AiAnalyzeButton({ currentDate }: { currentDate: Date }) {
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");

  async function analyze() {
    setStatus("loading");
    setMsg("");
    try {
      const res = await fetch("/api/ai/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: currentDate.toISOString().slice(0, 10) }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus("error");
        setMsg(data.error ?? "Erreur");
        return;
      }
      setStatus("done");
      setMsg(`${data.stats?.nbr_taches ?? "?"} tâches analysées`);
      setTimeout(() => setStatus("idle"), 4000);
    } catch {
      setStatus("error");
      setMsg("Erreur réseau");
    }
  }

  async function consolidate() {
    setStatus("loading");
    setMsg("Consolidation...");
    try {
      const res = await fetch("/api/ai/consolidate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ days: 7 }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus("error");
        setMsg(data.error ?? "Erreur");
        return;
      }
      setStatus("done");
      setMsg("Profil mis à jour");
      setTimeout(() => setStatus("idle"), 4000);
    } catch {
      setStatus("error");
      setMsg("Erreur réseau");
    }
  }

  return (
    <div className="px-4 py-3">
      <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-[#5f6368]">Intelligence artificielle</p>
      <div className="space-y-1.5">
        <button
          onClick={analyze}
          disabled={status === "loading"}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[13px] font-medium text-[#3c4043] hover:bg-[#f1f3f4] transition-colors disabled:opacity-50"
        >
          {status === "loading" ? <Loader2 size={16} className="animate-spin text-[#8b5e34]" /> : status === "done" ? <Check size={16} className="text-[#188038]" /> : <BrainCircuit size={16} className="text-[#8b5e34]" />}
          Analyser la journée
        </button>
        <button
          onClick={consolidate}
          disabled={status === "loading"}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[13px] font-medium text-[#3c4043] hover:bg-[#f1f3f4] transition-colors disabled:opacity-50"
        >
          {status === "loading" ? <Loader2 size={16} className="animate-spin text-[#8b5e34]" /> : <BrainCircuit size={16} className="text-[#5f6368]" />}
          Consolider le profil
        </button>
      </div>
      {msg && (
        <p className={`mt-1.5 text-[11px] ${status === "error" ? "text-[#d93025]" : "text-[#188038]"}`}>{msg}</p>
      )}
    </div>
  );
}
