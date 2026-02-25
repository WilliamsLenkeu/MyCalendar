"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, LogOut, Check, Trash2, Bell, BellOff, AlertTriangle,
  Sparkles, Eye, EyeOff, X, BrainCircuit, CalendarDays, ChevronDown,
  ChevronUp, TrendingUp, Clock, BarChart3, Loader2, RefreshCw,
} from "lucide-react";

interface UserProfile {
  id: string;
  email: string;
  displayName: string | null;
  timezone: string;
}

interface AiConfigData {
  provider: "GEMINI" | "MISTRAL" | null;
  hasApiKey: boolean;
}

interface Props {
  user: UserProfile;
  aiConfig: AiConfigData;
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

export function SettingsClient({ user, aiConfig }: Props) {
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

        <AiSection initialConfig={aiConfig} />

        <AiInsightsSection configured={!!(aiConfig.provider && aiConfig.hasApiKey)} />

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

function AiSection({ initialConfig }: { initialConfig: AiConfigData }) {
  const [provider, setProvider] = useState<string>(initialConfig.provider ?? "");
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [hasKey, setHasKey] = useState(initialConfig.hasApiKey);
  const [msg, setMsg] = useState<{ text: string; error: boolean } | null>(null);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);

  const configured = !!provider && hasKey;

  async function saveAiConfig(e: React.FormEvent) {
    e.preventDefault();
    if (!provider) { setMsg({ text: "Choisis un provider", error: true }); return; }
    if (!apiKey && !hasKey) { setMsg({ text: "Saisis ta clé API", error: true }); return; }
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch("/api/settings/ai", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider, apiKey: apiKey || undefined }),
      });
      const data = await res.json();
      if (!res.ok) setMsg({ text: data.error, error: true });
      else {
        setMsg({ text: "Configuration IA enregistrée", error: false });
        setHasKey(true);
        setApiKey("");
      }
    } catch { setMsg({ text: "Erreur réseau", error: true }); }
    finally { setSaving(false); }
  }

  async function removeAiConfig() {
    setRemoving(true);
    setMsg(null);
    try {
      const res = await fetch("/api/settings/ai", { method: "DELETE" });
      if (res.ok) {
        setProvider("");
        setApiKey("");
        setHasKey(false);
        setMsg({ text: "Configuration IA supprimée", error: false });
      }
    } catch { setMsg({ text: "Erreur réseau", error: true }); }
    finally { setRemoving(false); }
  }

  return (
    <motion.section
      className="rounded-2xl bg-white p-5 sm:p-6 shadow-sm"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 400, damping: 30, delay: 0.12 }}
    >
      <div className="mb-4 flex items-center gap-3">
        <Sparkles size={20} color="#8b5e34" />
        <h2 className="text-[16px] font-medium text-[#202124]">Intelligence artificielle</h2>
        <span className={`ml-auto inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
          configured ? "bg-[#e6f4ea] text-[#188038]" : "bg-[#f1f3f4] text-[#5f6368]"
        }`}>
          <span className={`h-1.5 w-1.5 rounded-full ${configured ? "bg-[#188038]" : "bg-[#9aa0a6]"}`} />
          {configured ? "Configuré" : "Non configuré"}
        </span>
      </div>

      <form onSubmit={saveAiConfig} className="space-y-4">
        <div>
          <label className="md3-label">Provider</label>
          <select className="md3-input" value={provider} onChange={(e) => setProvider(e.target.value)}>
            <option value="">— Choisir un provider —</option>
            <option value="GEMINI">Google Gemini</option>
            <option value="MISTRAL">Mistral AI</option>
          </select>
        </div>

        <div>
          <label className="md3-label">Clé API</label>
          <div className="relative">
            <input
              type={showKey ? "text" : "password"}
              className="md3-input pr-10"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={hasKey ? "••••••••  (déjà enregistrée)" : "Colle ta clé API ici"}
            />
            <button
              type="button"
              onClick={() => setShowKey((v) => !v)}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#5f6368] hover:text-[#202124] transition-colors"
              aria-label={showKey ? "Masquer" : "Afficher"}
            >
              {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          <p className="mt-1.5 text-[11px] text-[#5f6368]">
            La clé est chiffrée côté serveur (AES-256-GCM) et n&apos;est jamais exposée.
          </p>
        </div>

        {msg && (
          <p className="text-[13px]" style={{ color: msg.error ? "#d93025" : "#188038" }}>{msg.text}</p>
        )}

        <div className="flex items-center gap-3">
          <motion.button
            type="submit"
            disabled={saving || (!apiKey && !hasKey)}
            className="md3-btn-filled"
            whileTap={{ scale: 0.96 }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
          >
            {saving ? "Enregistrement..." : "Enregistrer"}
          </motion.button>

          {configured && (
            <button
              type="button"
              onClick={removeAiConfig}
              disabled={removing}
              className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-[13px] font-medium text-[#d93025] hover:bg-[#fce8e6] transition-colors disabled:opacity-50"
            >
              <X size={14} />
              {removing ? "Suppression..." : "Supprimer"}
            </button>
          )}
        </div>
      </form>
    </motion.section>
  );
}

interface DailyData {
  date: string;
  stats?: { nbr_taches?: number; duree_totale_min?: number; debut_moyen?: string; fin_moyen?: string };
  categories?: Record<string, { nb?: number; duree_totale?: number }>;
  plages_productives?: { debut?: string; fin?: string; intensite?: string }[];
}

interface ProfileData {
  version?: string;
  periode?: string;
  moyennes?: { nbr_taches_jour?: number; duree_totale_jour?: number; debut_typique?: string; fin_typique?: string };
  repartition_categories?: Record<string, { freq_jour?: number; duree_moy?: number }>;
  plages_productives_typiques?: { debut?: string; fin?: string; score?: number }[];
  regles_inferees?: { cat?: string; contrainte?: string; heure?: string }[];
}

interface InsightsResponse {
  analyses: { date: string; data: DailyData }[];
  profile: { version: string; periode: string; data: ProfileData; updatedAt: string } | null;
}

const CAT_LABELS: Record<string, string> = { R: "Réunions", D: "Dev/Code", A: "Admin", P: "Personnel", O: "Autre" };
const CAT_COLORS: Record<string, string> = {
  R: "bg-blue-100 text-blue-800",
  D: "bg-violet-100 text-violet-800",
  A: "bg-amber-100 text-amber-800",
  P: "bg-emerald-100 text-emerald-800",
  O: "bg-gray-100 text-gray-700",
};
const INTENSITE_DOT: Record<string, string> = { haute: "bg-[#188038]", moyenne: "bg-[#f9ab00]", basse: "bg-[#9aa0a6]" };

function AiInsightsSection({ configured }: { configured: boolean }) {
  const [data, setData] = useState<InsightsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"profile" | "history">("profile");
  const [expandedDay, setExpandedDay] = useState<string | null>(null);

  const fetchInsights = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/ai/insights");
      if (!res.ok) throw new Error("Erreur de chargement");
      setData(await res.json());
    } catch {
      setError("Impossible de charger les données IA");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (configured) fetchInsights();
  }, [configured, fetchInsights]);

  if (!configured) return null;

  return (
    <motion.section
      className="rounded-2xl bg-white p-5 sm:p-6 shadow-sm"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 400, damping: 30, delay: 0.13 }}
    >
      <div className="mb-4 flex items-center gap-3">
        <BrainCircuit size={20} color="#6d28d9" />
        <h2 className="text-[16px] font-medium text-[#202124]">Insights IA</h2>
        <button
          onClick={fetchInsights}
          disabled={loading}
          className="ml-auto p-1.5 rounded-lg text-[#5f6368] hover:bg-[#f1f3f4] transition-colors disabled:opacity-40"
          aria-label="Actualiser"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
        </button>
      </div>

      {loading && !data && (
        <div className="flex items-center justify-center gap-2 py-8 text-[13px] text-[#5f6368]">
          <Loader2 size={18} className="animate-spin" />
          Chargement...
        </div>
      )}

      {error && (
        <p className="text-[13px] text-[#d93025] py-4">{error}</p>
      )}

      {data && !data.profile && data.analyses.length === 0 && (
        <div className="py-6 text-center">
          <p className="text-[13px] text-[#5f6368]">Aucune donnée disponible.</p>
          <p className="mt-1 text-[11px] text-[#9aa0a6]">Les insights apparaîtront après la première analyse quotidienne.</p>
        </div>
      )}

      {data && (data.profile || data.analyses.length > 0) && (
        <>
          <div className="mb-4 flex rounded-xl bg-[#f1f3f4] p-1">
            <button
              onClick={() => setTab("profile")}
              className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 text-[13px] font-medium transition-all ${
                tab === "profile" ? "bg-white text-[#202124] shadow-sm" : "text-[#5f6368]"
              }`}
            >
              <TrendingUp size={14} />
              Profil
            </button>
            <button
              onClick={() => setTab("history")}
              className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 text-[13px] font-medium transition-all ${
                tab === "history" ? "bg-white text-[#202124] shadow-sm" : "text-[#5f6368]"
              }`}
            >
              <CalendarDays size={14} />
              Historique
              {data.analyses.length > 0 && (
                <span className="ml-1 rounded-full bg-[#e8eaed] px-1.5 text-[10px] text-[#5f6368]">{data.analyses.length}j</span>
              )}
            </button>
          </div>

          <AnimatePresence mode="wait">
            {tab === "profile" && (
              <motion.div key="profile" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }} transition={{ duration: 0.15 }}>
                <ProfileView profile={data.profile} />
              </motion.div>
            )}
            {tab === "history" && (
              <motion.div key="history" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} transition={{ duration: 0.15 }}>
                <HistoryView analyses={data.analyses} expandedDay={expandedDay} onToggle={(d) => setExpandedDay(expandedDay === d ? null : d)} />
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
    </motion.section>
  );
}

