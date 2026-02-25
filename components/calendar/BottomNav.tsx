"use client";

import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { CalendarDays, Columns3, Grid3X3, Settings } from "lucide-react";
import type { CalendarView } from "@/lib/types";

interface Props {
  view: CalendarView;
  onViewChange: (v: CalendarView) => void;
}

const items: { id: CalendarView | "settings"; label: string; icon: typeof CalendarDays }[] = [
  { id: "day", label: "Jour", icon: CalendarDays },
  { id: "week", label: "Semaine", icon: Columns3 },
  { id: "month", label: "Mois", icon: Grid3X3 },
  { id: "settings", label: "Paramètres", icon: Settings },
];

const spring = { type: "spring" as const, stiffness: 500, damping: 30 };

export function BottomNav({ view, onViewChange }: Props) {
  const router = useRouter();

  return (
    <nav
      className="flex shrink-0 items-center bg-white sm:hidden"
      style={{
        height: 64,
        paddingBottom: "env(safe-area-inset-bottom)",
        boxShadow: "0 -1px 3px rgba(60,64,67,0.08)",
      }}
    >
      {items.map((item) => {
        const active = item.id !== "settings" && view === item.id;
        const Icon = item.icon;
        return (
          <button
            key={item.id}
            onClick={() => {
              if (item.id === "settings") { router.push("/settings"); return; }
              onViewChange(item.id as CalendarView);
            }}
            className="relative flex flex-1 flex-col items-center gap-0.5 py-2"
          >
            <div className="relative flex h-8 w-16 items-center justify-center">
              {active && (
                <motion.span
                  layoutId="bottomNavPill"
                  className="absolute inset-0 rounded-full"
                  style={{ backgroundColor: "var(--md-sys-color-primary-container)" }}
                  transition={spring}
                />
              )}
              <Icon
                size={20}
                className="relative z-10 transition-colors"
                color={active ? "var(--md-sys-color-primary)" : "#5f6368"}
                strokeWidth={active ? 2.2 : 1.6}
              />
            </div>
            <span
              className="text-[11px] transition-colors"
              style={{
                color: active ? "var(--md-sys-color-primary)" : "#5f6368",
                fontWeight: active ? 600 : 500,
              }}
            >
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
