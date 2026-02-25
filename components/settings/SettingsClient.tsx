"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, LogOut, Check, Trash2, Bell, BellOff, AlertTriangle } from "lucide-react";

interface UserProfile {
  id: string;
  email: string;
  displayName: string | null;
  timezone: string;
}

interface Props {
  user: UserProfile;
}

const TIMEZONES = [
  "Europe/Paris", "Europe/London", "Europe/Berlin", "Europe/Madrid",
  "Europe/Rome", "Europe/Brussels", "Europe/Zurich",
  "America/New_York", "America/Chicago", "America/Los_Angeles",
  "America/Toronto", "America/Sao_Paulo",
  "Asia/Tokyo", "Asia/Shanghai", "Asia/Dubai", "Asia/Kolkata",
  "Africa/Lagos", "Africa/Cairo", "Africa/Casablanca", "Africa/Johannesburg",
  "Pacific/Auckland", "Australia/Sydney",
];

const spring = { type: "spring" as const, stiffness: 400, damping: 30 };

export function SettingsClient({ user }: Props) {
  const router = useRouter();

  const [displayName, setDisplayName] = useState(user.displayName ?? "");
  const [timezone, setTimezone] = useState(user.timezone);
  const [profileMsg, setProfileMsg] = useState<{ text: string; error: boolean } | null>(null);
  const [profileSaving, setProfileSaving] = useState(false);

  const [curPwd, setCurPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [pwdMsg, setPwdMsg] = useState<{ text: string; error: boolean } | null>(null);
  const [pwdSaving, setPwdSaving] = useState(false);

  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileSaving(true);
    setProfileMsg(null);
    try {
      const res = await fetch("/api/settings/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName, timezone }),
      });
      const data = await res.json();
      if (!res.ok) setProfileMsg({ text: data.error, error: true });
      else setProfileMsg({ text: "Profil mis à jour", error: false });
    } catch { setProfileMsg({ text: "Erreur réseau", error: true }); }
    finally { setProfileSaving(false); }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    if (newPwd !== confirmPwd) {
      setPwdMsg({ text: "Les mots de passe ne correspondent pas", error: true });
      return;
    }
    if (newPwd.length < 6) {
      setPwdMsg({ text: "6 caractères minimum", error: true });
      return;
    }
    setPwdSaving(true);
    setPwdMsg(null);
    try {
      const res = await fetch("/api/settings/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: curPwd, newPassword: newPwd }),
      });
      const data = await res.json();
      if (!res.ok) setPwdMsg({ text: data.error, error: true });
      else {
        setPwdMsg({ text: "Mot de passe modifié", error: false });
        setCurPwd(""); setNewPwd(""); setConfirmPwd("");
      }
    } catch { setPwdMsg({ text: "Erreur réseau", error: true }); }
    finally { setPwdSaving(false); }
  }

  async function deleteAccount() {
    setDeleting(true);
    try {
      const res = await fetch("/api/settings/delete-account", { method: "DELETE" });
      if (res.ok) router.push("/login");
    } catch { /* silencieux */ }
    finally { setDeleting(false); }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  const initial = (user.displayName ?? user.email ?? "?").trim().charAt(0).toUpperCase() || "?";

  return (
    <div className="min-h-[100dvh] bg-[#f8f9fa]">
      <header className="flex items-center gap-3 border-b border-[#e0e0e0] bg-white px-4 py-3 sm:px-6">
        <button onClick={() => router.push("/calendar")} className="md3-icon-btn shrink-0" aria-label="Retour">
          <ArrowLeft size={22} color="#5f6368" />
        </button>
        <h1 className="text-[20px] sm:text-[22px] font-normal text-[#3c4043]">Paramètres</h1>
      </header>

      <div className="mx-auto max-w-2xl space-y-4 p-4 sm:p-6">
        <motion.section className="rounded-2xl bg-white p-5 sm:p-6 shadow-sm" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay: 0 }}>
          <div className="mb-5 flex items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--md-sys-color-primary)] text-xl font-semibold text-white">
              {initial}
            </span>
            <div>
              <p className="text-[16px] font-medium text-[#202124]">{user.displayName || user.email}</p>
              <p className="text-[13px] text-[#5f6368]">{user.email}</p>
            </div>
          </div>

          <form onSubmit={saveProfile} className="space-y-4">
            <div>
              <label className="md3-label">Nom d&apos;affichage</label>
              <input className="md3-input" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Ex: Williams" />
            </div>
            <div>
              <label className="md3-label">Fuseau horaire</label>
              <select className="md3-input" value={timezone} onChange={(e) => setTimezone(e.target.value)}>
                {TIMEZONES.map((tz) => <option key={tz} value={tz}>{tz.replace(/_/g, " ")}</option>)}
              </select>
            </div>
            <div>
              <label className="md3-label">Email</label>
              <input className="md3-input opacity-60" value={user.email} disabled />
            </div>
            {profileMsg && (
              <p className="text-[13px]" style={{ color: profileMsg.error ? "#d93025" : "#188038" }}>{profileMsg.text}</p>
            )}
            <motion.button type="submit" disabled={profileSaving} className="md3-btn-filled" whileTap={{ scale: 0.96 }} transition={spring}>
              {profileSaving ? "Enregistrement..." : "Enregistrer"}
            </motion.button>
          </form>
        </motion.section>

        <motion.section className="rounded-2xl bg-white p-5 sm:p-6 shadow-sm" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay: 0.05 }}>
          <h2 className="mb-4 text-[16px] font-medium text-[#202124]">Changer le mot de passe</h2>
          <form onSubmit={changePassword} className="space-y-4">
            <div>
              <label className="md3-label">Mot de passe actuel</label>
              <input type="password" className="md3-input" value={curPwd} onChange={(e) => setCurPwd(e.target.value)} required />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="md3-label">Nouveau mot de passe</label>
                <input type="password" className="md3-input" value={newPwd} onChange={(e) => setNewPwd(e.target.value)} placeholder="6 caractères min." required />
              </div>
              <div>
                <label className="md3-label">Confirmer</label>
                <input type="password" className="md3-input" value={confirmPwd} onChange={(e) => setConfirmPwd(e.target.value)} required />
              </div>
            </div>
            {pwdMsg && (
              <p className="text-[13px]" style={{ color: pwdMsg.error ? "#d93025" : "#188038" }}>{pwdMsg.text}</p>
            )}
            <motion.button type="submit" disabled={pwdSaving} className="md3-btn-filled" whileTap={{ scale: 0.96 }} transition={spring}>
              {pwdSaving ? "Modification..." : "Modifier le mot de passe"}
            </motion.button>
          </form>
        </motion.section>

        <motion.section className="rounded-2xl bg-white p-5 sm:p-6 shadow-sm" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay: 0.1 }}>
          <h2 className="mb-4 text-[16px] font-medium text-[#202124]">Notifications</h2>
          <NotificationToggle />
        </motion.section>

        <motion.section className="rounded-2xl bg-white p-5 sm:p-6 shadow-sm" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay: 0.15 }}>
          <h2 className="mb-4 text-[16px] font-medium text-[#202124]">Session</h2>
          <button onClick={logout} className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-[14px] font-medium text-[#d93025] hover:bg-[#fce8e6] transition-colors">
            <LogOut size={18} />
            Se déconnecter
          </button>
        </motion.section>

        <motion.section className="rounded-2xl border border-[#fce8e6] bg-white p-5 sm:p-6 shadow-sm" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay: 0.2 }}>
          <h2 className="mb-2 flex items-center gap-2 text-[16px] font-medium text-[#d93025]">
            <AlertTriangle size={18} />
            Zone dangereuse
          </h2>
          <p className="mb-4 text-[13px] text-[#5f6368]">La suppression du compte est irréversible. Tous tes calendriers, événements et tâches seront supprimés.</p>
          {!deleteConfirm ? (
            <button
              onClick={() => setDeleteConfirm(true)}
              className="flex items-center gap-2 rounded-xl border border-[#d93025] px-4 py-2 text-[14px] font-medium text-[#d93025] hover:bg-[#fce8e6] transition-colors"
            >
              <Trash2 size={16} />
              Supprimer mon compte
            </button>
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <p className="text-[13px] font-medium text-[#d93025]">Es-tu sûr ? Cette action est irréversible.</p>
              <div className="flex gap-2">
                <button onClick={() => setDeleteConfirm(false)} className="rounded-xl px-4 py-2 text-[14px] font-medium text-[#5f6368] hover:bg-[#f1f3f4] transition-colors">
                  Annuler
                </button>
                <button onClick={deleteAccount} disabled={deleting} className="rounded-xl bg-[#d93025] px-4 py-2 text-[14px] font-medium text-white hover:bg-[#c5221f] transition-colors disabled:opacity-50">
                  {deleting ? "Suppression..." : "Confirmer la suppression"}
                </button>
              </div>
            </div>
          )}
        </motion.section>
      </div>
    </div>
  );
}

function NotificationToggle() {
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">(
    typeof window !== "undefined" && "Notification" in window ? Notification.permission : "unsupported"
  );

  async function requestNotif() {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    const perm = await Notification.requestPermission();
    setPermission(perm);
  }

  if (permission === "unsupported") {
    return (
      <div className="flex items-center gap-2 text-[13px] text-[#5f6368]">
        <BellOff size={16} />
        Les notifications ne sont pas supportées par ton navigateur.
      </div>
    );
  }

  if (permission === "granted") {
    return (
      <div className="flex items-center gap-3">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#e6f4ea]">
          <Check size={16} color="#188038" strokeWidth={2.5} />
        </span>
        <p className="text-[14px] text-[#202124]">Notifications activées</p>
      </div>
    );
  }

  if (permission === "denied") {
    return (
      <div className="flex items-center gap-2 text-[13px] text-[#5f6368]">
        <BellOff size={16} />
        Les notifications sont bloquées. Modifie les permissions dans les paramètres de ton navigateur.
      </div>
    );
  }

  return (
    <button onClick={requestNotif} className="md3-btn-filled flex items-center gap-2" style={{ padding: "8px 20px" }}>
      <Bell size={16} />
      Activer les notifications
    </button>
  );
}