function ProfileView({ profile }: { profile: InsightsResponse["profile"] }) {
  if (!profile) {
    return (
      <div className="py-4 text-center">
        <p className="text-[13px] text-[#5f6368]">Profil non encore consolidé.</p>
        <p className="mt-1 text-[11px] text-[#9aa0a6]">Il sera généré automatiquement après au moins 2 analyses quotidiennes.</p>
      </div>
    );
  }

  const p = profile.data;
  const updatedLabel = new Date(profile.updatedAt).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

  return (
    <div className="space-y-4">
      <p className="text-[11px] text-[#9aa0a6]">Dernière mise à jour : {updatedLabel}</p>

      {p.moyennes && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <StatCard icon={<BarChart3 size={14} />} label="Tâches/jour" value={String(p.moyennes.nbr_taches_jour ?? "—")} />
          <StatCard icon={<Clock size={14} />} label="Durée/jour" value={p.moyennes.duree_totale_jour ? `${p.moyennes.duree_totale_jour} min` : "—"} />
          <StatCard icon={<TrendingUp size={14} />} label="Début typique" value={p.moyennes.debut_typique ?? "—"} />
          <StatCard icon={<TrendingUp size={14} />} label="Fin typique" value={p.moyennes.fin_typique ?? "—"} />
        </div>
      )}

      {p.repartition_categories && Object.keys(p.repartition_categories).length > 0 && (
        <div>
          <h4 className="mb-2 text-[12px] font-medium text-[#5f6368] uppercase tracking-wide">Répartition</h4>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(p.repartition_categories).map(([cat, v]) => (
              <span key={cat} className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium ${CAT_COLORS[cat] ?? CAT_COLORS.O}`}>
                {CAT_LABELS[cat] ?? cat}
                {v.duree_moy != null && <span className="opacity-70">~{v.duree_moy}min</span>}
              </span>
            ))}
          </div>
        </div>
      )}

      {p.plages_productives_typiques && p.plages_productives_typiques.length > 0 && (
        <div>
          <h4 className="mb-2 text-[12px] font-medium text-[#5f6368] uppercase tracking-wide">Plages productives</h4>
          <div className="space-y-1">
            {p.plages_productives_typiques.map((pl, i) => (
              <div key={i} className="flex items-center gap-2 text-[12px] text-[#3c4043]">
                <Clock size={12} className="shrink-0 text-[#5f6368]" />
                <span className="font-medium">{pl.debut} – {pl.fin}</span>
                {pl.score != null && (
                  <div className="flex items-center gap-1">
                    <div className="h-1.5 w-16 rounded-full bg-[#e8eaed] overflow-hidden">
                      <div className="h-full rounded-full bg-[#6d28d9]" style={{ width: `${Math.round(pl.score * 100)}%` }} />
                    </div>
                    <span className="text-[10px] text-[#9aa0a6]">{Math.round(pl.score * 100)}%</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {p.regles_inferees && p.regles_inferees.length > 0 && (
        <div>
          <h4 className="mb-2 text-[12px] font-medium text-[#5f6368] uppercase tracking-wide">Règles détectées</h4>
          <div className="space-y-1">
            {p.regles_inferees.map((r, i) => (
              <div key={i} className="flex items-center gap-2 rounded-lg bg-[#f8f0ff] px-3 py-1.5 text-[12px] text-[#6d28d9]">
                <Sparkles size={12} className="shrink-0" />
                <span>{CAT_LABELS[r.cat ?? ""] ?? r.cat} — {formatRule(r.contrainte)} {r.heure}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-xl bg-[#f8f9fa] p-3 text-center">
      <div className="mb-1 flex items-center justify-center text-[#5f6368]">{icon}</div>
      <p className="text-[15px] font-semibold text-[#202124]">{value}</p>
      <p className="text-[10px] text-[#9aa0a6]">{label}</p>
    </div>
  );
}

function formatRule(c?: string): string {
  const map: Record<string, string> = {
    avoid_after: "éviter après",
    avoid_before: "éviter avant",
    prefer_between: "privilégier entre",
    prefer_after: "privilégier après",
    prefer_before: "privilégier avant",
  };
  return c ? map[c] ?? c : "";
}

function HistoryView({
  analyses,
  expandedDay,
  onToggle,
}: {
  analyses: InsightsResponse["analyses"];
  expandedDay: string | null;
  onToggle: (date: string) => void;
}) {
  if (analyses.length === 0) {
    return (
      <div className="py-4 text-center">
        <p className="text-[13px] text-[#5f6368]">Aucune analyse sur les 14 derniers jours.</p>
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      {analyses.map((a) => {
        const d = a.data as DailyData;
        const dateStr = new Date(a.date).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" });
        const isOpen = expandedDay === a.date;

        return (
          <div key={a.date} className="rounded-xl border border-[#e8eaed] overflow-hidden">
            <button
              onClick={() => onToggle(a.date)}
              className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-[#f8f9fa] transition-colors"
            >
              <CalendarDays size={14} className="shrink-0 text-[#5f6368]" />
              <span className="flex-1 text-[13px] font-medium text-[#3c4043] capitalize">{dateStr}</span>
              {d.stats && (
                <span className="text-[11px] text-[#9aa0a6]">
                  {d.stats.nbr_taches ?? 0} tâche{(d.stats.nbr_taches ?? 0) > 1 ? "s" : ""} · {d.stats.duree_totale_min ?? 0} min
                </span>
              )}
              {isOpen ? <ChevronUp size={14} className="text-[#9aa0a6]" /> : <ChevronDown size={14} className="text-[#9aa0a6]" />}
            </button>

            <AnimatePresence>
              {isOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="border-t border-[#e8eaed] px-3 py-3 space-y-3">
                    {d.stats && (
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        <MiniStat label="Tâches" value={String(d.stats.nbr_taches ?? 0)} />
                        <MiniStat label="Durée" value={`${d.stats.duree_totale_min ?? 0} min`} />
                        <MiniStat label="Début" value={d.stats.debut_moyen ?? "—"} />
                        <MiniStat label="Fin" value={d.stats.fin_moyen ?? "—"} />
                      </div>
                    )}

                    {d.categories && Object.keys(d.categories).length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {Object.entries(d.categories).map(([cat, v]) => (
                          <span key={cat} className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${CAT_COLORS[cat] ?? CAT_COLORS.O}`}>
                            {CAT_LABELS[cat] ?? cat} ×{v.nb ?? 0}
                          </span>
                        ))}
                      </div>
                    )}

                    {d.plages_productives && d.plages_productives.length > 0 && (
                      <div className="space-y-1">
                        {d.plages_productives.map((pl, i) => (
                          <div key={i} className="flex items-center gap-2 text-[11px] text-[#3c4043]">
                            <span className={`h-2 w-2 rounded-full shrink-0 ${INTENSITE_DOT[pl.intensite ?? "basse"] ?? INTENSITE_DOT.basse}`} />
                            <span>{pl.debut} – {pl.fin}</span>
                            <span className="text-[#9aa0a6] capitalize">{pl.intensite}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-[#f8f9fa] px-2 py-1.5 text-center">
      <p className="text-[13px] font-medium text-[#202124]">{value}</p>
      <p className="text-[9px] text-[#9aa0a6]">{label}</p>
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
      <div className="flex items-center gap-3 rounded-xl bg-[#f1f3f4] px-4 py-3">
        <BellOff size={18} className="shrink-0 text-[#5f6368]" />
        <p className="text-[13px] text-[#5f6368]">Les notifications ne sont pas supportées par ton navigateur.</p>
      </div>
    );
  }

  if (permission === "granted") {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#e6f4ea]">
            <Check size={16} color="#188038" strokeWidth={2.5} />
          </span>
          <div>
            <p className="text-[14px] font-medium text-[#202124]">Notifications activées</p>
            <p className="text-[11px] text-[#5f6368]">Tu recevras un rappel avant chaque événement.</p>
          </div>
        </div>
      </div>
    );
  }

  if (permission === "denied") {
    return (
      <div className="flex items-center gap-3 rounded-xl bg-[#fce8e6] px-4 py-3">
        <BellOff size={18} className="shrink-0 text-[#d93025]" />
        <div>
          <p className="text-[13px] font-medium text-[#d93025]">Notifications bloquées</p>
          <p className="text-[11px] text-[#5f6368]">Modifie les permissions dans les paramètres de ton navigateur pour les réactiver.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-[13px] text-[#5f6368]">Active les notifications pour recevoir des rappels avant tes événements.</p>
      <motion.button
        onClick={requestNotif}
        className="md3-btn-filled flex items-center gap-2"
        style={{ padding: "8px 20px" }}
        whileTap={{ scale: 0.96 }}
        transition={{ type: "spring", stiffness: 400, damping: 30 }}
      >
        <Bell size={16} />
        Activer les notifications
      </motion.button>
    </div>
  );
}
