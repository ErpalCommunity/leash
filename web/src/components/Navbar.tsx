"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Check, Copy } from "lucide-react";
import { LeashLogo } from "./LeashLogo";
import { CommandPalette } from "./CommandPalette";
import { LEASH_CONTRACT_ID, explorerContractUrl, shortAddr } from "@/lib/config";

export function Navbar() {
  const pathname = usePathname();
  const isApp = pathname?.startsWith("/app");
  const isDocs = pathname?.startsWith("/docs");
  const [solid, setSolid] = useState(false);
  const [copied, setCopied] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />

      <header
        className={`sticky top-0 z-50 transition-colors duration-200 ${
          solid || isApp || isDocs ? "bg-[#050506]/85 backdrop-blur-xl" : "bg-transparent"
        }`}
      >
        <div className="mx-auto max-w-6xl px-5 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-7">
            <Link href="/" className="flex items-center gap-2.5">
              <LeashLogo size={28} />
              <span className="font-display text-[16px] font-semibold tracking-tight text-zinc-100">
                Leash
              </span>
            </Link>

            <nav className="hidden md:flex items-center gap-6 text-[13px] text-zinc-400">
              <Link href="/#simulator" className="hover:text-zinc-100 transition-colors">
                Simulator
              </Link>
              <Link href="/#mechanics" className="hover:text-zinc-100 transition-colors">
                Guardrails
              </Link>
              <Link
                href="/docs"
                className={`transition-colors ${
                  isDocs ? "text-zinc-100 font-medium" : "hover:text-zinc-100"
                }`}
              >
                SDK &amp; Docs
              </Link>
              <Link
                href="/app"
                className={`transition-colors ${
                  isApp ? "text-emerald-400 font-medium" : "hover:text-zinc-100"
                }`}
              >
                Console
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setCmdOpen(true)}
              title="Open Command Palette (⌘K)"
              className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-full surface-pill text-[12px] text-zinc-400 hover:text-zinc-100 transition-colors cursor-pointer"
            >
              <span>Quick Jump</span>
              <kbd className="px-1.5 py-0.5 rounded bg-[#1e1e26] font-mono text-[10px] text-zinc-300">
                ⌘K
              </kbd>
            </button>

            {LEASH_CONTRACT_ID && (
              <div className="hidden lg:inline-flex items-center rounded-full surface-pill">
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(LEASH_CONTRACT_ID);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1600);
                  }}
                  title="Copy Soroban Contract ID"
                  className="inline-flex items-center gap-2 pl-3 pr-2 py-1.5 text-[12px] text-zinc-300 hover:text-white transition-colors cursor-pointer"
                >
                  <img
                    src="/icons/stellar.svg"
                    alt="Stellar"
                    className="w-3.5 h-3.5 rounded-full"
                  />
                  <span className="font-mono text-[11px] text-zinc-400">
                    {shortAddr(LEASH_CONTRACT_ID, 5, 4)}
                  </span>
                  {copied ? (
                    <Check className="w-3 h-3 text-emerald-400" />
                  ) : (
                    <Copy className="w-3 h-3 text-zinc-500" />
                  )}
                </button>
                <a
                  href={explorerContractUrl(LEASH_CONTRACT_ID)}
                  target="_blank"
                  rel="noreferrer"
                  title="View on Stellar Expert"
                  className="pr-3 pl-1 py-1.5 text-zinc-500 hover:text-zinc-200 transition-colors"
                >
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>
            )}

            <Link
              href={isApp ? "/docs" : "/app"}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-zinc-100 text-zinc-950 text-[13px] font-medium hover:bg-white transition-transform hover:-translate-y-[1px]"
            >
              {isApp ? "Read Docs" : "Open Console"}
            </Link>
          </div>
        </div>

        {/* Mobile 390px horizontal pill strip */}
        <div className="md:hidden px-5 pb-2.5 flex items-center gap-2 overflow-x-auto no-scrollbar">
          {[
            { href: "/", label: "Overview", active: pathname === "/" },
            { href: "/#simulator", label: "Simulator", active: false },
            { href: "/app", label: "Live Console", active: Boolean(isApp) },
            { href: "/docs", label: "SDK & Docs", active: Boolean(isDocs) },
          ].map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              className={`px-3.5 py-1.5 rounded-full text-[12px] whitespace-nowrap transition-colors ${
                tab.active
                  ? "bg-zinc-100 text-zinc-950 font-medium"
                  : "surface-pill text-zinc-400"
              }`}
            >
              {tab.label}
            </Link>
          ))}
        </div>
      </header>
    </>
  );
}
