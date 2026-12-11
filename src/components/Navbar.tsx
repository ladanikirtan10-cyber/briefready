"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Menu, X, LogIn } from "lucide-react";

export function BrandLogo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2 group">
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#161614] bg-[#FDE047] font-display font-bold text-sm text-[#161614] shadow-[2px_2px_0px_#161614] transition-transform group-hover:-translate-y-0.5">
        BR
      </span>
      <span className="font-display text-xl font-bold tracking-tight text-[#161614]">
        Brief
        <span className="bg-[#FDE047] px-1 rounded-xs">Ready</span>
      </span>
    </Link>
  );
}

const NAV_LINKS = [
  { href: "/#product", label: "Product" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#features", label: "Features" },
  { href: "/#coming-soon", label: "Coming Soon" },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const isWorkspace = pathname === "/workspace";

  return (
    <header className="sticky top-0 z-40 border-b border-[#E4DFD4] bg-[#F7F5F0]/90 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <BrandLogo />

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#524E47]"
        >
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="hover:text-[#161614] transition-colors relative py-1"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-2.5">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 rounded-md border border-[#CDC5B5] bg-white px-3.5 py-2 text-sm font-medium text-[#161614] hover:border-[#161614] transition-colors"
          >
            <LogIn className="w-3.5 h-3.5" />
            Sign In / Demo
          </Link>
          {!isWorkspace && (
            <Link
              href="/workspace"
              className="inline-flex items-center gap-1.5 rounded-md border border-[#161614] bg-[#161614] px-4 py-2 text-sm font-semibold text-[#F7F5F0] shadow-[2px_2px_0px_#FDE047] hover:bg-[#292824] hover:-translate-y-0.5 transition-all"
            >
              Quick Analyser
              <ArrowUpRight className="w-4 h-4 text-[#FDE047]" />
            </Link>
          )}
        </div>

        <button
          type="button"
          className="md:hidden inline-flex items-center justify-center rounded-md border border-[#CDC5B5] bg-white p-2 text-[#161614]"
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="md:hidden overflow-hidden border-t border-[#E4DFD4] bg-[#F7F5F0]"
          >
            <div className="px-4 py-4 flex flex-col gap-3">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="py-1.5 text-sm font-medium text-[#161614] border-b border-[#E4DFD4]/60"
                >
                  {link.label}
                </Link>
              ))}
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="mt-1 inline-flex items-center justify-center gap-1.5 rounded-md border border-[#161614] bg-white px-4 py-2.5 text-sm font-semibold text-[#161614]"
              >
                <LogIn className="w-4 h-4" />
                Sign In / Try Demo Portals
              </Link>
              <Link
                href="/workspace"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#161614] bg-[#FDE047] px-4 py-2.5 text-sm font-semibold text-[#161614]"
              >
                Launch Quick Analyser
                <ArrowUpRight className="w-4 h-4" />
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
