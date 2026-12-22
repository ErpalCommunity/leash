"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Check, Copy } from "lucide-react";
import { LeashLogo } from "./LeashLogo";
import { LEASH_CONTRACT_ID, explorerContractUrl, shortAddr } from "@/lib/config";

export function Navbar() {
  const pathname = usePathname();
  const isApp = pathname?.startsWith("/app");
  const [solid, setSolid] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        solid || isApp
          ? "bg-[#070605]/80 backdrop-blur-xl border-b border-[rgba(236,228,214,0.12)]"
          : "bg-transparent border-b border-transparent"
      }`}
    >
      <div className="mx-auto max-w-[1320px] px-5 sm:px-10 h-16 flex items-center justify-between">
        <div className="flex items-center gap-10">
          <Link href="/" className="flex items-center gap-3 group">
            <LeashLogo size={28} />
            <span className="text-[12px] font-medium tracking-[0.26em] uppercase text-[#ece4d6]">
              Leash
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-[11px] tracking-[0.2em] uppercase text-[#9a9184]">
            <Link href="/#manifesto" className="hover:text-[#ece4d6] transition-colors">
              Thesis
            </Link>
            <Link href="/#stages" className="hover:text-[#ece4d6] transition-colors">
              Protocol
            </Link>
            <Link href="/#proof" className="hover:text-[#ece4d6] transition-colors">
              Proof
            </Link>
            <Link
              href="/app"
              className={`transition-colors ${
                isApp ? "text-[#d2ad66]" : "hover:text-[#ece4d6]"
              }`}
            >
              Console
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {LEASH_CONTRACT_ID && (
            <div className="hidden lg:flex items-center border border-[rgba(236,228,214,0.12)] bg-[#070605]/60 backdrop-blur-md">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(LEASH_CONTRACT_ID);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1600);
                }}
                title="Copy Soroban Contract ID"
                className="inline-flex items-center gap-2 px-3 py-1.5 text-[11px] font-mono text-[#9a9184] hover:text-[#d2ad66] transition-colors cursor-pointer"
              >
                <img
                  src="/icons/stellar.svg"
                  alt="Stellar"
                  className="w-3.5 h-3.5 rounded-full opacity-90"
                />
                <span>{shortAddr(LEASH_CONTRACT_ID, 5, 4)}</span>
                {copied ? (
                  <Check className="w-3 h-3 text-emerald-400" />
                ) : (
                  <Copy className="w-3 h-3 opacity-60" />
                )}
              </button>
              <a
                href={explorerContractUrl(LEASH_CONTRACT_ID)}
                target="_blank"
                rel="noreferrer"
                title="Inspect on Stellar Expert"
                className="px-2 py-1.5 border-l border-[rgba(236,228,214,0.12)] text-[#9a9184] hover:text-[#ece4d6] transition-colors"
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          <Link
            href={isApp ? "/" : "/app"}
            className="btn-gold px-4 py-2 text-[11px] font-semibold tracking-[0.2em] uppercase"
          >
            {isApp ? "Overview" : "Launch Console"}
          </Link>
        </div>
      </div>
    </header>
  );
}
