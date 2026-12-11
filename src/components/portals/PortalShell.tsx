"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { LogOut, Menu, X, Sparkles, ArrowLeftRight } from "lucide-react";
import { SafeUser } from "@/lib/saas-types";
import { useToast } from "@/components/ToastProvider";

export interface PortalNavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number | string;
}

interface PortalShellProps {
  user: SafeUser;
  portalTitle: string;
  portalAccentClass: string;
  navItems: PortalNavItem[];
  activeNav: string;
  onSelectNav: (id: string) => void;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
}

export function PortalShell({
  user,
  portalTitle,
  portalAccentClass,
  navItems,
  activeNav,
  onSelectNav,
  headerAction,
  children,
}: PortalShellProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    toast("Signed out securely.", "info");
    router.push("/login");
    router.refresh();
  };

  const renderNavList = (closeMobile?: boolean) => (
    <nav aria-label={`${portalTitle} navigation`} className="space-y-1">
      {navItems.map((item) => {
        const Icon = item.icon;
        const active = activeNav === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              onSelectNav(item.id);
              if (closeMobile) setMobileMenuOpen(false);
            }}
            className={`relative w-full flex items-center justify-between gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
              active
                ? "text-[#161614] font-semibold"
                : "text-[#524E47] hover:text-[#161614] hover:bg-[#EFEAE0]/60"
            }`}
          >
            {active && (
              <motion.span
                layoutId={`portal-nav-${user.role}`}
                transition={{ type: "spring", stiffness: 380, damping: 32 }}
                className="absolute inset-0 rounded-lg bg-[#FDE047] border border-[#161614]"
              />
            )}
            <span className="relative z-10 flex items-center gap-2.5">
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </span>
            {item.badge !== undefined && (
              <span className="relative z-10 rounded-full bg-[#161614]/10 px-2 py-0.5 font-mono-label text-[10px] text-[#161614]">
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5F0] overflow-x-hidden">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-[#E4DFD4] bg-white/95 backdrop-blur-md">
        <div className="px-4 sm:px-6 h-16 flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((p) => !p)}
              aria-label="Toggle portal menu"
              className="lg:hidden rounded-md border border-[#CDC5B5] p-2 text-[#161614] shrink-0"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>

            <Link href="/" className="inline-flex items-center gap-2 shrink-0">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#161614] bg-[#FDE047] font-display font-bold text-xs text-[#161614]">
                BR
              </span>
              <span className="font-display text-lg font-bold tracking-tight text-[#161614] hidden sm:inline">
                BriefReady
              </span>
            </Link>

            <span
              className={`rounded-md border px-2.5 py-0.5 font-mono-label text-[10px] sm:text-[11px] font-semibold uppercase whitespace-nowrap ${portalAccentClass}`}
            >
              {portalTitle}
            </span>

            {user.isDemo && (
              <span className="hidden xl:inline-flex items-center gap-1 rounded-full border border-[#FCD34D] bg-[#FEF3C7] px-2.5 py-0.5 font-mono-label text-[10px] font-semibold text-[#92400E] whitespace-nowrap shrink-0">
                <Sparkles className="w-3 h-3" /> Demo Mode
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0 whitespace-nowrap">
            {headerAction}
            <Link
              href="/login"
              title="Switch portal or sign in as another role"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-md border border-[#CDC5B5] bg-[#FAF8F4] px-2.5 py-1.5 text-xs font-medium text-[#161614] hover:border-[#161614] shrink-0"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Switch Role</span>
            </Link>
            <div className="hidden xl:flex flex-col items-end text-right leading-tight max-w-[170px]">
              <span className="text-xs font-semibold text-[#161614] truncate w-full">
                {user.name}
              </span>
              <span className="text-[11px] text-[#78716C] truncate w-full">
                {user.email}
              </span>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#CDC5B5] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#161614] hover:border-[#991B1B] hover:text-[#991B1B] transition-colors shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="lg:hidden overflow-hidden border-b border-[#E4DFD4] bg-white px-4 py-4"
          >
            {renderNavList(true)}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Desktop Sidebar + Main Content */}
      <div className="flex-1 flex">
        <aside className="hidden lg:flex w-64 shrink-0 flex-col justify-between border-r border-[#E4DFD4] bg-white p-4">
          <div className="space-y-4">
            {renderNavList(false)}
          </div>

          <div className="rounded-lg border border-[#E4DFD4] bg-[#FAF8F4] p-3.5 text-[11px] text-[#524E47] space-y-1.5">
            <div className="font-mono-label font-semibold uppercase text-[#161614]">
              {user.isDemo ? "Isolated Demo Mode" : "Authenticated Session"}
            </div>
            <p className="leading-relaxed">
              {user.isDemo
                ? "Changes persist in your active session & browser storage without touching live production records."
                : "Permissions and project ownership are verified server-side on every request."}
            </p>
          </div>
        </aside>

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-6xl">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeNav}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
