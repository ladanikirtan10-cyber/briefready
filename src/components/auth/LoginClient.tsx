"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  AlertOctagon,
  UserCheck,
  Briefcase,
  Shield,
  Loader2,
  AlertCircle,
  X,
  ArrowLeft,
} from "lucide-react";
import { BrandLogo } from "@/components/Navbar";
import { useToast } from "@/components/ToastProvider";
import { SafeUser, UserRole } from "@/lib/saas-types";

const ILLUSTRATION_STEPS = [
  {
    tag: "CLIENT MESSAGE",
    content: '"Need a modern app for our store quickly, budget around 20k."',
    status: "Vague wording detected",
    color: "bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]",
  },
  {
    tag: "EVIDENCE CLASSIFICATION",
    content: "Confirmed: E-commerce store app · Unclear: 'modern', 'quickly', 'around 20k'",
    status: "Quotes verified",
    color: "bg-[#DCFCE7] text-[#166534] border-[#86EFAC]",
  },
  {
    tag: "STRUCTURED BRIEF + SIGN-OFF",
    content: "11-section draft brief + 5 prioritised questions sent to Client Portal",
    status: "Ready for approval",
    color: "bg-[#FDE047] text-[#161614] border-[#161614]",
  },
];

export function LoginClient({ existingUser }: { existingUser: SafeUser | null }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [signupRole, setSignupRole] = useState<"client" | "freelancer">("freelancer");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [demoLoadingRole, setDemoLoadingRole] = useState<UserRole | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotResult, setForgotResult] = useState<string | null>(null);

  const [animStep, setAnimStep] = useState(0);

  useEffect(() => {
    const t = setInterval(() => {
      setAnimStep((prev) => (prev + 1) % ILLUSTRATION_STEPS.length);
    }, 3200);
    return () => clearInterval(t);
  }, []);

  const authErrorParam = searchParams.get("error");
  const redirectNotice =
    authErrorParam === "unauthorized"
      ? "Please sign in with an authorized account to access that portal."
      : authErrorParam === "forbidden"
      ? "Your current role does not have permission for that route."
      : null;

  const destinationForRole = (role: UserRole) => {
    if (role === "client") return "/client";
    if (role === "admin") return "/admin";
    return "/freelancer";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSubmitting(true);

    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { email, password, rememberMe }
          : { name, email, password, role: signupRole };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok || !data.ok) {
        setErrorMessage(data.error || "Authentication failed.");
        return;
      }

      toast(
        mode === "login"
          ? `Signed in as ${data.user.name}.`
          : `Welcome to BriefReady, ${data.user.name}!`
      );
      router.push(destinationForRole(data.user.role));
      router.refresh();
    } catch {
      setErrorMessage("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoAccess = async (role: UserRole) => {
    setErrorMessage(null);
    setDemoLoadingRole(role);
    try {
      const res = await fetch("/api/auth/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErrorMessage(data.error || "Unable to open demo portal.");
        return;
      }
      toast(`Entered ${role} demo environment as ${data.user.name}.`);
      router.push(destinationForRole(data.user.role));
      router.refresh();
    } catch {
      setErrorMessage("Network error while launching demo environment.");
    } finally {
      setDemoLoadingRole(null);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotResult(null);
    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: forgotEmail }),
    });
    const data = await res.json();
    setForgotResult(data.message || data.error || "Check your email settings.");
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#F7F5F0]">
      {/* LEFT SECTION — Editorial Showcase & Animated Request-to-Brief Flow */}
      <div className="lg:col-span-6 relative overflow-hidden bg-[#161614] text-[#F7F5F0] p-8 sm:p-12 lg:p-16 flex flex-col justify-between">
        {/* Subtle animated background grid accent */}
        <motion.div
          animate={{ opacity: [0.12, 0.22, 0.12] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "radial-gradient(rgba(253, 224, 71, 0.35) 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}
        />

        <div className="relative z-10 flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#FDE047] bg-[#FDE047] font-display font-bold text-sm text-[#161614]">
              BR
            </span>
            <span className="font-display text-xl font-bold tracking-tight text-white">
              Brief<span className="text-[#FDE047]">Ready</span>
            </span>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-mono-label text-[#D6D3CD] hover:text-[#FDE047] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Home
          </Link>
        </div>

        <div className="relative z-10 my-10 space-y-8 max-w-lg">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 font-mono-label text-[11px] uppercase tracking-wider text-[#FDE047]">
              Commercial Requirement Intelligence
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight leading-tight text-white">
              Turn conversations into crystal-clear project briefs.
            </h1>
            <p className="text-sm sm:text-base text-[#D6D3CD] leading-relaxed">
              BriefReady helps freelancers, clients and teams transform unclear project requests
              into structured requirements, actionable deliverables and professional project briefs.
            </p>
          </div>

          {/* Animated Vague Request -> Structured Brief Illustration */}
          <div className="rounded-xl border border-white/15 bg-white/5 p-5 space-y-4 backdrop-blur-xs">
            <div className="flex items-center justify-between text-[11px] font-mono-label text-[#A8A29E]">
              <span>HOW BRIEFREADY STRUCTURES SCOPE</span>
              <span>
                STEP {animStep + 1} / {ILLUSTRATION_STEPS.length}
              </span>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={animStep}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.28 }}
                className="space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-label text-[11px] uppercase text-[#FDE047]">
                    {ILLUSTRATION_STEPS[animStep].tag}
                  </span>
                  <span
                    className={`rounded border px-2 py-0.5 font-mono-label text-[10px] font-semibold ${ILLUSTRATION_STEPS[animStep].color}`}
                  >
                    {ILLUSTRATION_STEPS[animStep].status}
                  </span>
                </div>
                <p className="text-sm sm:text-base text-white leading-relaxed">
                  {ILLUSTRATION_STEPS[animStep].content}
                </p>
              </motion.div>
            </AnimatePresence>

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/10 text-[11px] font-mono-label">
              <div className="flex items-center gap-1.5 text-[#86EFAC]">
                <CheckCircle2 className="w-3.5 h-3.5" /> Confirmed
              </div>
              <div className="flex items-center gap-1.5 text-[#FDE047]">
                <HelpCircle className="w-3.5 h-3.5" /> Unclear
              </div>
              <div className="flex items-center gap-1.5 text-[#FCA5A5]">
                <AlertOctagon className="w-3.5 h-3.5" /> Missing
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-xs text-[#A8A29E] flex flex-wrap items-center justify-between gap-2">
          <span>Role-based access control · Verified quotes</span>
          <span className="font-mono-label">BriefReady SaaS</span>
        </div>
      </div>

      {/* RIGHT SECTION — Login, Sign-up & Instant Demo Portals */}
      <div className="lg:col-span-6 flex items-center justify-center p-6 sm:p-10 lg:p-14">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden">
            <BrandLogo />
          </div>

          {existingUser && (
            <div className="rounded-lg border border-[#86EFAC] bg-[#DCFCE7] px-4 py-3 flex items-center justify-between gap-3 text-xs text-[#166534]">
              <div>
                Signed in as <strong>{existingUser.name}</strong> ({existingUser.role})
              </div>
              <Link
                href={destinationForRole(existingUser.role)}
                className="font-semibold underline shrink-0"
              >
                Open Portal →
              </Link>
            </div>
          )}

          {(redirectNotice || errorMessage) && (
            <div
              role="alert"
              className="rounded-lg border border-[#FCA5A5] bg-[#FEE2E2] px-4 py-3 flex items-start gap-2.5 text-xs text-[#991B1B]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMessage || redirectNotice}</span>
            </div>
          )}

          <div className="rounded-xl border border-[#161614] bg-white p-6 sm:p-7 shadow-[5px_5px_0px_#161614] space-y-5">
            {/* Mode Switch */}
            <div className="flex items-center justify-between border-b border-[#E4DFD4] pb-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#161614]">
                  {mode === "login" ? "Welcome back" : "Create your account"}
                </h2>
                <p className="text-xs text-[#524E47] mt-0.5">
                  {mode === "login"
                    ? "Sign in to access your Client, Freelancer, or Admin workspace."
                    : "Start scoping client requests with verified requirements."}
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "signup" && (
                <>
                  <div>
                    <label
                      htmlFor="auth-name"
                      className="block text-xs font-semibold text-[#161614] mb-1"
                    >
                      Full name
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Morgan"
                      className="w-full rounded-md border border-[#CDC5B5] bg-[#FAF8F4] px-3.5 py-2 text-sm text-[#161614] focus:border-[#161614] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FDE047]"
                    />
                  </div>

                  <div>
                    <span className="block text-xs font-semibold text-[#161614] mb-1.5">
                      Account role
                    </span>
                    <div className="grid grid-cols-2 gap-2.5">
                      {(["freelancer", "client"] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setSignupRole(r)}
                          className={`rounded-md border px-3 py-2 text-xs font-semibold capitalize transition-all ${
                            signupRole === r
                              ? "border-[#161614] bg-[#FDE047] text-[#161614]"
                              : "border-[#CDC5B5] bg-[#FAF8F4] text-[#524E47]"
                          }`}
                        >
                          {r === "freelancer" ? "Freelancer / Agency" : "Client"}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-xs font-semibold text-[#161614] mb-1"
                >
                  Email address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full rounded-md border border-[#CDC5B5] bg-[#FAF8F4] px-3.5 py-2 text-sm text-[#161614] focus:border-[#161614] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FDE047]"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-semibold text-[#161614] mb-1"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={mode === "signup" ? 8 : 1}
                    autoComplete={mode === "login" ? "current-password" : "new-password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === "signup" ? "At least 8 characters" : "Enter password"}
                    className="w-full rounded-md border border-[#CDC5B5] bg-[#FAF8F4] pl-3.5 pr-10 py-2 text-sm text-[#161614] focus:border-[#161614] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FDE047]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#78716C] hover:text-[#161614]"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {mode === "login" && (
                <div className="flex items-center justify-between text-xs">
                  <label className="inline-flex items-center gap-2 text-[#524E47] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="rounded border-[#CDC5B5] text-[#161614] focus:ring-[#FDE047]"
                    />
                    Remember me
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotEmail(email);
                      setForgotResult(null);
                      setForgotOpen(true);
                    }}
                    className="font-medium text-[#161614] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || demoLoadingRole !== null}
                className="w-full inline-flex items-center justify-center gap-2 rounded-md border border-[#161614] bg-[#161614] px-4 py-2.5 text-sm font-semibold text-[#F7F5F0] hover:bg-[#292824] disabled:opacity-50 transition-colors"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {mode === "login" ? "Signing in..." : "Creating account..."}
                  </>
                ) : (
                  <>
                    {mode === "login" ? "Login" : "Create Account"}
                    <ArrowRight className="w-4 h-4 text-[#FDE047]" />
                  </>
                )}
              </button>
            </form>

            <div className="text-center text-xs text-[#524E47] pt-1">
              {mode === "login" ? (
                <>
                  Don&apos;t have an account?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setMode("signup");
                      setErrorMessage(null);
                    }}
                    className="font-semibold text-[#161614] underline"
                  >
                    Sign up
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setMode("login");
                      setErrorMessage(null);
                    }}
                    className="font-semibold text-[#161614] underline"
                  >
                    Sign in
                  </button>
                </>
              )}
            </div>
          </div>

          {/* TRY A DEMO ACCOUNT SECTION */}
          <div className="rounded-xl border border-[#CDC5B5] bg-white p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-[#161614]">
                Try a demo account
              </h3>
              <span className="rounded-full border border-[#FCD34D] bg-[#FEF3C7] px-2.5 py-0.5 font-mono-label text-[10px] font-semibold uppercase text-[#92400E]">
                Demo access
              </span>
            </div>
            <p className="text-xs text-[#524E47]">
              Explore isolated sample workspaces directly without entering credentials. Demo
              accounts do not access live production records.
            </p>

            <div className="grid grid-cols-1 gap-2">
              {[
                {
                  role: "client" as UserRole,
                  label: "Continue as Client",
                  sub: "Submit requests, answer questions & approve briefs",
                  icon: UserCheck,
                },
                {
                  role: "freelancer" as UserRole,
                  label: "Continue as Freelancer",
                  sub: "Analyse client messages, edit briefs & manage deliverables",
                  icon: Briefcase,
                },
                {
                  role: "admin" as UserRole,
                  label: "Continue as Admin",
                  sub: "View users, projects, AI usage metrics & system health",
                  icon: Shield,
                },
              ].map((btn) => {
                const Icon = btn.icon;
                const loading = demoLoadingRole === btn.role;
                return (
                  <button
                    key={btn.role}
                    type="button"
                    disabled={submitting || demoLoadingRole !== null}
                    onClick={() => handleDemoAccess(btn.role)}
                    className="w-full text-left rounded-lg border border-[#E4DFD4] bg-[#FAF8F4] px-3.5 py-2.5 hover:border-[#161614] hover:bg-[#FEF9C3]/50 transition-all flex items-center justify-between gap-3 disabled:opacity-50"
                  >
                    <div className="flex items-center gap-3">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#CDC5B5] bg-white text-[#161614]">
                        <Icon className="w-4 h-4" />
                      </span>
                      <div>
                        <div className="text-xs sm:text-sm font-semibold text-[#161614]">
                          {btn.label}
                        </div>
                        <div className="text-[11px] text-[#524E47]">{btn.sub}</div>
                      </div>
                    </div>
                    {loading ? (
                      <Loader2 className="w-4 h-4 animate-spin text-[#161614]" />
                    ) : (
                      <ArrowRight className="w-4 h-4 text-[#524E47]" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Forgot Password Modal */}
      <AnimatePresence>
        {forgotOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setForgotOpen(false)}
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              className="w-full max-w-sm rounded-xl border border-[#161614] bg-white p-6 shadow-[6px_6px_0px_#161614] space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold text-[#161614]">
                  Reset Password
                </h3>
                <button
                  type="button"
                  onClick={() => setForgotOpen(false)}
                  aria-label="Close reset password dialog"
                >
                  <X className="w-4 h-4 text-[#524E47]" />
                </button>
              </div>
              <form onSubmit={handleForgotSubmit} className="space-y-3">
                <input
                  type="email"
                  required
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="Enter your account email"
                  className="w-full rounded-md border border-[#CDC5B5] bg-[#FAF8F4] px-3 py-2 text-sm text-[#161614]"
                />
                <button
                  type="submit"
                  className="w-full rounded-md border border-[#161614] bg-[#FDE047] py-2 text-xs font-bold text-[#161614]"
                >
                  Request Reset Link
                </button>
              </form>
              {forgotResult && (
                <p className="rounded-md border border-[#E4DFD4] bg-[#FAF8F4] p-3 text-xs text-[#524E47]">
                  {forgotResult}
                </p>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
