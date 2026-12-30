"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  ShieldAlert,
} from "lucide-react";
import { Navbar } from "./Navbar";
import { AtmosphereCanvas } from "./AtmosphereCanvas";
import { LeashLogo } from "./LeashLogo";
import { GuardrailSimulator } from "./GuardrailSimulator";
import {
  IconAtomicSettle,
  IconAuditLedger,
  IconHttp402,
  IconPolicyGate,
} from "./CustomIcons";
import {
  decodeRejectCode,
  explorerContractUrl,
  explorerTxUrl,
  shortAddr,
  stroopsToXlm,
} from "@/lib/config";
import type { AuditRecordView, PolicyView, VaultStatsView } from "@/lib/soroban";

interface StatePayload {
  ok: boolean;
  contractId: string;
  stats?: VaultStatsView;
  policy?: PolicyView | null;
  audits?: AuditRecordView[];
  fetchedAt?: string;
}

const MARQUEE_ITEMS = [
  "HTTP 402 AGENT PAYMENTS",
  "SOROBAN PROTOCOL 30",
  "24H ROLLING BUDGET",
  "MERCHANT ALLOWLIST",
  "SHA-256 REPLAY GUARD",
  "1-CLICK KILL SWITCH",
  "TYPESCRIPT FETCH SDK",
  "8/8 RUST TESTS PASSING",
];

