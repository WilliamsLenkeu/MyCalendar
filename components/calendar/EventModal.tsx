"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X, Clock, Calendar, AlignLeft, Repeat, MapPin, Type,
  Sparkles, Loader2, Send, ArrowLeft, Check,
} from "lucide-react";
import type { CalendarData, EventData, CreateMode } from "@/lib/types";
import { toDatetimeLocalValue, getDatetimeLocalMin } from "@/lib/date-utils";

interface SavePayload {
  title: string;
  description: string;
  startDateTime: string;
  endDateTime: string;
  calendarId: string;
  recurrenceType: string;
  location: string;
}

interface AiSuggestion {
  slot: string;
  reason: string;
}

interface Props {
  calendars: CalendarData[];
  defaultStart?: Date;
  defaultEnd?: Date;
  editEvent?: EventData;
  hasAi?: boolean;
  mode?: CreateMode;
  onSave: (data: SavePayload) => void;
  onClose: () => void;
}

const spring = { type: "spring" as const, stiffness: 400, damping: 30 };

const REASON_LABELS: Record<string, string> = {
  M_prod: "Matin productif",
  A_prod: "Après-midi productif",
  free_slot: "Créneau libre",
  avoid_conflict: "Sans conflit",
  habit_match: "Selon vos habitudes",
  avoid_meeting_late: "Éviter réunion tardive",
};

type AiStep = "describe" | "review";

