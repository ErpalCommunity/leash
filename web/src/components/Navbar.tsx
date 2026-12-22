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
    const onScroll = () => setSolid(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        solid || isApp ? "bg-[#09090b]/80 backdrop-blur-xl" : "bg-transparent"
      }`}
    >
      <div className="mx-auto max-w-6xl px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2.5 group">
            <LeashLogo size={28} />
            <span className="text-[15px] font-semibold tracking-tight text-zinc-100">
              Leash
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-[13px] text-zinc-400">
            <Link href="/#thesis" className="hover:text-zinc-100 transition-colors">
              Why Leash
            </Link>
            <Link href="/#protocol" className="hover:text-zinc-100 transition-colors">
              How x402 Works
            </Link>
            <Link href="/#proof" className="hover:text-zinc-100 transition-colors">
              Live Proof
            </Link>
            <Link
              href="/app"
              className={`transition-colors ${
                isApp ? "text-zinc-100 font-medium" : "hover:text-zinc-100"
              }`}
            >
              Console
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {LEASH_CONTRACT_ID && (
            <div className="hidden sm:inline-flex items-center rounded-full surface-pill">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(LEASH_CONTRACT_ID);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1600);
                }}
                title="Copy Soroban Contract ID"
                className="inline-flex items-center gap-2 pl-3 pr-2.5 py-1.5 text-[12px] text-zinc-300 hover:text-white transition-colors cursor-pointer"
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
                className="pr-3 pl-1.5 py-1.5 text-zinc-500 hover:text-zinc-200 transition-colors"
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          <Link
            href={isApp ? "/" : "/app"}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-zinc-100 text-zinc-950 text-[13px] font-medium hover:bg-white transition-all hover:-translate-y-[1px]"
          >
            {isApp ? "Overview" : "Open Console"}
          </Link>
        </div>
      </div>
    </header>
  );
}
