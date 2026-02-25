"use client";

import { motion } from "framer-motion";
import { Clock } from "lucide-react";
import type { EventData } from "@/lib/types";

interface Props {
  event: EventData;
  top: number;
  height: number;
  onClick?: (event: EventData) => void;
}

export function EventBlock({ event, top, height, onClick }: Props) {
  const color = event.calendar?.color ?? "var(--md-sys-color-primary)";
  const startTime = new Date(event.startDateTime).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  const endTime = new Date(event.endDateTime).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  const compact = height < 30;
  const medium = height >= 30 && height < 50;

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 500, damping: 35 }}
      className="absolute left-1 right-1 cursor-pointer overflow-hidden rounded-lg transition-shadow hover:shadow-md group"
      style={{
        top,
        height: Math.max(height, 20),
        backgroundColor: color,
        zIndex: 1,
      }}
      onClick={(e) => { e.stopPropagation(); onClick?.(event); }}
    >
      <div
        className="h-full px-2 py-1"
        style={{ fontSize: compact ? 10 : medium ? 11 : 12, lineHeight: "1.35" }}
      >
        <p className="truncate font-semibold text-white">{event.title}</p>
        {!compact && (
          <p className="flex items-center gap-1 truncate text-white/80">
            {!medium && <Clock size={10} />}
            {startTime} – {endTime}
          </p>
        )}
      </div>
      <div className="absolute left-0 top-0 bottom-0 w-[3px] rounded-l-lg" style={{ backgroundColor: "rgba(0,0,0,0.15)" }} />
    </motion.div>
  );
}
