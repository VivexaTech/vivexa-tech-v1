"use client";

import { useState } from "react";
import Link from "next/link";
import { isVitFirebaseConfigured } from "@/lib/vit/firebase";
import { signInUnifiedWithPassword } from "@/lib/unified-session-client";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { AlertCircle, Eye, EyeOff, Lock, Mail } from "lucide-react";
import PageTransition from "@/components/admin/PageTransition";
import { WebsiteSwitcher } from "@/components/layout/website-switcher";
import { btnPrimary, inputClass } from "@/lib/vit/theme";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const configured = isVitFirebaseConfigured();
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!isVitFirebaseConfigured()) {
      setError(
        "VIT Firebase client configuration is missing. Set NEXT_PUBLIC_VIT_FIREBASE_* environment variables.",
      );
      return;
    }

    setLoading(true);
    try {
      const { session } = await signInUnifiedWithPassword(email, password, "vit");
      if (
        session &&
        !session.isPrimarySuperAdmin &&
        !session.isGlobalSuperAdmin &&
        !session.organizations.vit.enabled
      ) {
        if (session.organizations.vivexa.enabled) {
          router.push("/dashboard");
          return;
        }
        setError("Your account does not have access to Website 1 (VIT).");
        return;
      }
      router.push("/secure-admin");
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : "Invalid credentials. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageTransition className="min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center p-4 sm:p-6 relative z-10">
      <div className="mb-6 flex flex-col items-center gap-3">
        <WebsiteSwitcher compact />
        <Link
          href="/"
          className="text-xs text-slate-500 hover:text-slate-800 underline-offset-4 hover:underline"
        >
          Back to Unified Overview
        </Link>
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        <div className="glass-card p-6 sm:p-10 rounded-2xl sm:rounded-3xl relative overflow-hidden shadow-lg">
          <div className="absolute top-0 right-0 w-32 h-32 bg-[#6C3CE9]/10 rounded-full blur-3xl translate-x-1/2 -translate-y-1/2" />
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-[#9B5DE5]/10 rounded-full blur-3xl -translate-x-1/2 translate-y-1/2" />

          <div className="text-center mb-6 sm:mb-8 relative z-10">
            <div className="w-14 h-14 sm:w-16 sm:h-16 mx-auto mb-4 rounded-2xl brand-gradient flex items-center justify-center shadow-md">
              <Lock className="text-white" size={28} />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold brand-text mb-2">
              Website 1 · VIT Admin
            </h1>
            <p className="text-slate-500 text-sm">
              Vivexa Institute of Technology
            </p>
          </div>

          {!configured ? (
            <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              VIT Firebase env vars (<code>NEXT_PUBLIC_VIT_FIREBASE_*</code>) are not configured yet.
              Configure them in <code>.env.local</code> or Vercel to enable Website 1 login.
            </div>
          ) : null}

          <form onSubmit={handleLogin} className="space-y-5 sm:space-y-6 relative z-10">
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-xl flex items-start gap-2 text-sm"
              >
                <AlertCircle size={18} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </motion.div>
            )}

            <div className="space-y-4">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Mail size={18} />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Admin Email"
                  className={inputClass + " pl-10 py-3"}
                  required
                />
              </div>

              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Lock size={18} />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className={inputClass + " pl-10 pr-12 py-3"}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-[#6C3CE9] transition-colors"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !configured}
              className={btnPrimary + " w-full py-3 disabled:opacity-70 disabled:cursor-not-allowed"}
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Authenticating...</span>
                </>
              ) : (
                <span>Login to Website 1</span>
              )}
            </button>
          </form>
        </div>
      </motion.div>
    </PageTransition>
  );
}
