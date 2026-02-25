"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Check } from "lucide-react";
import type { CalendarData } from "@/lib/types";

interface Props {
  calendars: CalendarData[];
  visibleCalendarIds: Set<string>;
  onToggle: (id: string) => void;
  onRefresh: () => void;
}

export function CalendarList({ calendars, visibleCalendarIds, onToggle, onRefresh }: Props) {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [color, setColor] = useState("#8b5e34");
  const [saving, setSaving] = useState(false);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/calendars", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), color }),
      });
      if (res.ok) { setName(""); setShowForm(false); onRefresh(); }
    } catch { /* silencieux */ }
    finally { setSaving(false); }
  }

  return (
    <div className="px-4 py-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5f6368]">
          Mes calendriers
        </span>
        <motion.button
          onClick={() => setShowForm((p) => !p)}
          className="md3-icon-btn"
          style={{ width: 28, height: 28 }}
          whileTap={{ scale: 0.85 }}
          animate={{ rotate: showForm ? 45 : 0 }}
          transition={{ type: "spring", stiffness: 500, damping: 25 }}
        >
          <Plus size={14} strokeWidth={2.5} />
        </motion.button>
      </div>

      {calendars.length === 0 && (
        <p className="py-2 text-[12px] text-[#5f6368]">Aucun calendrier</p>
      )}

      <ul className="space-y-0.5">
        {calendars.map((cal) => {
          const visible = visibleCalendarIds.has(cal.id);
          return (
            <li key={cal.id}>
              <button
                onClick={() => onToggle(cal.id)}
                className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-[14px] transition-colors hover:bg-[#f1f3f4]"
              >
                <span
                  className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded"
                  style={{
                    backgroundColor: visible ? cal.color : "transparent",
                    border: visible ? "none" : `2px solid ${cal.color}`,
                  }}
                >
                  {visible && <Check size={11} color="white" strokeWidth={3} />}
                </span>
                <span className="truncate" style={{ color: "#3c4043", opacity: visible ? 1 : 0.5 }}>
                  {cal.name}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <AnimatePresence>
        {showForm && (
          <motion.form
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
            className="overflow-hidden"
            onSubmit={handleAdd}
          >
            <div className="mt-3 space-y-2">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nom du calendrier"
                className="md3-input"
                style={{ padding: "8px 12px" }}
                autoFocus
              />
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="h-8 w-8 cursor-pointer rounded border border-[#dadce0]"
                />
                <button type="submit" disabled={saving} className="md3-btn-filled" style={{ padding: "6px 16px", fontSize: 12 }}>
                  Ajouter
                </button>
              </div>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
