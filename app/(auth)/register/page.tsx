"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Mail, Lock, User, ArrowRight, Calendar } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, displayName }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Erreur d'inscription"); return; }
      router.push("/login");
    } catch { setError("Erreur réseau"); }
    finally { setLoading(false); }
  }

  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-[#f8f9fa] px-4">
      <motion.div
        className="w-full max-w-[400px] overflow-hidden rounded-3xl bg-white"
        style={{ boxShadow: "0 1px 3px rgba(60,64,67,0.15), 0 4px 12px rgba(60,64,67,0.1)" }}
        initial={{ opacity: 0, y: 20, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 350, damping: 30 }}
      >
        <div className="p-8 sm:p-10">
          <motion.div
            className="mb-8 text-center"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <span className="mb-3 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--md-sys-color-primary)] shadow-md">
              <Calendar size={28} color="white" />
            </span>
            <h1 className="mt-5 text-[26px] font-semibold text-[#202124]">Créer un compte</h1>
            <p className="mt-2 text-[14px] text-[#5f6368]">Configure ton agenda en quelques secondes</p>
          </motion.div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#80868b]" />
              <input
                type="email"
                placeholder="Adresse email"
                className="md3-input-icon"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>
            <div className="relative">
              <User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#80868b]" />
              <input
                type="text"
                placeholder="Nom d'affichage (optionnel)"
                className="md3-input-icon"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                autoComplete="name"
              />
            </div>
            <div className="relative">
              <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#80868b]" />
              <input
                type="password"
                placeholder="Mot de passe (6 caractères min.)"
                className="md3-input-icon"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="new-password"
              />
            </div>

            {error && (
              <motion.p
                role="alert"
                className="rounded-lg bg-[var(--md-sys-color-error-container)] px-3 py-2 text-[13px] text-[var(--md-sys-color-error)]"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
              >
                {error}
              </motion.p>
            )}

            <motion.button
              type="submit"
              disabled={loading}
              className="md3-btn-filled w-full"
              style={{ padding: "14px 24px", fontSize: 15 }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: "spring", stiffness: 500, damping: 30 }}
            >
              {loading ? (
                <motion.span
                  className="inline-block h-5 w-5 rounded-full border-2 border-white/30 border-t-white"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 0.7, repeat: Infinity, ease: "linear" }}
                />
              ) : (
                <span className="flex items-center justify-center gap-2">
                  Créer le compte
                  <ArrowRight size={18} />
                </span>
              )}
            </motion.button>
          </form>

          <div className="mt-8 flex items-center gap-3">
            <span className="h-px flex-1 bg-[#e0e0e0]" />
            <span className="text-[12px] text-[#9aa0a6]">OU</span>
            <span className="h-px flex-1 bg-[#e0e0e0]" />
          </div>

          <motion.button
            type="button"
            onClick={() => router.push("/login")}
            className="md3-btn-outlined mt-5 w-full"
            style={{ padding: "12px 24px" }}
            whileTap={{ scale: 0.97 }}
          >
            Se connecter
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
}
