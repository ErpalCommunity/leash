"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform, AnimatePresence } from "framer-motion";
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
}

const THESIS_TOKENS: Array<{ text: string; accent?: boolean }> = [
  { text: "Autonomous" },
  { text: "agents" },
  { text: "will" },
  { text: "pay" },
  { text: "for" },
  { text: "every" },
  { text: "API" },
  { text: "they" },
  { text: "call." },
  { text: "Without" },
  { text: "a" },
  { text: "firewall," },
  { text: "one", accent: true },
  { text: "rogue", accent: true },
  { text: "prompt", accent: true },
  { text: "drains" },
  { text: "your" },
  { text: "wallet." },
  { text: "Leash" },
  { text: "enforces" },
  { text: "hard", accent: true },
  { text: "limits", accent: true },
  { text: "on-chain.", accent: true },
];

const STAGES = [
  {
    num: "01",
    tag: "HTTP 402 CHALLENGE",
    title: "Agent hits a metered x402 endpoint.",
    body: "When an AI agent calls a paid data or inference API, the server responds with HTTP 402 Payment Required, returning the merchant address, exact stroops price, and a unique SHA-256 request hash.",
    badge: "402 · X-PAYMENT-REQUIRED",
  },
  {
    num: "02",
    tag: "SOROBAN POLICY FIREWALL",
    title: "Five on-chain rules checked before a stroop moves.",
    body: "The delegated agent key invokes LeashVault on Stellar Protocol 30. Soroban verifies the per-call cap, rolling 24-hour budget, merchant allowlist, SHA-256 replay lock, and owner kill switch.",
    badge: "5 INVARIANTS IN RUST",
  },
  {
    num: "03",
    tag: "ATOMIC SETTLE OR ZERO-SPEND BLOCK",
    title: "Valid calls settle. Rogue charges hit a wall.",
    body: "Compliant requests settle via Stellar Asset Contract in one ledger and unlock HTTP 200 OK. Overcharges or prompt-injected wallets transfer 0 XLM and log an immutable blocked receipt on-chain.",
    badge: "0.00 XLM LEAKED",
  },
  {
    num: "04",
    tag: "1-CLICK KILL SWITCH & VERIFIABLE AUDIT",
    title: "Freeze at any moment. Verify every tx.",
    body: "Vault owners can freeze spending or withdraw unspent XLM anytime. Every approved payment and blocked attack carries a ledger number and Stellar Expert transaction hash.",
    badge: "PUBLIC ON-CHAIN PROOF",
  },
];

const MARQUEE_ITEMS = [
  "HTTP 402 AGENT PAYMENTS",
  "SOROBAN PROTOCOL 30",
  "24H ROLLING BUDGET",
  "MERCHANT ALLOWLIST",
  "SHA-256 REPLAY GUARD",
  "1-CLICK KILL SWITCH",
  "LIVE ON STELLAR TESTNET",
];

