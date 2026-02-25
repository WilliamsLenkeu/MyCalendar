"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { X, Clock, Calendar, AlignLeft, Repeat, MapPin, Type } from "lucide-react";
import type { CalendarData, EventData } from "@/lib/types";
import { toDatetimeLocalValue } from "@/lib/date-utils";

interface SavePayload {
  title: string;
  description: string;
  startDateTime: string;
  endDateTime: string;
  calendarId: string;
  recurrenceType: string;
  location: string;
}

interface Props {
  calendars: CalendarData[];
  defaultStart?: Date;
  defaultEnd?: Date;
  editEvent?: EventData;
  onSave: (data: SavePayload) => void;
  onClose: () => void;
}

const spring = { type: "spring" as const, stiffness: 400, damping: 30 };

export function EventModal({ calendars, defaultStart, defaultEnd, editEvent, onSave, onClose }: Props) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const isEdit = !!editEvent;

  const [title, setTitle] = useState(editEvent?.title ?? "");
  const [description, setDescription] = useState(editEvent?.description ?? "");
  const [location, setLocation] = useState(editEvent?.location ?? "");
  const [startDT, setStartDT] = useState(
    toDatetimeLocalValue(editEvent ? new Date(editEvent.startDateTime) : (defaultStart ?? new Date()))
  );
  const [endDT, setEndDT] = useState(
    toDatetimeLocalValue(editEvent ? new Date(editEvent.endDateTime) : (defaultEnd ?? new Date(Date.now() + 3600000)))
  );
  const [calendarId, setCalendarId] = useState(
    editEvent?.calendarId ?? calendars.find((c) => c.isDefault)?.id ?? calendars[0]?.id ?? ""
  );
  const [recurrence, setRecurrence] = useState(editEvent?.recurrenceType ?? "");
  const [saving, setSaving] = useState(false);
  const [showMore, setShowMore] = useState(
    isEdit && !!(editEvent?.description || editEvent?.recurrenceType)
  );

  useEffect(() => {
    titleRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    await onSave({
      title: title.trim(),
      description: description.trim(),
      location: location.trim(),
      startDateTime: new Date(startDT).toISOString(),
      endDateTime: new Date(endDT).toISOString(),
      calendarId,
      recurrenceType: recurrence,
    });
    setSaving(false);
  }

  const selectedCal = calendars.find((c) => c.id === calendarId);

  return (
    <motion.div
      ref={overlayRef}
      onClick={(e) => { if (e.target === overlayRef.current) onClose(); }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
    >
      <motion.div
        className="absolute inset-0 bg-black/40 backdrop-blur-[2px]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      />

      <motion.div
        className="relative w-full sm:max-w-lg overflow-hidden rounded-t-3xl sm:rounded-2xl bg-white shadow-2xl max-h-[92dvh] overflow-y-auto"
        initial={{ y: 60, opacity: 0, scale: 0.97 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 60, opacity: 0, scale: 0.97 }}
        transition={spring}
      >
        <div className="flex justify-center pt-3 pb-1 sm:hidden">
          <span className="h-1 w-10 rounded-full bg-[#dadce0]" />
        </div>

        <div className="flex items-center justify-between px-5 pt-2 pb-3 sm:px-6 sm:pt-5">
          <h2 className="text-[18px] sm:text-[20px] font-medium text-[#202124]">
            {isEdit ? "Modifier l\u2019événement" : "Nouvel événement"}
          </h2>
          <button onClick={onClose} className="md3-icon-btn" style={{ width: 36, height: 36 }}>
            <X size={20} color="#5f6368" />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="space-y-1 px-5 sm:px-6">
            <div className="relative">
              <Type size={18} className="absolute left-0 top-3.5 text-[#80868b]" />
              <input
                ref={titleRef}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ajouter un titre"
                className="w-full border-b-2 border-[#dadce0] bg-transparent py-3 pl-7 text-[18px] font-normal text-[#202124] outline-none placeholder:text-[#9aa0a6] transition-colors focus:border-[var(--md-sys-color-primary)]"
                required
              />
            </div>

            <div className="flex items-start gap-3 pt-4">
              <Clock size={18} className="mt-3 shrink-0 text-[#5f6368]" />
              <div className="flex-1 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <label className="md3-label">Début</label>
                  <input type="datetime-local" value={startDT} onChange={(e) => setStartDT(e.target.value)} className="md3-input" style={{ fontSize: 13 }} required />
                </div>
                <div>
                  <label className="md3-label">Fin</label>
                  <input type="datetime-local" value={endDT} onChange={(e) => setEndDT(e.target.value)} className="md3-input" style={{ fontSize: 13 }} required />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-3">
              <MapPin size={18} className="shrink-0 text-[#5f6368]" />
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Ajouter un lieu"
                className="flex-1 rounded-lg bg-transparent py-2.5 text-[14px] text-[#202124] outline-none placeholder:text-[#9aa0a6]"
              />
            </div>

            <div className="flex items-center gap-3 pt-2">
              <Calendar size={18} className="shrink-0 text-[#5f6368]" />
              <div className="flex flex-1 items-center gap-2">
                {selectedCal && (
                  <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: selectedCal.color }} />
                )}
                <select value={calendarId} onChange={(e) => setCalendarId(e.target.value)} className="flex-1 rounded-lg bg-transparent py-2.5 text-[14px] text-[#202124] outline-none cursor-pointer">
                  {calendars.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
            </div>

            {!showMore && (
              <button
                type="button"
                onClick={() => setShowMore(true)}
                className="mt-2 text-[13px] font-medium text-[var(--md-sys-color-primary)] hover:underline"
              >
                Plus d&apos;options
              </button>
            )}

            {showMore && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="flex items-center gap-3 pt-3">
                  <Repeat size={18} className="shrink-0 text-[#5f6368]" />
                  <select value={recurrence} onChange={(e) => setRecurrence(e.target.value)} className="flex-1 rounded-lg bg-transparent py-2.5 text-[14px] text-[#202124] outline-none cursor-pointer">
                    <option value="">Ne se répète pas</option>
                    <option value="DAILY">Tous les jours</option>
                    <option value="WEEKLY">Toutes les semaines</option>
                    <option value="MONTHLY">Tous les mois</option>
                  </select>
                </div>

                <div className="flex items-start gap-3 pt-3 pb-1">
                  <AlignLeft size={18} className="mt-2.5 shrink-0 text-[#5f6368]" />
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={3}
                    className="md3-input resize-none"
                    placeholder="Ajouter une description"
                  />
                </div>
              </motion.div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-[#e0e0e0] px-5 sm:px-6 py-4 mt-4">
            <button type="button" onClick={onClose} className="md3-btn-text">Annuler</button>
            <motion.button
              type="submit"
              disabled={saving || !title.trim()}
              className="md3-btn-filled"
              whileTap={{ scale: 0.96 }}
              transition={spring}
            >
              {saving ? "Enregistrement..." : isEdit ? "Modifier" : "Enregistrer"}
            </motion.button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