export function LandingClient() {
  const [data, setData] = useState<StatePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [activeBarIdx, setActiveBarIdx] = useState(0);

  useEffect(() => {
    let active = true;
    fetch("/api/state")
      .then((r) => r.json())
      .then((d: StatePayload) => {
        if (active) {
          setData(d);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const stats = data?.stats;
  const policy = data?.policy;
  const audits = data?.audits || [];
  const barAudits = audits.slice(0, 18);
  const selectedAudit = barAudits[activeBarIdx] || audits[0] || null;
  const selectedReason = selectedAudit ? decodeRejectCode(selectedAudit.reject_code) : null;

  return (
    <div className="min-h-screen w-full max-w-[100vw] overflow-x-hidden flex flex-col relative obsidian-canvas">
      <AtmosphereCanvas />
      <Navbar />

      <main className="flex-1 relative z-20">
        {/* SECTION 1: CONFIDENT HERO + VERDICT-FIRST LIVE TELEMETRY ISLAND */}
        <section className="mx-auto max-w-6xl px-5 sm:px-6 pt-10 pb-16 md:pt-16 md:pb-22">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* Left: Crisp 2-line Display Headline */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-6 space-y-6 pt-2"
            >
              <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full surface-pill text-[12px] text-zinc-300">
                <img
                  src="/icons/stellar.svg"
                  alt="Stellar"
                  className="w-3.5 h-3.5 rounded-full"
                />
                <span>Stellar Soroban · Protocol 30</span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="font-mono text-[11px] text-emerald-400">x402 Live</span>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[56px] font-bold tracking-[-0.04em] leading-[1.03]">
                <span className="block text-zinc-50">Hard on-chain limits</span>
                <span className="block text-emerald-400 mt-1">
                  for AI agents on Stellar.
                </span>
              </h1>

              <p className="text-[16px] leading-relaxed text-zinc-400 max-w-xl">
                Fund a bounded Soroban vault instead of handing an LLM your hot
                wallet. Your agent settles{" "}
                <span className="font-mono text-[14px] text-zinc-200">HTTP 402</span>{" "}
                APIs automatically, while deterministic Rust rules block every
                overcharge, rogue merchant, and replay attack.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/app"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-zinc-100 text-zinc-950 text-[14px] font-medium hover:bg-white transition-transform hover:-translate-y-[1px]"
                >
                  <span>Open Live Console</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <Link
                  href="/docs"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full surface-elevated text-[14px] text-zinc-200 hover:bg-[#1e1e26] transition-colors"
                >
                  <span>SDK &amp; Docs</span>
                </Link>

                {data?.contractId && (
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(data.contractId);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1600);
                    }}
                    className="inline-flex items-center gap-2 px-4 py-3 rounded-full surface-pill text-[12px] font-mono text-zinc-400 hover:text-zinc-100 transition-colors cursor-pointer"
                  >
                    <span>{shortAddr(data.contractId, 5, 4)}</span>
                    {copied ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-zinc-500" />
                    )}
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-4 text-[12px] text-zinc-500 pt-1">
                <span>Zero wallet setup needed to run live Testnet calls.</span>
                <span className="hidden sm:inline font-mono text-zinc-600">
                  Press ⌘K to jump anywhere
                </span>
              </div>
            </motion.div>

            {/* Right: Verdict-First Live Soroban Telemetry + Interactive 18-Run Pulse Strip */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.38, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-6 surface-card rounded-3xl p-6 space-y-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
                    Verdict-First Telemetry · Policy #1
                  </div>
                  <div className="font-display text-[17px] font-semibold text-zinc-100 mt-0.5">
                    {policy ? policy.label : "Autonomous x402 Research Agent"}
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/12 text-emerald-300 text-[11px] font-mono shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  {policy?.frozen ? "VAULT FROZEN" : "ENFORCING · 0 LEAKS"}
                </span>
              </div>

              {/* 4 Tabular KPI Islands */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="surface-elevated rounded-2xl p-3.5">
                  <div className="text-[11px] text-zinc-500">Approved x402</div>
                  <div className="font-display text-2xl font-bold text-zinc-50 tabular-nums mt-1">
                    {loading ? "—" : stats?.total_approved ?? 0}
                  </div>
                </div>
                <div className="surface-elevated rounded-2xl p-3.5">
                  <div className="text-[11px] text-zinc-500">Blocked Attacks</div>
                  <div className="font-display text-2xl font-bold text-rose-400 tabular-nums mt-1">
                    {loading ? "—" : stats?.total_blocked ?? 0}
                  </div>
                </div>
                <div className="surface-elevated rounded-2xl p-3.5">
                  <div className="text-[11px] text-zinc-500">XLM Settled</div>
                  <div className="font-display text-xl font-bold text-emerald-400 tabular-nums mt-1.5">
                    {loading ? "—" : stroopsToXlm(stats?.total_volume_stroops || "0")}
                  </div>
                </div>
                <div className="surface-elevated rounded-2xl p-3.5">
                  <div className="text-[11px] text-zinc-500">XLM Protected</div>
                  <div className="font-display text-xl font-bold text-zinc-100 tabular-nums mt-1.5">
                    {loading ? "—" : stroopsToXlm(stats?.total_saved_stroops || "0")}
                  </div>
                </div>
              </div>

              {/* Interactive Live On-Chain Run Bars (Click/Hover any run) */}
              <div className="surface-elevated rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-zinc-400">
                    RECENT ON-CHAIN RUNS ({stats?.total_audits ?? audits.length} TOTAL)
                  </span>
                  <span className="text-zinc-500">Hover or tap any bar</span>
                </div>

                <div className="flex items-end gap-1.5 h-11 pt-1">
                  {barAudits.length > 0
                    ? barAudits.map((a, idx) => {
                        const active = idx === activeBarIdx;
                        return (
                          <button
                            key={a.id}
                            type="button"
                            onMouseEnter={() => setActiveBarIdx(idx)}
                            onClick={() => setActiveBarIdx(idx)}
                            aria-label={`Inspect Audit #${a.id}`}
                            className={`flex-1 rounded-full transition-all cursor-pointer ${
                              a.approved
                                ? active
                                  ? "bg-emerald-300 h-10"
                                  : "bg-emerald-500/55 hover:bg-emerald-400 h-7"
                                : active
                                ? "bg-rose-400 h-10"
                                : "bg-rose-500/60 hover:bg-rose-400 h-8"
                            }`}
                          />
                        );
                      })
                    : Array.from({ length: 14 }).map((_, i) => (
                        <div
                          key={i}
                          className="flex-1 h-6 rounded-full bg-white/5 animate-pulse"
                        />
                      ))}
                </div>

                {/* Selected Bar Receipt Preview */}
                {selectedAudit && selectedReason && (
                  <div className="surface-deep rounded-xl px-3.5 py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {selectedAudit.approved ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : (
                        <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div className="font-mono text-[12px] text-zinc-100 truncate">
                          #{selectedAudit.id} · {selectedAudit.endpoint}
                        </div>
                        <div className="font-mono text-[11px] text-zinc-500 truncate">
                          {selectedAudit.approved
                            ? `Settled · Ledger #${selectedAudit.ledger} · sha256:${selectedAudit.request_hash.slice(0, 10)}`
                            : `Blocked (${selectedReason.code}) · 0 XLM sent · Ledger #${selectedAudit.ledger}`}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`font-mono text-[12px] tabular-nums ${
                          selectedAudit.approved
                            ? "text-emerald-400"
                            : "text-rose-400 line-through"
                        }`}
                      >
                        {stroopsToXlm(selectedAudit.amount)} XLM
                      </span>
                      {selectedAudit.tx_hash ? (
                        <a
                          href={explorerTxUrl(selectedAudit.tx_hash)}
                          target="_blank"
                          rel="noreferrer"
                          title="Verify on Stellar Expert"
                          className="p-1.5 rounded-full bg-white/5 hover:bg-white/10 text-zinc-300"
                        >
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </a>
                      ) : (
                        data?.contractId && (
                          <a
                            href={explorerContractUrl(data.contractId)}
                            target="_blank"
                            rel="noreferrer"
                            title="Inspect Contract"
                            className="p-1.5 rounded-full bg-white/5 hover:bg-white/10 text-zinc-300"
                          >
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </a>
                        )
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between text-[12px] text-zinc-500 px-1">
                <span className="font-mono text-[11px]">
                  Autonomous cron active · soroban-testnet.stellar.org
                </span>
                <Link
                  href="/app"
                  className="text-zinc-200 hover:text-white inline-flex items-center gap-1 font-medium"
                >
                  <span>Full Audit Console</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </motion.div>
          </div>
        </section>

        {/* MARQUEE STRIP */}
        <div className="w-full max-w-full py-3.5 bg-[#0a0a0d] overflow-hidden">
          <div className="animate-marquee">
            {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
              <div
                key={idx}
                className="inline-flex items-center gap-7 px-5 text-[11px] font-mono tracking-[0.22em] uppercase text-zinc-400"
              >
                <span>{item}</span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400/70" />
              </div>
            ))}
          </div>
        </div>

        {/* SECTION 2: INTERACTIVE GUARDRAIL SIMULATOR + SDK TABS */}
        <GuardrailSimulator />

        {/* SECTION 3: ASYMMETRIC BENTO GRID (CORE MECHANICS & GUARANTEES) */}
        <section id="mechanics" className="mx-auto max-w-6xl px-5 sm:px-6 py-16 sm:py-24">
          <div className="max-w-2xl mb-12 space-y-2">
            <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-zinc-500">
              Enforced in Rust · Zero Off-Chain Relayers
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-zinc-50">
              Prompt injection cannot drain a Leash vault.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            {/* Wide Card 1: Key Isolation & 0.00 XLM Leak */}
            <div className="md:col-span-7 surface-card rounded-3xl p-7 sm:p-8 flex flex-col justify-between gap-6">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-2">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-400">
                    Delegated Agent Auth
                  </div>
                  <h3 className="font-display text-2xl font-semibold text-zinc-50">
                    Your agent never touches treasury keys.
                  </h3>
                </div>
                <IconPolicyGate className="w-7 h-7 text-emerald-400 shrink-0" />
              </div>

              <p className="text-[14px] leading-relaxed text-zinc-400 max-w-lg">
                You fund <span className="font-mono text-zinc-200">LeashVault</span>{" "}
                once as the owner and assign a restricted session key to your agent.
                Even if a malicious tool hijacks the prompt, Soroban rejects any
                unapproved wallet or over-cap charge before a single stroop moves.
              </p>

              <div className="grid grid-cols-3 gap-3 pt-2">
                <div className="surface-elevated rounded-2xl p-3.5">
                  <div className="font-display text-2xl font-bold text-emerald-400 tabular-nums">
                    0.00
                  </div>
                  <div className="text-[11px] text-zinc-500 mt-0.5">
                    XLM leaked on attack
                  </div>
                </div>
                <div className="surface-elevated rounded-2xl p-3.5">
                  <div className="font-display text-2xl font-bold text-zinc-100 tabular-nums">
                    11
                  </div>
                  <div className="text-[11px] text-zinc-500 mt-0.5">
                    Typed LeashError codes
                  </div>
                </div>
                <div className="surface-elevated rounded-2xl p-3.5">
                  <div className="font-display text-2xl font-bold text-zinc-100 tabular-nums">
                    8/8
                  </div>
                  <div className="text-[11px] text-zinc-500 mt-0.5">
                    Soroban unit tests
                  </div>
                </div>
              </div>
            </div>

            {/* Card 2: Rolling 24h Window */}
            <div className="md:col-span-5 surface-card rounded-3xl p-7 sm:p-8 flex flex-col justify-between gap-6">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
                    Self-Resetting Window
                  </div>
                  <div className="font-display text-4xl font-bold text-zinc-50 tabular-nums mt-2">
                    86,400s
                  </div>
                </div>
                <IconAtomicSettle className="w-7 h-7 text-zinc-300" />
              </div>
              <p className="text-[14px] leading-relaxed text-zinc-400">
                Daily budgets roll over automatically on ledger timestamps without
                cron keepers or manual top-up transactions.
              </p>
              <div className="surface-elevated rounded-2xl p-3.5 font-mono text-[11px] text-zinc-300">
                if now &gt;= window_start + 86_400 &#123; window_spent = 0 &#125;
              </div>
            </div>

            {/* Card 3: SHA-256 Replay Protection */}
            <div className="md:col-span-5 surface-card rounded-3xl p-7 sm:p-8 flex flex-col justify-between gap-5">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
                    Anti-Double-Charge
                  </div>
                  <h3 className="font-display text-xl font-semibold text-zinc-100">
                    SHA-256 Replay Lock
                  </h3>
                </div>
                <IconHttp402 className="w-7 h-7 text-zinc-300" />
              </div>
              <p className="text-[14px] leading-relaxed text-zinc-400">
                Every HTTP 402 challenge carries a 32-byte request fingerprint stored
                in Soroban persistent storage so a retrying agent can never pay twice
                for the same call.
              </p>
            </div>

            {/* Wide Card 4: Drop-in SDK + Forensic Audit */}
            <div className="md:col-span-7 surface-card rounded-3xl p-7 sm:p-8 flex flex-col justify-between gap-5">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-400">
                    Built for Developers
                  </div>
                  <h3 className="font-display text-xl font-semibold text-zinc-100">
                    5-line TypeScript SDK + Forensic On-Chain Receipts
                  </h3>
                </div>
                <IconAuditLedger className="w-7 h-7 text-zinc-300 shrink-0" />
              </div>
              <p className="text-[14px] leading-relaxed text-zinc-400">
                Wrap standard <span className="font-mono text-zinc-200">fetch()</span>{" "}
                with <span className="font-mono text-zinc-200">createLeashFetch()</span>.
                Every approved payment and every thwarted rogue charge writes an
                immutable <span className="font-mono text-zinc-200">AuditRecord</span>{" "}
                anyone can verify by transaction hash.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/docs"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-zinc-100 text-zinc-950 text-[12px] font-medium hover:bg-white transition-colors"
                >
                  <span>Read SDK Documentation</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  href="/app"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full surface-elevated text-[12px] text-zinc-200 hover:bg-[#1e1e26] transition-colors"
                >
                  <span>Verify Any Tx Hash</span>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 4: PRODUCT MODULES SHOWCASE */}
        <section className="mx-auto max-w-6xl px-5 sm:px-6 pb-20">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                tag: "/app",
                title: "Live Agent Console",
                desc: "Trigger real Stellar Testnet x402 payments, launch rogue attacks, toggle the kill switch, or deploy your own Varial/Freighter policy.",
                href: "/app",
                external: false,
              },
              {
                tag: "/docs",
                title: "Protocol & SDK Docs",
                desc: "Complete x402 handshake spec, Soroban LeashVault ABI, 11 deterministic error codes, and TypeScript SDK integration guide.",
                href: "/docs",
                external: false,
              },
              {
                tag: "GitHub",
                title: "Open-Source Repository",
                desc: "Rust Soroban contract (8/8 tests, 0 warnings), @leash-protocol/x402-stellar SDK, CLI verifier, and Next.js console.",
                href: "https://github.com/ErpalCommunity/leash",
                external: true,
              },
            ].map((mod) =>
              mod.external ? (
                <a
                  key={mod.title}
                  href={mod.href}
                  target="_blank"
                  rel="noreferrer"
                  className="surface-card rounded-3xl p-7 flex flex-col justify-between gap-6 hover:bg-[#131319] transition-colors group"
                >
                  <div className="space-y-2">
                    <span className="font-mono text-[11px] text-emerald-400">
                      {mod.tag} ↗
                    </span>
                    <h3 className="font-display text-xl font-semibold text-zinc-100 group-hover:text-white">
                      {mod.title}
                    </h3>
                    <p className="text-[13px] leading-relaxed text-zinc-400">
                      {mod.desc}
                    </p>
                  </div>
                  <span className="text-[12px] font-medium text-zinc-200 inline-flex items-center gap-1.5">
                    Inspect Repository <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </a>
              ) : (
                <Link
                  key={mod.title}
                  href={mod.href}
                  className="surface-card rounded-3xl p-7 flex flex-col justify-between gap-6 hover:bg-[#131319] transition-colors group"
                >
                  <div className="space-y-2">
                    <span className="font-mono text-[11px] text-emerald-400">
                      {mod.tag}
                    </span>
                    <h3 className="font-display text-xl font-semibold text-zinc-100 group-hover:text-white">
                      {mod.title}
                    </h3>
                    <p className="text-[13px] leading-relaxed text-zinc-400">
                      {mod.desc}
                    </p>
                  </div>
                  <span className="text-[12px] font-medium text-zinc-200 inline-flex items-center gap-1.5">
                    Open Module <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </Link>
              )
            )}
          </div>
        </section>
      </main>

      {/* FLOATING ISLAND FOOTER */}
      <footer className="relative z-20 mx-auto max-w-6xl w-full px-5 sm:px-6 pb-10">
        <div className="surface-card rounded-3xl px-6 py-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[12px] text-zinc-500">
          <div className="flex items-center gap-3">
            <LeashLogo size={24} />
            <img
              src="/icons/stellar.svg"
              alt="Stellar"
              className="w-4 h-4 rounded-full opacity-85"
            />
            <span>
              Leash · Built on Stellar Soroban (Testnet) for Stellar Hacks: Full Orbit
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <Link href="/app" className="hover:text-zinc-200 transition-colors">
              Console
            </Link>
            <Link href="/docs" className="hover:text-zinc-200 transition-colors">
              Docs
            </Link>
            <a
              href="https://github.com/ErpalCommunity/leash"
              target="_blank"
              rel="noreferrer"
              className="hover:text-zinc-200 transition-colors"
            >
              GitHub ↗
            </a>
            {data?.contractId && (
              <a
                href={explorerContractUrl(data.contractId)}
                target="_blank"
                rel="noreferrer"
                className="font-mono text-zinc-400 hover:text-emerald-400 transition-colors"
              >
                {shortAddr(data.contractId, 6, 4)} ↗
              </a>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