function StageSchematic({ active }: { active: number }) {
  return (
    <div className="surface-card rounded-3xl p-6 sm:p-8 h-full min-h-[340px] flex flex-col justify-between relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-700"
        style={{
          background:
            active === 2
              ? "radial-gradient(60% 60% at 50% 40%, rgba(244,63,94,0.10), transparent 70%)"
              : "radial-gradient(60% 60% at 50% 40%, rgba(52,211,153,0.10), transparent 70%)",
        }}
      />

      <div className="relative z-10 flex items-center justify-between text-[11px] font-mono text-zinc-500">
        <span>LEASHVAULT · STEP {STAGES[active].num}</span>
        <span className="text-emerald-400">{STAGES[active].badge}</span>
      </div>

      <div className="relative z-10 my-auto py-6">
        <AnimatePresence mode="wait">
          {active === 0 && (
            <motion.div
              key="st0"
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              transition={{ duration: 0.4 }}
              className="space-y-3 font-mono text-[12px]"
            >
              <div className="surface-elevated rounded-2xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-zinc-300">GET /api/x402/market-quote</span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 text-[11px]">
                    402 Payment Required
                  </span>
                </div>
                <div className="text-[11px] text-zinc-400 space-y-1 pt-1">
                  <div>scheme: <span className="text-zinc-200">soroban-leash</span></div>
                  <div>price: <span className="text-emerald-400">2,500,000 stroops (0.25 XLM)</span></div>
                  <div>merchant: <span className="text-zinc-300">GDI7W...SAHX</span></div>
                  <div>hash: <span className="text-zinc-500">sha256:9f4a81c0e3...</span></div>
                </div>
              </div>
              <div className="flex items-center gap-2.5 text-[11px] text-zinc-400 px-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Agent parses challenge header and builds Soroban transaction</span>
              </div>
            </motion.div>
          )}

          {active === 1 && (
            <motion.div
              key="st1"
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              transition={{ duration: 0.4 }}
              className="space-y-2 font-mono text-[11px]"
            >
              {[
                ["agent.require_auth()", "VERIFIED"],
                ["!policy.frozen && ttl_valid", "ACTIVE"],
                ["merchants.contains(merchant)", "ALLOWLISTED"],
                ["amount <= per_tx_cap (2.00 XLM)", "PASS"],
                ["window_spent + amount <= 10.00 XLM", "PASS"],
              ].map(([rule, label], i) => (
                <motion.div
                  key={rule}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.06 }}
                  className="surface-elevated rounded-xl px-3.5 py-2.5 flex items-center justify-between"
                >
                  <span className="text-zinc-300">{rule}</span>
                  <span className="text-emerald-400">{label}</span>
                </motion.div>
              ))}
            </motion.div>
          )}

          {active === 2 && (
            <motion.div
              key="st2"
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              transition={{ duration: 0.4 }}
              className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-[11px]"
            >
              <div className="surface-elevated rounded-2xl p-4 space-y-2">
                <div className="text-emerald-400">APPROVED CALL</div>
                <div className="text-xl font-semibold text-zinc-100">0.25 XLM</div>
                <div className="text-zinc-500">Settled via XLM SAC</div>
                <div className="text-emerald-400 pt-1">→ HTTP 200 OK</div>
              </div>
              <div className="surface-elevated rounded-2xl p-4 space-y-2">
                <div className="text-rose-400">ROGUE UPSELL</div>
                <div className="text-xl font-semibold text-rose-400 line-through">
                  25.00 XLM
                </div>
                <div className="text-zinc-500">PerTxCapExceeded (#6)</div>
                <div className="text-rose-400 pt-1">→ 0 XLM SENT</div>
              </div>
            </motion.div>
          )}

          {active === 3 && (
            <motion.div
              key="st3"
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              transition={{ duration: 0.4 }}
              className="surface-elevated rounded-2xl p-5 space-y-3 font-mono text-[11px]"
            >
              <div className="flex items-center justify-between">
                <span className="text-zinc-200">ON-CHAIN AUDIT RECORD</span>
                <span className="text-emerald-400">LEDGER #6388989</span>
              </div>
              <div className="grid grid-cols-2 gap-y-2 text-zinc-500 pt-1">
                <span>Vault Balance</span>
                <span className="text-zinc-200 text-right">49.25 XLM</span>
                <span>Kill Switch</span>
                <span className="text-emerald-400 text-right">OWNER READY</span>
                <span>Verification</span>
                <span className="text-zinc-300 text-right">stellar.expert ↗</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="relative z-10 flex items-center justify-between pt-3">
        <div className="font-mono text-sm text-zinc-300">
          {STAGES[active].num} <span className="text-zinc-600">/ 04</span>
        </div>
        <div className="flex items-center gap-1.5 w-32">
          {STAGES.map((s, idx) => (
            <div
              key={s.num}
              className={`h-1 rounded-full flex-1 transition-all duration-500 ${
                idx <= active ? "bg-emerald-400" : "bg-white/10"
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export function LandingClient() {
  const [data, setData] = useState<StatePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [showIntro, setShowIntro] = useState(true);
  const [copied, setCopied] = useState(false);
  const [activeStage, setActiveStage] = useState(0);
  const [litWords, setLitWords] = useState(5);

  const heroRef = useRef<HTMLDivElement>(null);
  const thesisRef = useRef<HTMLDivElement>(null);
  const stageRefs = useRef<Array<HTMLDivElement | null>>([]);

  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroY = useTransform(heroScroll, [0, 1], [0, 64]);

  const { scrollYProgress: thesisProgress } = useScroll({
    target: thesisRef,
    offset: ["start 82%", "end 45%"],
  });

  useEffect(() => {
    const t = setTimeout(() => setShowIntro(false), 680);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    return thesisProgress.on("change", (v) => {
      setLitWords(Math.max(3, Math.round(v * THESIS_TOKENS.length)));
    });
  }, [thesisProgress]);

  useEffect(() => {
    const observers: IntersectionObserver[] = [];
    stageRefs.current.forEach((el, idx) => {
      if (!el) return;
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) setActiveStage(idx);
          });
        },
        { rootMargin: "-35% 0px -35% 0px", threshold: 0.1 }
      );
      obs.observe(el);
      observers.push(obs);
    });
    return () => observers.forEach((o) => o.disconnect());
  }, []);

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

  return (
    <div className="min-h-screen flex flex-col relative obsidian-canvas">
      <AtmosphereCanvas />

      {/* CLEAN FAST PRELOADER */}
      <AnimatePresence>
        {showIntro && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-[100] bg-[#09090b] flex flex-col items-center justify-center gap-3.5"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.35 }}
            >
              <LeashLogo size={44} />
            </motion.div>
            <motion.div
              initial={{ opacity: 0, letterSpacing: "0.45em" }}
              animate={{ opacity: 1, letterSpacing: "0.24em" }}
              transition={{ duration: 0.45 }}
              className="text-[11px] font-mono uppercase text-zinc-400"
            >
              LEASH
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <Navbar />

      <main className="flex-1 relative z-20">
        {/* HERO + ABOVE-THE-FOLD LIVE PROOF */}
        <section ref={heroRef} className="mx-auto max-w-6xl px-6 pt-14 pb-20 md:pt-20 md:pb-24">
          <motion.div
            style={{ y: heroY }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start"
          >
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.1 }}
              className="lg:col-span-6 space-y-6"
            >
              <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full surface-pill text-[12px] text-zinc-300">
                <img
                  src="/icons/stellar.svg"
                  alt="Stellar"
                  className="w-3.5 h-3.5 rounded-full"
                />
                <span>Live on Stellar Testnet</span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-zinc-500">x402 + Soroban</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-semibold tracking-[-0.035em] leading-[1.06] text-zinc-50">
                Put an on-chain spending leash on your AI agent.
              </h1>

              <p className="text-[16px] sm:text-[17px] leading-relaxed text-zinc-400 max-w-xl">
                Give your agent a 10 XLM daily budget on Stellar. It pays{" "}
                <span className="text-zinc-200 font-mono text-[14px]">HTTP 402</span>{" "}
                APIs automatically, while Soroban blocks every overcharge,
                unapproved merchant, and replay attack on-chain.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/app"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-zinc-100 text-zinc-950 text-[14px] font-medium hover:bg-white transition-all hover:-translate-y-[1px]"
                >
                  <span>Try Live Agent Console</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                {data?.contractId && (
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(data.contractId);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1600);
                    }}
                    className="inline-flex items-center gap-2 px-4 py-3 rounded-full surface-pill text-[13px] font-mono text-zinc-300 hover:text-white transition-colors cursor-pointer"
                  >
                    <span>{shortAddr(data.contractId, 6, 5)}</span>
                    {copied ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-zinc-500" />
                    )}
                  </button>
                )}
              </div>

              <div className="flex items-center gap-4 pt-2 text-[12px] text-zinc-500">
                <span>No wallet required to test live Testnet calls.</span>
              </div>
            </motion.div>

            {/* Right: Live Soroban Proof Card */}
            <motion.div
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.18 }}
              className="lg:col-span-6 surface-card rounded-3xl p-6 space-y-5"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-zinc-500 font-medium">
                    Live Stellar Testnet Telemetry
                  </div>
                  <div className="text-[15px] font-medium text-zinc-100 mt-0.5">
                    {policy ? policy.label : "Autonomous x402 Research Agent"}
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-[11px] font-mono">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  {policy?.frozen ? "FROZEN" : "ENFORCING"}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="surface-elevated rounded-2xl p-3.5">
                  <div className="text-[11px] text-zinc-500">Approved x402</div>
                  <div className="text-2xl font-semibold text-zinc-50 font-mono tabular-nums mt-1">
                    {loading ? "—" : stats?.total_approved ?? 0}
                  </div>
                </div>
                <div className="surface-elevated rounded-2xl p-3.5">
                  <div className="text-[11px] text-zinc-500">Blocked Rogue</div>
                  <div className="text-2xl font-semibold text-rose-400 font-mono tabular-nums mt-1">
                    {loading ? "—" : stats?.total_blocked ?? 0}
                  </div>
                </div>
                <div className="surface-elevated rounded-2xl p-3.5">
                  <div className="text-[11px] text-zinc-500">XLM Settled</div>
                  <div className="text-xl font-semibold text-emerald-400 font-mono tabular-nums mt-1.5">
                    {loading ? "—" : stroopsToXlm(stats?.total_volume_stroops || "0")}
                  </div>
                </div>
                <div className="surface-elevated rounded-2xl p-3.5">
                  <div className="text-[11px] text-zinc-500">XLM Protected</div>
                  <div className="text-xl font-semibold text-zinc-100 font-mono tabular-nums mt-1.5">
                    {loading ? "—" : stroopsToXlm(stats?.total_saved_stroops || "0")}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-[12px] text-zinc-500 px-1">
                  <span>Latest on-chain receipts</span>
                  <Link
                    href="/app"
                    className="text-zinc-300 hover:text-white inline-flex items-center gap-1"
                  >
                    Inspect all {stats?.total_audits ?? audits.length}
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>

                {audits.slice(0, 4).map((a) => {
                  const reason = decodeRejectCode(a.reject_code);
                  return (
                    <div
                      key={a.id}
                      className="surface-elevated rounded-2xl px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {a.approved ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : (
                          <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div className="text-[13px] font-mono text-zinc-200 truncate">
                            {a.endpoint}
                          </div>
                          <div className="text-[11px] text-zinc-500">
                            {a.approved
                              ? `Settled in ledger #${a.ledger}`
                              : `Blocked: ${reason.label} · 0 XLM sent`}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <span
                          className={`text-[12px] font-mono ${
                            a.approved ? "text-emerald-400" : "text-rose-400 line-through"
                          }`}
                        >
                          {stroopsToXlm(a.amount)} XLM
                        </span>
                        {a.tx_hash && (
                          <a
                            href={explorerTxUrl(a.tx_hash)}
                            target="_blank"
                            rel="noreferrer"
                            title="Verify on Stellar Expert"
                            className="p-1.5 rounded-full bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"
                          >
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        </section>

        {/* INFINITE MARQUEE RIBBON */}
        <div className="py-4 bg-[#0d0d11]/80 overflow-hidden">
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

        {/* WORD-BY-WORD SCROLL-SCRUBBED THESIS */}
        <section id="thesis" ref={thesisRef} className="mx-auto max-w-6xl px-6 py-24 sm:py-32">
          <div className="text-[11px] font-mono uppercase tracking-[0.22em] text-emerald-400 mb-6">
            Why Leash Exists
          </div>

          <p className="text-3xl sm:text-5xl lg:text-[56px] font-semibold tracking-[-0.03em] leading-[1.12] max-w-4xl">
            {THESIS_TOKENS.map((tok, idx) => {
              const lit = idx < litWords;
              return (
                <span
                  key={idx}
                  className={`inline-block mr-[0.26em] transition-opacity duration-300 ${
                    tok.accent ? "text-emerald-400" : "text-zinc-100"
                  }`}
                  style={{ opacity: lit ? 1 : 0.16 }}
                >
                  {tok.text}
                </span>
              );
            })}
          </p>
        </section>

        {/* STICKY 4-STAGE SPLIT-SCREEN WALKTHROUGH */}
        <section id="protocol" className="mx-auto max-w-6xl px-6 py-16 sm:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            <div className="lg:col-span-6 lg:sticky lg:top-24">
              <StageSchematic active={activeStage} />
            </div>

            <div className="lg:col-span-6 space-y-20 lg:space-y-36 py-4">
              {STAGES.map((stage, idx) => {
                const isActive = idx === activeStage;
                return (
                  <div
                    key={stage.num}
                    ref={(el) => {
                      stageRefs.current[idx] = el;
                    }}
                    onClick={() => setActiveStage(idx)}
                    className="cursor-pointer transition-opacity duration-500 space-y-3"
                    style={{ opacity: isActive ? 1 : 0.28 }}
                  >
                    <div className="text-[11px] font-mono tracking-[0.2em] uppercase text-emerald-400">
                      {stage.num} · {stage.tag}
                    </div>
                    <h3 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-100">
                      {stage.title}
                    </h3>
                    <p className="text-[15px] leading-relaxed text-zinc-400">
                      {stage.body}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4-COLUMN EXECUTION FLOW WITH ANIMATED LIGHT-BEAM CONDUIT */}
        <section id="proof" className="mx-auto max-w-6xl px-6 py-20">
          <div className="max-w-xl mb-12 space-y-2">
            <div className="text-[11px] font-mono uppercase tracking-[0.22em] text-zinc-500">
              Deterministic Execution Pipeline
            </div>
            <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-50">
              Four steps from HTTP 402 to on-chain proof.
            </h2>
          </div>

          <div className="relative h-[2px] w-full bg-white/5 rounded-full mb-6 overflow-hidden">
            <span className="conduit-beam" style={{ animationDelay: "0s" }} />
            <span className="conduit-beam" style={{ animationDelay: "-1.3s" }} />
            <span className="conduit-beam" style={{ animationDelay: "-2.6s" }} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                num: "01",
                icon: IconHttp402,
                title: "402 Challenge",
                body: "API responds with X-PAYMENT-REQUIRED, exact stroops price, merchant address, and SHA-256 hash.",
              },
              {
                num: "02",
                icon: IconPolicyGate,
                title: "Policy Gate",
                body: "LeashVault checks per-call cap, 24h rolling spend, merchant allowlist, expiry, and kill switch.",
              },
              {
                num: "03",
                icon: IconAtomicSettle,
                title: "Settle or Block",
                body: "Approved calls settle via Stellar Asset Contract. Violations move 0 XLM and record the block.",
              },
              {
                num: "04",
                icon: IconAuditLedger,
                title: "Audit Receipt",
                body: "Every outcome writes an immutable AuditRecord verifiable on Stellar Expert and via CLI.",
              },
            ].map((card) => (
              <motion.div
                key={card.num}
                whileHover={{ y: -3 }}
                transition={{ duration: 0.2 }}
                className="surface-card rounded-3xl p-6 flex flex-col justify-between min-h-[220px]"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[12px] text-emerald-400">
                    {card.num}
                  </span>
                  <card.icon className="w-6 h-6 text-zinc-300" />
                </div>
                <div className="mt-10 space-y-2">
                  <h4 className="text-[17px] font-semibold tracking-tight text-zinc-100">
                    {card.title}
                  </h4>
                  <p className="text-[13px] leading-relaxed text-zinc-400">
                    {card.body}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="mx-auto max-w-6xl px-6 py-20">
          <div className="surface-card rounded-3xl p-10 sm:p-14 text-center flex flex-col items-center gap-5">
            <LeashLogo size={40} />
            <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight text-zinc-50 max-w-xl">
              Test the spending firewall live on Stellar Testnet.
            </h2>
            <p className="text-[15px] text-zinc-400 max-w-md">
              Trigger approved x402 calls, launch rogue overcharges, paste any tx
              hash to verify, or deploy your own policy with Varial / Freighter.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href="/app"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-zinc-100 text-zinc-950 text-[14px] font-medium hover:bg-white transition-all hover:-translate-y-[1px]"
              >
                <span>Open Live Console</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="https://github.com/ErpalCommunity/leash"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full surface-elevated text-[14px] text-zinc-200 hover:bg-white/10 transition-colors"
              >
                <span>View GitHub</span>
                <ArrowUpRight className="w-4 h-4 text-zinc-400" />
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-20 mx-auto max-w-6xl w-full px-6 py-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-[12px] text-zinc-500">
        <div className="flex items-center gap-2.5">
          <img
            src="/icons/stellar.svg"
            alt="Stellar"
            className="w-4 h-4 rounded-full opacity-80"
          />
          <span>Leash · Built on Stellar Soroban (Testnet) for Stellar Hacks: Full Orbit</span>
        </div>
        {data?.contractId && (
          <a
            href={explorerContractUrl(data.contractId)}
            target="_blank"
            rel="noreferrer"
            className="font-mono hover:text-zinc-300 transition-colors"
          >
            Contract: {shortAddr(data.contractId, 8, 6)} ↗
          </a>
        )}
      </footer>
    </div>
  );
}
