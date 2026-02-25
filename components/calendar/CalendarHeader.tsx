"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import {
  Menu, ChevronLeft, ChevronRight, Plus,
  MoreVertical, Settings, LogOut, Calendar,
  PenLine, Sparkles,
} from "lucide-react";
import type { CalendarView, CalendarUser } from "@/lib/types";
import { formatDateRange } from "@/lib/date-utils";

interface Props {
  view: CalendarView;
  currentDate: Date;
  onViewChange: (v: CalendarView) => void;
  onNavigate: (dir: -1 | 0 | 1) => void;
  onCreate: () => void;
  onToggleSidebar: () => void;
  user: CalendarUser;
  hasAi?: boolean;
  createMenuOpen?: boolean;
  onCreateManual?: () => void;
  onCreateAi?: () => void;
  onCloseCreateMenu?: () => void;
}

const views: { id: CalendarView; label: string }[] = [
  { id: "day", label: "Jour" },
  { id: "week", label: "Semaine" },
  { id: "month", label: "Mois" },
];

const spring = { type: "spring" as const, stiffness: 500, damping: 30 };

export function CalendarHeader({
  view, currentDate, onViewChange, onNavigate, onCreate, onToggleSidebar, user,
  hasAi, createMenuOpen, onCreateManual, onCreateAi, onCloseCreateMenu,
}: Props) {
  const router = useRouter();
  const initial = (user.displayName ?? user.email ?? "?").trim().charAt(0).toUpperCase() || "?";

  const [mobileMenu, setMobileMenu] = useState(false);
  const [userMenu, setUserMenu] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenu(false);
      }
    }
    if (userMenu) document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [userMenu]);

  function handleLogout() {
    fetch("/api/auth/logout", { method: "POST" }).then(() => router.push("/login"));
  }

  return (
    <>
      <header className="flex items-center border-b border-[#e0e0e0] bg-white px-2 sm:px-3" style={{ height: "var(--cal-header-height)" }}>
        <button onClick={onToggleSidebar} className="md3-icon-btn shrink-0" aria-label="Sidebar">
          <Menu size={22} color="#5f6368" />
        </button>

        <div className="ml-1 mr-2 flex items-center gap-2 shrink-0 sm:mr-6">
          <span className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-[var(--md-sys-color-primary)] shadow-sm">
            <Calendar size={20} color="white" strokeWidth={2.2} />
          </span>
          <span className="hidden text-[22px] font-normal text-[#3c4043] lg:block">Mon Agenda</span>
        </div>

        <motion.button
          onClick={() => onNavigate(0)}
          className="mr-1 sm:mr-3 shrink-0 rounded-full border border-[#dadce0] px-3 sm:px-5 py-[6px] text-[13px] sm:text-[14px] font-medium text-[#3c4043] hover:bg-[#f1f3f4]"
          whileTap={{ scale: 0.96 }}
          transition={spring}
        >
          <span className="hidden sm:inline">Aujourd&apos;hui</span>
          <span className="sm:hidden">Auj.</span>
        </motion.button>

        <motion.button onClick={() => onNavigate(-1)} className="md3-icon-btn shrink-0" whileTap={{ scale: 0.85 }} transition={spring}>
          <ChevronLeft size={20} color="#5f6368" />
        </motion.button>
        <motion.button onClick={() => onNavigate(1)} className="md3-icon-btn shrink-0" whileTap={{ scale: 0.85 }} transition={spring}>
          <ChevronRight size={20} color="#5f6368" />
        </motion.button>

        <h1 className="ml-2 sm:ml-4 min-w-0 truncate text-[16px] sm:text-[22px] font-normal text-[#3c4043]">
          {formatDateRange(currentDate, view)}
        </h1>

        <div className="ml-auto flex items-center gap-1 sm:gap-2 shrink-0">
          {/* Sélecteur de vue desktop */}
          <div className="hidden items-center rounded-lg border border-[#dadce0] overflow-hidden md:flex">
            {views.map((v) => (
              <button
                key={v.id}
                onClick={() => onViewChange(v.id)}
                className="relative px-4 py-[6px] text-[13px] font-medium transition-colors"
                style={{
                  color: view === v.id ? "var(--md-sys-color-primary)" : "#5f6368",
                  background: view === v.id ? "var(--md-sys-color-primary-container)" : "transparent",
                }}
              >
                {v.label}
              </button>
            ))}
          </div>

          {/* FAB Créer — desktop */}
          <div className="relative hidden sm:block">
            <motion.button
              onClick={onCreate}
              className="flex items-center gap-2 rounded-2xl bg-white px-5 py-3 text-[14px] font-medium text-[#3c4043] shadow-md hover:shadow-lg"
              whileHover={{ scale: 1.02, y: -1 }}
              whileTap={{ scale: 0.96 }}
              transition={spring}
            >
              <Plus size={22} color="var(--md-sys-color-primary)" strokeWidth={2.5} />
              <span className="hidden lg:inline">Créer</span>
            </motion.button>

            <AnimatePresence>
              {hasAi && createMenuOpen && (
                <>
                  <motion.div
                    className="fixed inset-0 z-40"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={onCloseCreateMenu}
                  />
                  <motion.div
                    className="absolute right-0 top-14 z-50 w-56 overflow-hidden rounded-2xl bg-white shadow-xl ring-1 ring-black/5"
                    initial={{ opacity: 0, y: -8, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.95 }}
                    transition={{ duration: 0.15 }}
                  >
                    <div className="p-1.5">
                      <button
                        onClick={onCreateManual}
                        className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-[14px] text-[#3c4043] transition-colors hover:bg-[#f1f3f4]"
                      >
                        <PenLine size={18} className="text-[#5f6368]" />
                        Créer manuellement
                      </button>
                      <button
                        onClick={onCreateAi}
                        className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-[14px] text-[#8b5e34] transition-colors hover:bg-[#fdf6ef]"
                      >
                        <Sparkles size={18} className="text-[#8b5e34]" />
                        Planifier avec l&apos;IA
                      </button>
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>

          {/* Menu trois points — mobile uniquement */}
          <button onClick={() => setMobileMenu((p) => !p)} className="md3-icon-btn shrink-0 md:hidden" aria-label="Menu">
            <MoreVertical size={20} color="#5f6368" />
          </button>

          {/* Avatar — ouvre le menu utilisateur sur toutes tailles */}
          <div className="relative hidden sm:block" ref={userMenuRef}>
            <motion.button
              onClick={() => setUserMenu((p) => !p)}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--md-sys-color-primary)] text-[13px] font-semibold text-white transition-shadow hover:shadow-md"
              whileTap={{ scale: 0.92 }}
              transition={spring}
              title={user.displayName ?? user.email ?? "Compte"}
            >
              {initial}
            </motion.button>

            <AnimatePresence>
              {userMenu && (
                <motion.div
                  className="absolute right-0 top-12 z-50 w-72 overflow-hidden rounded-2xl bg-white shadow-xl ring-1 ring-black/5"
                  initial={{ opacity: 0, y: -8, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.95 }}
                  transition={{ duration: 0.15 }}
                >
                  <div className="flex items-center gap-3 px-5 py-4">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--md-sys-color-primary)] text-base font-semibold text-white">
                      {initial}
                    </span>
                    <div className="min-w-0">
                      {user.displayName && (
                        <p className="truncate text-[14px] font-medium text-[#202124]">{user.displayName}</p>
                      )}
                      <p className="truncate text-[13px] text-[#5f6368]">{user.email}</p>
                    </div>
                  </div>

                  <div className="border-t border-[#e0e0e0] p-1.5">
                    <button
                      onClick={() => { setUserMenu(false); router.push("/settings"); }}
                      className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-[14px] text-[#3c4043] transition-colors hover:bg-[#f1f3f4]"
                    >
                      <Settings size={18} color="#5f6368" />
                      Paramètres
                    </button>
                    <button
                      onClick={() => { setUserMenu(false); handleLogout(); }}
                      className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-[14px] text-[#d93025] transition-colors hover:bg-[#fce8e6]"
                    >
                      <LogOut size={18} />
                      Déconnexion
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      {/* Menu déroulant mobile */}
      <AnimatePresence>
        {mobileMenu && (
          <>
            <motion.div
              className="fixed inset-0 z-40 md:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenu(false)}
            />
            <motion.div
              className="fixed right-2 z-50 w-52 overflow-hidden rounded-2xl bg-white shadow-xl ring-1 ring-black/5 md:hidden"
              style={{ top: "calc(var(--cal-header-height) + 4px)" }}
              initial={{ opacity: 0, y: -8, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.95 }}
              transition={{ duration: 0.15 }}
            >
              <div className="flex items-center gap-3 border-b border-[#e0e0e0] px-4 py-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--md-sys-color-primary)] text-xs font-semibold text-white">
                  {initial}
                </span>
                <span className="truncate text-[13px] text-[#3c4043]">{user.displayName ?? user.email}</span>
              </div>

              <div className="border-b border-[#e0e0e0] p-1.5">
                {views.map((v) => (
                  <button
                    key={v.id}
                    onClick={() => { onViewChange(v.id); setMobileMenu(false); }}
                    className="flex w-full items-center rounded-xl px-4 py-2.5 text-[14px] text-left transition-colors"
                    style={{
                      color: view === v.id ? "var(--md-sys-color-primary)" : "#3c4043",
                      background: view === v.id ? "var(--md-sys-color-primary-container)" : "transparent",
                      fontWeight: view === v.id ? 500 : 400,
                    }}
                  >
                    {v.label}
                  </button>
                ))}
              </div>

              <div className="p-1.5">
                <button
                  onClick={() => { router.push("/settings"); setMobileMenu(false); }}
                  className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-[14px] text-[#3c4043] hover:bg-[#f1f3f4]"
                >
                  <Settings size={18} color="#5f6368" />
                  Paramètres
                </button>
                <button
                  onClick={() => { setMobileMenu(false); handleLogout(); }}
                  className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-[14px] text-[#d93025] hover:bg-[#fce8e6]"
                >
                  <LogOut size={18} />
                  Déconnexion
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