export function EventModal({
  calendars, defaultStart, defaultEnd, editEvent, hasAi, mode = "manual", onSave, onClose,
}: Props) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const describeRef = useRef<HTMLTextAreaElement>(null);
  const isEdit = !!editEvent;
  const isAiMode = mode === "ai" && !isEdit;

  const [aiStep, setAiStep] = useState<AiStep>("describe");
  const [aiDescription, setAiDescription] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiGenerated, setAiGenerated] = useState(false);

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

  const [suggestions, setSuggestions] = useState<AiSuggestion[]>([]);
  const [suggestLoading, setSuggestLoading] = useState(false);
  const [suggestError, setSuggestError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (isAiMode && aiStep === "describe") {
      setTimeout(() => describeRef.current?.focus(), 100);
    } else if (!isAiMode || aiStep === "review") {
      setTimeout(() => titleRef.current?.focus(), 100);
    }
  }, [isAiMode, aiStep]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function planWithAi() {
    if (!aiDescription.trim()) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch("/api/ai/plan-event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description: aiDescription.trim(),
          targetDate: new Date().toISOString().slice(0, 10),
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({ error: "Erreur" }));
        setAiError(data.error ?? "Erreur IA");
        return;
      }
      const data = await res.json();
      setTitle(data.title ?? "");
      setDescription(data.description ?? "");
      setLocation(data.location ?? "");
      if (data.startDateTime) setStartDT(toDatetimeLocalValue(new Date(data.startDateTime)));
      if (data.endDateTime) setEndDT(toDatetimeLocalValue(new Date(data.endDateTime)));
      setAiGenerated(true);
      setAiStep("review");
      setShowMore(!!(data.description));
    } catch {
      setAiError("Erreur réseau");
    } finally {
      setAiLoading(false);
    }
  }

  async function requestSuggestions() {
    if (!title.trim()) return;
    setSuggestLoading(true);
    setSuggestError(null);
    setSuggestions([]);
    try {
      const start = new Date(startDT);
      const end = new Date(endDT);
      const duration = Math.max(30, Math.round((end.getTime() - start.getTime()) / 60000));
      const res = await fetch("/api/ai/suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          duration,
          targetDate: start.toISOString().slice(0, 10),
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({ error: "Erreur" }));
        setSuggestError(data.error ?? "Erreur IA");
        return;
      }
      const data: AiSuggestion[] = await res.json();
      setSuggestions(Array.isArray(data) ? data : []);
    } catch {
      setSuggestError("Erreur réseau");
    } finally {
      setSuggestLoading(false);
    }
  }

  function applySuggestion(slot: string) {
    const [startStr, endStr] = slot.split("-");
    if (!startStr || !endStr) return;
    const baseDate = startDT.slice(0, 10);
    setStartDT(`${baseDate}T${startStr}`);
    setEndDT(`${baseDate}T${endStr}`);
    setSuggestions([]);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const startDate = new Date(startDT);
    if (!isEdit && startDate.getTime() < Date.now()) {
      setFormError("La date et l'heure de début ne peuvent pas être dans le passé");
      return;
    }
    if (isEdit && startDate.getTime() < Date.now()) {
      const origStart = new Date(editEvent.startDateTime);
      if (Math.abs(startDate.getTime() - origStart.getTime()) > 60_000) {
        setFormError("La date et l'heure de début ne peuvent pas être dans le passé");
        return;
      }
    }
    setFormError(null);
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
  const showDescribeStep = isAiMode && aiStep === "describe";
  const showFormStep = !isAiMode || aiStep === "review";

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

        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-2 pb-3 sm:px-6 sm:pt-5">
          <div className="flex items-center gap-2">
            {isAiMode && aiStep === "review" && (
              <button
                onClick={() => setAiStep("describe")}
                className="md3-icon-btn"
                style={{ width: 36, height: 36 }}
              >
                <ArrowLeft size={20} color="#5f6368" />
              </button>
            )}
            <h2 className="text-[18px] sm:text-[20px] font-medium text-[#202124]">
              {isEdit
                ? "Modifier l\u2019événement"
                : isAiMode
                  ? showDescribeStep ? "Planifier avec l\u2019IA" : "Vérifier et enregistrer"
                  : "Nouvel événement"}
            </h2>
          </div>
          <button onClick={onClose} className="md3-icon-btn" style={{ width: 36, height: 36 }}>
            <X size={20} color="#5f6368" />
          </button>
        </div>

        <AnimatePresence mode="wait">
          {/* Étape 1 IA : description libre */}
          {showDescribeStep && (
            <motion.div
              key="describe"
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              transition={{ duration: 0.2 }}
              className="px-5 sm:px-6 pb-6"
            >
              <div className="mb-4 flex items-center gap-3 rounded-xl bg-[#fdf6ef] px-4 py-3">
                <Sparkles size={20} className="shrink-0 text-[#8b5e34]" />
                <p className="text-[13px] text-[#5a3e1e]">
                  Décrivez votre tâche librement. L&apos;IA choisira le meilleur créneau selon vos habitudes.
                </p>
              </div>

              <textarea
                ref={describeRef}
                value={aiDescription}
                onChange={(e) => setAiDescription(e.target.value)}
                rows={4}
                placeholder="Ex: Réunion d'équipe demain matin pour discuter du sprint, environ 1h..."
                className="w-full rounded-xl border border-[#dadce0] bg-[#f8f9fa] px-4 py-3 text-[15px] text-[#202124] outline-none placeholder:text-[#9aa0a6] transition-colors focus:border-[var(--md-sys-color-primary)] focus:bg-white resize-none"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) planWithAi();
                }}
              />

              {aiError && (
                <p className="mt-2 text-[13px] text-[#d93025]">{aiError}</p>
              )}

              <div className="mt-4 flex items-center justify-between">
                <p className="text-[11px] text-[#9aa0a6]">Ctrl+Entrée pour envoyer</p>
                <motion.button
                  type="button"
                  onClick={planWithAi}
                  disabled={aiLoading || aiDescription.trim().length < 3}
                  className="inline-flex items-center gap-2 rounded-2xl bg-[var(--md-sys-color-primary)] px-5 py-2.5 text-[14px] font-medium text-white disabled:opacity-40"
                  whileTap={{ scale: 0.96 }}
                  transition={spring}
                >
                  {aiLoading ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <Send size={16} />
                  )}
                  {aiLoading ? "Analyse en cours..." : "Planifier"}
                </motion.button>
              </div>
            </motion.div>
          )}

          {/* Formulaire standard (manuel ou review IA) */}
          {showFormStep && (
            <motion.div
              key="form"
              initial={isAiMode ? { opacity: 0, x: 30 } : { opacity: 1 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 30 }}
              transition={{ duration: 0.2 }}
            >
              {aiGenerated && (
                <div className="mx-5 sm:mx-6 mb-3 flex items-center gap-2 rounded-xl bg-[#e6f4ea] px-4 py-2.5">
                  <Check size={16} className="shrink-0 text-[#188038]" />
                  <p className="text-[12px] text-[#188038] font-medium">
                    Proposé par l&apos;IA — Modifiez ce que vous voulez avant d&apos;enregistrer.
                  </p>
                </div>
              )}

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

                  {formError && (
                    <p className="text-[13px] text-[#d93025]">{formError}</p>
                  )}
                  <div className="flex items-start gap-3 pt-4">
                    <Clock size={18} className="mt-3 shrink-0 text-[#5f6368]" />
                    <div className="flex-1 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div>
                        <label className="md3-label">Début</label>
                        <input
                          type="datetime-local"
                          value={startDT}
                          onChange={(e) => { setStartDT(e.target.value); setFormError(null); }}
                          min={!isEdit ? getDatetimeLocalMin() : undefined}
                          className="md3-input"
                          style={{ fontSize: 13 }}
                          required
                        />
                      </div>
                      <div>
                        <label className="md3-label">Fin</label>
                        <input
                          type="datetime-local"
                          value={endDT}
                          onChange={(e) => setEndDT(e.target.value)}
                          min={startDT}
                          className="md3-input"
                          style={{ fontSize: 13 }}
                          required
                        />
                      </div>
                    </div>
                  </div>

                  {hasAi && !isEdit && !aiGenerated && (
                    <div className="pt-2 pl-8">
                      <button
                        type="button"
                        onClick={requestSuggestions}
                        disabled={suggestLoading || !title.trim()}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#e0e0e0] px-3 py-1.5 text-[12px] font-medium text-[#8b5e34] hover:bg-[#fdf6ef] transition-colors disabled:opacity-40"
                      >
                        {suggestLoading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                        {suggestLoading ? "Analyse..." : "Suggérer un créneau"}
                      </button>

                      {suggestError && (
                        <p className="mt-1.5 text-[11px] text-[#d93025]">{suggestError}</p>
                      )}

                      {suggestions.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {suggestions.map((s, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={() => applySuggestion(s.slot)}
                              className="inline-flex items-center gap-1 rounded-full bg-[#fdf6ef] border border-[#e8d5c0] px-2.5 py-1 text-[12px] font-medium text-[#8b5e34] hover:bg-[#f5e6d3] transition-colors"
                            >
                              <Clock size={12} />
                              {s.slot}
                              <span className="text-[10px] text-[#a07850]">
                                {REASON_LABELS[s.reason] ?? s.reason}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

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
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}
