"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  X, Clock, MapPin, Calendar, AlignLeft,
  Repeat, Pencil, Trash2,
} from "lucide-react";
import type { EventData } from "@/lib/types";

interface Props {
  event: EventData;
  onEdit: () => void;
  onDelete: (id: string) => Promise<void>;
  onClose: () => void;
}

const spring = { type: "spring" as const, stiffness: 400, damping: 30 };

const RECURRENCE_LABELS: Record<string, string> = {
  DAILY: "Tous les jours",
  WEEKLY: "Toutes les semaines",
  MONTHLY: "Tous les mois",
};

function formatDateTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }) + " à " + d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

function formatTimeRange(start: string, end: string) {
  const s = new Date(start);
  const e = new Date(end);
  const sameDay = s.toDateString() === e.toDateString();

  const dateStr = s.toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const startTime = s.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  const endTime = e.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

  if (sameDay) return `${dateStr}\n${startTime} – ${endTime}`;
  return `${formatDateTime(start)} – ${formatDateTime(end)}`;
}

export function EventDetailModal({ event, onEdit, onDelete, onClose }: Props) {
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const color = event.calendar?.color ?? "var(--md-sys-color-primary)";

  async function handleDelete() {
    setDeleting(true);
    await onDelete(event.id);
    setDeleting(false);
  }

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      onClick={onClose}
    >
      <motion.div
        className="absolute inset-0 bg-black/40 backdrop-blur-[2px]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      />

      <motion.div
        className="relative w-full sm:max-w-md overflow-hidden rounded-t-3xl sm:rounded-2xl bg-white shadow-2xl max-h-[90dvh] overflow-y-auto"
        initial={{ y: 60, opacity: 0, scale: 0.97 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 60, opacity: 0, scale: 0.97 }}
        transition={spring}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-center pt-3 pb-1 sm:hidden">
          <span className="h-1 w-10 rounded-full bg-[#dadce0]" />
        </div>

        {/* Barre colorée */}
        <div className="h-2 w-full" style={{ backgroundColor: color }} />

        {/* Header avec actions */}
        <div className="flex items-start justify-between px-5 pt-4 pb-2 sm:px-6">
          <div className="min-w-0 flex-1 pr-2">
            <h2 className="text-[20px] sm:text-[22px] font-medium text-[#202124] leading-tight">
              {event.title}
            </h2>
          </div>
          <div className="flex items-center gap-0.5 shrink-0">
            <button onClick={onEdit} className="md3-icon-btn" style={{ width: 36, height: 36 }} title="Modifier">
              <Pencil size={18} color="#5f6368" />
            </button>
            <button
              onClick={() => setConfirmDelete(true)}
              className="md3-icon-btn" style={{ width: 36, height: 36 }} title="Supprimer"
            >
              <Trash2 size={18} color="#5f6368" />
            </button>
            <button onClick={onClose} className="md3-icon-btn" style={{ width: 36, height: 36 }}>
              <X size={18} color="#5f6368" />
            </button>
          </div>
        </div>

        {/* Contenu */}
        <div className="space-y-4 px-5 pb-6 sm:px-6">
          {/* Horaires */}
          <div className="flex items-start gap-3">
            <Clock size={18} className="mt-0.5 shrink-0 text-[#5f6368]" />
            <p className="whitespace-pre-line text-[14px] text-[#3c4043]">
              {formatTimeRange(event.startDateTime, event.endDateTime)}
            </p>
          </div>

          {/* Lieu */}
          {event.location && (
            <div className="flex items-start gap-3">
              <MapPin size={18} className="mt-0.5 shrink-0 text-[#5f6368]" />
              <p className="text-[14px] text-[#3c4043]">{event.location}</p>
            </div>
          )}

          {/* Calendrier */}
          <div className="flex items-center gap-3">
            <Calendar size={18} className="shrink-0 text-[#5f6368]" />
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full" style={{ backgroundColor: color }} />
              <span className="text-[14px] text-[#3c4043]">{event.calendar?.name}</span>
            </div>
          </div>

          {/* Récurrence */}
          {event.recurrenceType && (
            <div className="flex items-center gap-3">
              <Repeat size={18} className="shrink-0 text-[#5f6368]" />
              <p className="text-[14px] text-[#3c4043]">
                {RECURRENCE_LABELS[event.recurrenceType] ?? event.recurrenceType}
              </p>
            </div>
          )}

          {/* Description */}
          {event.description && (
            <div className="flex items-start gap-3">
              <AlignLeft size={18} className="mt-0.5 shrink-0 text-[#5f6368]" />
              <p className="whitespace-pre-wrap text-[14px] text-[#3c4043] leading-relaxed">
                {event.description}
              </p>
            </div>
          )}
        </div>

        {/* Confirmation de suppression */}
        {confirmDelete && (
          <motion.div
            className="border-t border-[#e0e0e0] px-5 py-4 sm:px-6"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
          >
            <p className="mb-3 text-[14px] text-[#3c4043]">
              Supprimer cet événement ?
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => setConfirmDelete(false)}
                className="md3-btn-text"
              >
                Annuler
              </button>
              <motion.button
                onClick={handleDelete}
                disabled={deleting}
                className="inline-flex items-center gap-2 rounded-full bg-[var(--md-sys-color-error)] px-5 py-2.5 text-[14px] font-medium text-white transition-opacity disabled:opacity-50"
                whileTap={{ scale: 0.96 }}
                transition={spring}
              >
                <Trash2 size={16} />
                {deleting ? "Suppression..." : "Supprimer"}
              </motion.button>
            </div>
          </motion.div>
        )}
      </motion.div>
    </motion.div>
  );
}
