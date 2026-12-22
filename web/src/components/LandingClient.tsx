"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform, AnimatePresence } from "framer-motion";
import { ArrowRight, ArrowUpRight, Check, Copy } from "lucide-react";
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

const MANIFESTO_TOKENS: Array<{ text: string; accent?: boolean }> = [
  { text: "Autonomous" },
  { text: "agents" },
  { text: "will" },
  { text: "pay" },
  { text: "for" },
  { text: "every" },
  { text: "API" },
  { text: "they" },
  { text: "touch." },
  { text: "Without" },
  { text: "a" },
  { text: "firewall," },
  { text: "one", accent: true },
  { text: "rogue", accent: true },
  { text: "prompt", accent: true },
  { text: "empties" },
  { text: "your" },
  { text: "treasury." },
  { text: "Leash" },
  { text: "replaces" },
  { text: "trust" },
  { text: "with" },
  { text: "on-chain", accent: true },
  { text: "law.", accent: true },
];

const STAGES = [
  {
    roman: "I",
    tag: "HTTP 402 HANDSHAKE",
    title: "The agent hits a metered x402 API.",
    body: "When an autonomous agent calls any paid data or inference endpoint, the server responds with HTTP 402 Payment Required, publishing the merchant address, exact stroops price, and a unique SHA-256 request fingerprint.",
    metricLabel: "CHALLENGE HEADER",
    metricValue: "402 · X-PAYMENT-REQUIRED",
  },
  {
    roman: "II",
    tag: "DELEGATED SOROBAN POLICY",
    title: "Soroban checks every rule before a stroop moves.",
    body: "The delegated agent keypair never touches your main wallet. It invokes LeashVault on Stellar Protocol 30, which deterministically verifies per-call cap, rolling 24-hour window, merchant allowlist, replay hash, and freeze state.",
    metricLabel: "ENFORCEMENT LAYER",
    metricValue: "5 ON-CHAIN INVARIANTS",
  },
  {
    roman: "III",
    tag: "ATOMIC SETTLEMENT OR ZERO-SPEND BLOCK",
    title: "Approved calls settle. Rogue charges hit a wall.",
    body: "Compliant requests settle via Stellar Asset Contract in one ledger and unlock HTTP 200 OK. Overcharges or prompt-injected wallets transfer 0 XLM and write an immutable blocked receipt directly to Soroban storage.",
    metricLabel: "ROGUE PROTECTION",
    metricValue: "0.00 XLM TRANSFERRED",
  },
  {
    roman: "IV",
    tag: "INSTANT KILL SWITCH & PUBLIC AUDIT",
    title: "One tap freezes the vault. Every run is provable.",
    body: "Owners can freeze or withdraw unspent XLM at any moment. Every approved payment and every thwarted attack carries a ledger sequence and Stellar Expert transaction hash anyone can independently verify.",
    metricLabel: "VERIFICATION",
    metricValue: "STELLAR EXPERT + CLI",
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

function StageVisual({ active }: { active: number }) {
  return (
    <div className="relative w-full h-full bg-[#0b0907] overflow-hidden flex flex-col justify-between p-6 sm:p-8">
      {/* Subtle architectural radial lighting */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-700"
        style={{
          background:
            active === 2
              ? "radial-gradient(60% 60% at 50% 45%, rgba(251,113,133,0.14), transparent 70%)"
              : "radial-gradient(60% 60% at 50% 45%, rgba(210,173,102,0.14), transparent 70%)",
        }}
      />

      {/* Top technical strip */}
      <div className="relative z-10 flex items-center justify-between text-[11px] font-mono tracking-[0.18em] uppercase text-[#9a9184]">
        <span>LEASHVAULT // STAGE 0{active + 1}</span>
        <span className="text-[#d2ad66]">{STAGES[active].metricValue}</span>
      </div>

      {/* Central animated schematic */}
      <div className="relative z-10 my-auto py-8">
        <AnimatePresence mode="wait">
          {active === 0 && (
            <motion.div
              key="s0"
              initial={{ opacity: 0, scale: 1.04 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.55 }}
              className="space-y-4 font-mono text-[12px]"
            >
              <div className="border border-[rgba(236,228,214,0.14)] bg-[#070605]/90 p-4 space-y-2">
                <div className="flex items-center justify-between text-[#9a9184]">
                  <span>GET /api/x402/market-quote</span>
                  <span className="text-[#d2ad66]">HTTP 402</span>
                </div>
                <div className="h-[1px] bg-[rgba(236,228,214,0.08)]" />
                <div className="text-[#ece4d6]/85 space-y-1 text-[11px]">
                  <div>scheme: <span className="text-[#d2ad66]">soroban-leash</span></div>
                  <div>price: <span className="text-[#ece4d6]">2,500,000 stroops (0.25 XLM)</span></div>
                  <div>merchant: <span className="text-[#9a9184]">GDI7W...SAHX</span></div>
                  <div>request_hash: <span className="text-[#9a9184]">sha256:9f4a81c0e3...</span></div>
                </div>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-[#9a9184]">
                <span className="w-2 h-2 rounded-full bg-[#d2ad66] animate-pulse" />
                <span>Agent intercepts 402 challenge and prepares Soroban invocation</span>
              </div>
            </motion.div>
          )}

          {active === 1 && (
            <motion.div
              key="s1"
              initial={{ opacity: 0, scale: 1.04 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.55 }}
              className="grid grid-cols-1 gap-2 font-mono text-[11px]"
            >
              {[
                ["1. agent.require_auth()", "VERIFIED", true],
                ["2. !policy.frozen && now < expires_at", "ACTIVE", true],
                ["3. merchants.contains(merchant)", "ALLOWLISTED", true],
                ["4. amount <= per_tx_cap (2.00 XLM)", "PASS", true],
                ["5. window_spent + amount <= 10.00 XLM", "PASS", true],
              ].map(([rule, state], i) => (
                <motion.div
                  key={String(rule)}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.07 }}
                  className="flex items-center justify-between border border-[rgba(236,228,214,0.12)] bg-[#070605]/90 px-3.5 py-2.5"
                >
                  <span className="text-[#ece4d6]/90">{rule}</span>
                  <span className="text-emerald-400 tracking-wider">{state}</span>
                </motion.div>
              ))}
            </motion.div>
          )}

          {active === 2 && (
            <motion.div
              key="s2"
              initial={{ opacity: 0, scale: 1.04 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.55 }}
              className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-[11px]"
            >
              <div className="border border-emerald-400/30 bg-emerald-500/[0.04] p-4 space-y-2">
                <div className="text-emerald-400 tracking-widest">COMPLIANT CALL</div>
                <div className="text-[18px] text-[#ece4d6]">0.25 XLM</div>
                <div className="text-[#9a9184]">Settled via XLM SAC</div>
                <div className="text-emerald-400 pt-1">→ HTTP 200 OK</div>
              </div>
              <div className="border border-rose-400/35 bg-rose-500/[0.05] p-4 space-y-2">
                <div className="text-rose-400 tracking-widest">ROGUE UPSELL</div>
                <div className="text-[18px] text-rose-300 line-through">25.00 XLM</div>
                <div className="text-[#9a9184]">Error #6: PerTxCapExceeded</div>
                <div className="text-rose-400 pt-1">→ 0 XLM SENT · LOGGED</div>
              </div>
            </motion.div>
          )}

          {active === 3 && (
            <motion.div
              key="s3"
              initial={{ opacity: 0, scale: 1.04 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.55 }}
              className="border border-[rgba(210,173,102,0.3)] bg-[#070605]/90 p-5 space-y-3 font-mono text-[11px]"
            >
              <div className="flex items-center justify-between">
                <span className="text-[#d2ad66] tracking-widest">IMMUTABLE AUDIT RECORD</span>
                <span className="text-[#9a9184]">LEDGER #6388989</span>
              </div>
              <div className="h-[1px] bg-[rgba(236,228,214,0.1)]" />
              <div className="grid grid-cols-2 gap-y-2 text-[#9a9184]">
                <span>Policy Vault</span>
                <span className="text-[#ece4d6] text-right">#1 (50 XLM)</span>
                <span>Kill Switch</span>
                <span className="text-emerald-400 text-right">OWNER CONTROLLED</span>
                <span>Explorer Proof</span>
                <span className="text-[#d2ad66] text-right">stellar.expert ↗</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Roman counter + 4-segment progress bar (exact imperialmine rhythm) */}
      <div className="relative z-10 flex items-end justify-between border-t border-[rgba(236,228,214,0.1)] pt-4">
        <div className="font-serif text-3xl sm:text-4xl text-[#d2ad66] leading-none">
          {STAGES[active].roman}{" "}
          <span className="text-[#5d564d] text-xl">/ IV</span>
        </div>
        <div className="flex items-center gap-1.5 w-36">
          {STAGES.map((s, idx) => (
            <div
              key={s.roman}
              className="h-[2px] flex-1 transition-all duration-500"
              style={{
                background:
                  idx <= active ? "#d2ad66" : "rgba(236,228,214,0.16)",
              }}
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

  const manifestoRef = useRef<HTMLDivElement>(null);
  const stageRefs = useRef<Array<HTMLDivElement | null>>([]);

  const { scrollYProgress: manifestoProgress } = useScroll({
    target: manifestoRef,
    offset: ["start 82%", "end 45%"],
  });
  const [litWords, setLitWords] = useState(4);

  useEffect(() => {
    const timer = setTimeout(() => setShowIntro(false), 820);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    return manifestoProgress.on("change", (v) => {
      const count = Math.max(2, Math.round(v * MANIFESTO_TOKENS.length));
      setLitWords(count);
    });
  }, [manifestoProgress]);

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

  const heroParallaxRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroParallaxRef,
    offset: ["start start", "end start"],
  });
  const heroY = useTransform(heroScroll, [0, 1], [0, 90]);
  const heroOpacity = useTransform(heroScroll, [0, 0.85], [1, 0.25]);

  return (
    <div className="min-h-screen flex flex-col relative bg-[#070605]">
      <AtmosphereCanvas />

      {/* CINEMATIC PRELOADER */}
      <AnimatePresence>
        {showIntro && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-[100] bg-[#070605] flex flex-col items-center justify-center gap-5"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <LeashLogo size={52} />
            </motion.div>
            <motion.div
              initial={{ opacity: 0, letterSpacing: "0.75em" }}
              animate={{ opacity: 1, letterSpacing: "0.36em" }}
              transition={{ duration: 0.6 }}
              className="text-[12px] uppercase text-[#d2ad66] font-medium pl-1"
            >
              LEASH PROTOCOL
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <Navbar />

      <main className="flex-1 relative z-20">
        {/* BEAT 1: FULL-VIEWPORT ARCHITECTURAL HERO */}
        <section
          ref={heroParallaxRef}
          className="relative min-h-[calc(100svh-64px)] flex flex-col justify-between overflow-hidden"
        >
          {/* Ambient warm obsidian radial light + subtle flickering orb */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-32 right-[-10%] w-[720px] h-[720px] rounded-full ambient-orb mix-blend-screen"
            style={{
              background:
                "radial-gradient(circle, rgba(210,173,102,0.16) 0%, rgba(138,106,51,0.06) 42%, transparent 72%)",
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-[-8%] w-[540px] h-[540px] rounded-full mix-blend-screen opacity-40"
            style={{
              background:
                "radial-gradient(circle, rgba(255,122,42,0.10) 0%, transparent 68%)",
            }}
          />

          <motion.div
            style={{ y: heroY, opacity: heroOpacity }}
            className="mx-auto max-w-[1320px] w-full px-5 sm:px-10 pt-14 sm:pt-20 pb-12 flex-1 flex flex-col justify-center"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-end">
              <div className="lg:col-span-9 space-y-7">
                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.15 }}
                  className="eyebrow-rule"
                >
                  Stellar Soroban · x402 Agent Firewall
                </motion.div>

                <motion.h1
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7, delay: 0.25 }}
                  className="text-[44px] sm:text-[68px] lg:text-[92px] font-medium tracking-[-0.03em] leading-[0.94] text-[#ece4d6]"
                >
                  Put an on-chain{" "}
                  <span className="font-serif italic text-gold-metallic font-normal">
                    spending leash
                  </span>{" "}
                  on your AI agent.
                </motion.h1>

                <motion.p
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.65, delay: 0.38 }}
                  className="text-[16px] sm:text-[18px] leading-[1.6] text-[#c4bbae] max-w-2xl"
                >
                  Give your agent a 10 XLM daily budget on Stellar. It settles{" "}
                  <span className="font-mono text-[14px] text-[#ece4d6]">HTTP 402</span>{" "}
                  APIs automatically, while Soroban blocks every overcharge,
                  prompt-injected merchant, and replay attack at the contract layer.
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.48 }}
                  className="flex flex-wrap items-center gap-4 pt-2"
                >
                  <Link
                    href="/app"
                    className="btn-gold inline-flex items-center gap-3 px-7 py-4 text-[11px] font-semibold tracking-[0.22em] uppercase"
                  >
                    <span>Open Live Console</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>

                  {data?.contractId && (
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(data.contractId);
                        setCopied(true);
                        setTimeout(() => setCopied(false), 1800);
                      }}
                      className="btn-ghost relative inline-flex items-center gap-3 px-5 py-4 text-[11px] font-mono tracking-[0.06em] text-[#ece4d6] cursor-pointer"
                    >
                      <img
                        src="/icons/stellar.svg"
                        alt="Stellar"
                        className="w-4 h-4 rounded-full"
                      />
                      <span>{shortAddr(data.contractId, 8, 6)}</span>
                      {copied ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-[#9a9184]" />
                      )}
                      {copied && (
                        <span className="absolute -top-8 left-1/2 -translate-x-1/2 bg-[#d2ad66] text-black text-[10px] font-sans font-semibold tracking-[0.18em] uppercase px-2.5 py-1">
                          Copied
                        </span>
                      )}
                    </button>
                  )}
                </motion.div>
              </div>

              {/* Right vertical scroll cue + live status */}
              <div className="lg:col-span-3 flex lg:flex-col items-center lg:items-end justify-between gap-6 text-[11px] tracking-[0.2em] uppercase text-[#9a9184]">
                <div className="flex items-center gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-[#ff7a2a] shadow-[0_0_12px_#ff7a2a] animate-pulse" />
                  <span className="text-[#ece4d6]">
                    {policy?.frozen ? "Vault Frozen" : "Testnet Enforcing"}
                  </span>
                </div>

                <div className="hidden lg:flex flex-col items-center gap-3 pt-6">
                  <span className="text-[10px] tracking-[0.28em] text-[#5d564d]">
                    SCROLL
                  </span>
                  <div className="w-[1px] h-12 bg-[rgba(236,228,214,0.12)] overflow-hidden">
                    <div className="w-full h-full bg-gradient-to-b from-transparent via-[#d2ad66] to-transparent animate-scroll-cue" />
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Bottom-Anchored Live Proof Telemetry Bar (4-col collapsed hairline) */}
          <div className="mx-auto max-w-[1320px] w-full px-5 sm:px-10 pb-8">
            <div className="grid grid-cols-2 lg:grid-cols-4 arch-glass">
              {[
                {
                  k: "APPROVED X402 CALLS",
                  v: loading ? "—" : String(stats?.total_approved ?? 0),
                  s: "Settled on Stellar Testnet",
                  color: "text-[#ece4d6]",
                },
                {
                  k: "ROGUE ATTACKS BLOCKED",
                  v: loading ? "—" : String(stats?.total_blocked ?? 0),
                  s: "0.00 XLM leaked on-chain",
                  color: "text-rose-400",
                },
                {
                  k: "XLM PROTECTED",
                  v: loading
                    ? "—"
                    : `${stroopsToXlm(stats?.total_saved_stroops || "0")} XLM`,
                  s: "Blocked by Soroban caps",
                  color: "text-[#d2ad66]",
                },
                {
                  k: "ACTIVE POLICY VAULT",
                  v: policy ? `${stroopsToXlm(policy.balance)} XLM` : "—",
                  s: "2 XLM / call · 10 XLM / 24h",
                  color: "text-emerald-400",
                },
              ].map((cell, i) => (
                <div
                  key={cell.k}
                  className={`p-5 sm:p-6 ${
                    i > 0 ? "border-t lg:border-t-0 lg:border-l border-[rgba(236,228,214,0.12)]" : ""
                  } ${i === 1 ? "border-l lg:border-l" : ""} ${
                    i === 3 ? "border-l" : ""
                  }`}
                >
                  <div className="text-[10px] tracking-[0.24em] uppercase text-[#9a9184]">
                    {cell.k}
                  </div>
                  <div
                    className={`font-serif text-3xl sm:text-[38px] font-medium tabular-nums leading-tight mt-2 ${cell.color}`}
                  >
                    {cell.v}
                  </div>
                  <div className="text-[12px] text-[#5d564d] mt-1">{cell.s}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* BEAT 2: INFINITE MARQUEE RIBBON */}
        <div className="border-y border-[rgba(236,228,214,0.12)] bg-[#0e0c0a]/80 py-5 overflow-hidden">
          <div className="animate-marquee">
            {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
              <div
                key={idx}
                className="inline-flex items-center gap-8 px-6 text-[13px] sm:text-[15px] tracking-[0.26em] uppercase text-[#cfc6b8]"
              >
                <span>{item}</span>
                <span className="text-[#d2ad66] text-[12px]">✦</span>
              </div>
            ))}
          </div>
        </div>

        {/* BEAT 3: I · THE IDEA — SCROLL-SCRUBBED WORD-BY-WORD MANIFESTO */}
        <section
          id="manifesto"
          ref={manifestoRef}
          className="mx-auto max-w-[1320px] px-5 sm:px-10 py-28 sm:py-40"
        >
          <div className="eyebrow-rule mb-10">I · The Thesis</div>

          <p className="font-serif text-[34px] sm:text-[54px] lg:text-[74px] leading-[1.06] tracking-[-0.01em] max-w-[21ch]">
            {MANIFESTO_TOKENS.map((tok, idx) => {
              const lit = idx < litWords;
              return (
                <span
                  key={idx}
                  className={`inline-block mr-[0.26em] transition-opacity duration-300 ${
                    tok.accent ? "italic text-[#d2ad66]" : "text-[#ece4d6]"
                  }`}
                  style={{ opacity: lit ? 1 : 0.14 }}
                >
                  {tok.text}
                </span>
              );
            })}
          </p>

          <div className="mt-16 pt-8 border-t border-[rgba(236,228,214,0.12)] grid grid-cols-1 md:grid-cols-2 gap-8 text-[15px] leading-relaxed text-[#9a9184]">
            <p>
              Stellar shipped x402 agent payments and delegated smart-account auth
              in 2026. Yet most agents still hold raw private keys with unlimited
              access to every dollar in the wallet.
            </p>
            <p>
              Leash puts a deterministic Rust contract between the agent and your
              treasury. Even if an attacker hijacks the LLM via prompt injection,
              Soroban rejects every over-cap or unapproved payment before a single
              stroop leaves the vault.
            </p>
          </div>
        </section>

        {/* BEAT 4: II · STICKY SPLIT-SCREEN 4-STAGE STORYTELLING */}
        <section
          id="stages"
          className="border-t border-[rgba(236,228,214,0.12)] mx-auto max-w-[1320px] px-5 sm:px-10 py-24 sm:py-32"
        >
          <div className="eyebrow-rule mb-14">II · How Leash Works</div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
            {/* Sticky Left Viewport */}
            <div className="lg:col-span-7 lg:sticky lg:top-24">
              <div className="aspect-[16/10] w-full border border-[rgba(236,228,214,0.14)]">
                <StageVisual active={activeStage} />
              </div>
            </div>

            {/* Scrolling Right Stages */}
            <div className="lg:col-span-5 space-y-24 lg:space-y-44 py-4 lg:py-10">
              {STAGES.map((stage, idx) => {
                const isActive = idx === activeStage;
                return (
                  <div
                    key={stage.roman}
                    ref={(el) => {
                      stageRefs.current[idx] = el;
                    }}
                    onClick={() => setActiveStage(idx)}
                    className="cursor-pointer transition-opacity duration-500 space-y-4"
                    style={{ opacity: isActive ? 1 : 0.28 }}
                  >
                    <div className="text-[11px] font-mono tracking-[0.26em] uppercase text-[#d2ad66]">
                      {stage.roman} · {stage.tag}
                    </div>
                    <h3 className="font-serif text-3xl sm:text-[40px] leading-[1.08] text-[#ece4d6]">
                      {stage.title}
                    </h3>
                    <p className="text-[15px] leading-[1.7] text-[#c4bbae]">
                      {stage.body}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* BEAT 5: III · LIVE TESTNET PROOF LEDGER */}
        <section
          id="proof"
          className="border-t border-[rgba(236,228,214,0.12)] bg-[#0e0c0a]/55"
        >
          <div className="mx-auto max-w-[1320px] px-5 sm:px-10 py-24 sm:py-32 space-y-12">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="space-y-4">
                <div className="eyebrow-rule">III · Live On-Chain Proof</div>
                <h2 className="font-serif text-4xl sm:text-[58px] leading-[1.02] text-[#ece4d6]">
                  Every run is recorded on{" "}
                  <span className="italic text-[#d2ad66]">Stellar Testnet.</span>
                </h2>
              </div>

              <Link
                href="/app"
                className="btn-ghost inline-flex items-center gap-2.5 px-6 py-3.5 text-[11px] tracking-[0.2em] uppercase self-start md:self-auto"
              >
                <span>Trigger Live Tx in Console</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Verifiable Audit Table */}
            <div className="border border-[rgba(236,228,214,0.12)] divide-y divide-[rgba(236,228,214,0.1)] bg-[#070605]/80">
              {audits.slice(0, 6).map((a) => {
                const reason = decodeRejectCode(a.reject_code);
                return (
                  <div
                    key={a.id}
                    className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/[0.02] transition-colors"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <span className="font-mono text-[11px] text-[#5d564d] w-8 shrink-0">
                        #{String(a.id).padStart(2, "0")}
                      </span>
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          a.approved ? "bg-emerald-400" : "bg-rose-400"
                        }`}
                      />
                      <div className="min-w-0">
                        <div className="font-mono text-[13px] text-[#ece4d6] truncate">
                          {a.endpoint}
                        </div>
                        <div className="text-[11px] font-mono text-[#9a9184] mt-0.5">
                          {a.approved
                            ? `APPROVED · Ledger #${a.ledger} · sha256:${a.request_hash.slice(0, 10)}`
                            : `BLOCKED (${reason.code}) · 0 XLM transferred · Ledger #${a.ledger}`}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-5 shrink-0 pl-12 sm:pl-0">
                      <span
                        className={`font-mono text-[13px] ${
                          a.approved ? "text-emerald-400" : "text-rose-400 line-through"
                        }`}
                      >
                        {stroopsToXlm(a.amount)} XLM
                      </span>
                      {a.tx_hash ? (
                        <a
                          href={explorerTxUrl(a.tx_hash)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-[11px] text-[#d2ad66] hover:underline"
                        >
                          <span>Verify ↗</span>
                        </a>
                      ) : (
                        data?.contractId && (
                          <a
                            href={explorerContractUrl(data.contractId)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-mono text-[11px] text-[#9a9184] hover:text-[#ece4d6]"
                          >
                            <span>Contract ↗</span>
                          </a>
                        )
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* BEAT 6: IV · THE CYCLE WITH OVERHEAD ANIMATED LIGHT CONDUIT */}
        <section className="border-t border-[rgba(236,228,214,0.12)] mx-auto max-w-[1320px] px-5 sm:px-10 py-24 sm:py-36">
          <div className="space-y-4 mb-16">
            <div className="eyebrow-rule">IV · The Execution Cycle</div>
            <h2 className="font-serif text-4xl sm:text-[54px] leading-[1.04] text-[#ece4d6]">
              Four deterministic steps. Zero blind trust.
            </h2>
          </div>

          {/* Animated overhead light-beam conduit */}
          <div className="relative h-[2px] w-full bg-[rgba(236,228,214,0.12)] mb-8 overflow-hidden">
            <span className="conduit-beam" style={{ animationDelay: "0s" }} />
            <span className="conduit-beam" style={{ animationDelay: "-1.4s" }} />
            <span className="conduit-beam" style={{ animationDelay: "-2.8s" }} />
          </div>

          {/* 4-column collapsed-border architectural grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                num: "01",
                icon: IconHttp402,
                title: "CHALLENGE",
                body: "Paid API responds with HTTP 402, exact stroops price, merchant address, and a unique SHA-256 hash.",
              },
              {
                num: "02",
                icon: IconPolicyGate,
                title: "POLICY GATE",
                body: "Soroban checks per-call cap, 24h rolling spend, merchant allowlist, session expiry, and kill switch.",
              },
              {
                num: "03",
                icon: IconAtomicSettle,
                title: "SETTLE / HALT",
                body: "Valid requests transfer XLM via SAC and unlock 200 OK. Violations move 0 stroops.",
              },
              {
                num: "04",
                icon: IconAuditLedger,
                title: "AUDIT PROOF",
                body: "Every approved or blocked call writes an immutable AuditRecord verifiable on Stellar Expert.",
              },
            ].map((card, i) => (
              <div
                key={card.num}
                className={`arch-panel p-7 flex flex-col justify-between min-h-[250px] ${
                  i > 0 ? "lg:-ml-[1px] -mt-[1px] lg:mt-0" : ""
                }`}
              >
                <div className="flex items-start justify-between">
                  <span className="font-serif text-[13px] tracking-[0.22em] text-[#d2ad66]">
                    {card.num}
                  </span>
                  <card.icon className="w-7 h-7 text-[#ece4d6]/80" />
                </div>

                <div className="mt-12 space-y-3">
                  <h4 className="font-serif text-[22px] tracking-[0.06em] text-[#ece4d6]">
                    {card.title}
                  </h4>
                  <p className="text-[14px] leading-[1.6] text-[#9a9184]">
                    {card.body}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* BEAT 7: MONUMENTAL FINAL CTA */}
        <section className="relative border-t border-[rgba(236,228,214,0.12)] py-28 sm:py-40 overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(50% 60% at 50% 50%, rgba(210,173,102,0.12), transparent 72%)",
            }}
          />
          <div className="relative z-10 mx-auto max-w-[900px] px-5 sm:px-10 text-center flex flex-col items-center gap-7">
            <LeashLogo size={46} />
            <div className="text-[11px] tracking-[0.3em] uppercase text-[#d2ad66]">
              STELLAR HACKS: FULL ORBIT · 2026
            </div>
            <h2 className="font-serif text-5xl sm:text-7xl lg:text-[94px] leading-[0.94] text-[#ece4d6]">
              Test the{" "}
              <span className="italic text-gold-metallic">firewall</span>{" "}
              live.
            </h2>
            <p className="text-[16px] text-[#9a9184] max-w-lg leading-relaxed">
              No wallet setup required. Trigger real Stellar Testnet x402 calls,
              launch simulated rogue attacks, or flip the on-chain kill switch.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
              <Link
                href="/app"
                className="btn-gold inline-flex items-center gap-3 px-8 py-4 text-[11px] font-semibold tracking-[0.22em] uppercase"
              >
                <span>Enter Agent Console</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="https://github.com/ErpalCommunity/leash"
                target="_blank"
                rel="noreferrer"
                className="btn-ghost inline-flex items-center gap-2 px-6 py-4 text-[11px] tracking-[0.2em] uppercase"
              >
                <span>Inspect Source Code</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* EDITORIAL FOOTER */}
      <footer className="relative z-20 border-t border-[rgba(236,228,214,0.12)]">
        <div className="mx-auto max-w-[1320px] px-5 sm:px-10 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] tracking-[0.16em] uppercase text-[#5d564d]">
          <div className="flex items-center gap-3">
            <img
              src="/icons/stellar.svg"
              alt="Stellar"
              className="w-4 h-4 rounded-full opacity-75"
            />
            <span>Leash · Built on Stellar Soroban (Testnet)</span>
          </div>
          <div className="flex items-center gap-6">
            <a
              href="https://github.com/ErpalCommunity/leash"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#ece4d6] transition-colors"
            >
              GitHub
            </a>
            {data?.contractId && (
              <a
                href={explorerContractUrl(data.contractId)}
                target="_blank"
                rel="noreferrer"
                className="hover:text-[#d2ad66] transition-colors font-mono"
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
