"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  Zap,
} from "lucide-react";
import { Navbar } from "./Navbar";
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
  error?: string;
}

export function LandingClient() {
  const [data, setData] = useState<StatePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const flowRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: flowRef,
    offset: ["start end", "end start"],
  });
  const cardY = useTransform(scrollYProgress, [0, 1], [36, -24]);
  const lineScale = useTransform(scrollYProgress, [0.1, 0.7], [0, 1]);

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
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1">
        {/* HERO + ABOVE-THE-FOLD LIVE PROOF */}
        <section className="mx-auto max-w-6xl px-6 pt-14 pb-20 md:pt-20 md:pb-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Left: Crisp 1-line Value Prop */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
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
                unapproved merchant, or replay attack on-chain.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/app"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-zinc-100 text-zinc-950 text-[14px] font-medium hover:bg-white transition-all"
                >
                  <span>Try Live Agent Console</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                {data?.contractId && (
                  <a
                    href={explorerContractUrl(data.contractId)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-full surface-pill text-[14px] text-zinc-200 hover:bg-white/10 transition-colors"
                  >
                    <span>Verify Contract</span>
                    <ArrowUpRight className="w-4 h-4 text-zinc-400" />
                  </a>
                )}
              </div>

              <p className="text-[12px] text-zinc-500 pt-1">
                No wallet required to test. Trigger real Stellar Testnet x402 calls
                and rogue attacks directly in the console.
              </p>
            </motion.div>

            {/* Right: Live Verifiable Proof Card (Above the fold) */}
            <motion.div
              id="proof"
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-6 surface-card rounded-3xl p-6 space-y-5"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[12px] uppercase tracking-wider text-zinc-500 font-medium">
                    Live Soroban Proof
                  </div>
                  <div className="text-[15px] font-medium text-zinc-100 mt-0.5">
                    {policy ? policy.label : "Autonomous x402 Research Agent"}
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-[11px] font-mono">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  {policy?.frozen ? "FROZEN" : "ENFORCING"}
                </span>
              </div>

              {/* 4 Live On-Chain Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="surface-elevated rounded-2xl p-3.5">
                  <div className="text-[11px] text-zinc-500">Approved x402</div>
                  <div className="text-2xl font-semibold text-zinc-50 font-mono mt-1">
                    {loading ? "—" : stats?.total_approved ?? 0}
                  </div>
                </div>
                <div className="surface-elevated rounded-2xl p-3.5">
                  <div className="text-[11px] text-zinc-500">Blocked Rogue</div>
                  <div className="text-2xl font-semibold text-rose-400 font-mono mt-1">
                    {loading ? "—" : stats?.total_blocked ?? 0}
                  </div>
                </div>
                <div className="surface-elevated rounded-2xl p-3.5">
                  <div className="text-[11px] text-zinc-500">XLM Settled</div>
                  <div className="text-xl font-semibold text-emerald-400 font-mono mt-1.5">
                    {loading ? "—" : stroopsToXlm(stats?.total_volume_stroops || "0")}
                  </div>
                </div>
                <div className="surface-elevated rounded-2xl p-3.5">
                  <div className="text-[11px] text-zinc-500">XLM Protected</div>
                  <div className="text-xl font-semibold text-zinc-100 font-mono mt-1.5">
                    {loading ? "—" : stroopsToXlm(stats?.total_saved_stroops || "0")}
                  </div>
                </div>
              </div>

              {/* Recent On-Chain Audit Receipts */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[12px] text-zinc-500 px-1">
                  <span>Latest on-chain receipts</span>
                  <Link href="/app" className="text-zinc-300 hover:text-white inline-flex items-center gap-1">
                    All {stats?.total_audits ?? audits.length} records
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>

                <div className="space-y-2">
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

                        <div className="flex items-center gap-3 shrink-0">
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

                  {!loading && audits.length === 0 && (
                    <div className="surface-elevated rounded-2xl p-4 text-[13px] text-zinc-500 text-center">
                      Open the console to trigger your first live Stellar Testnet x402 call.
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* SCROLL-DRIVEN ARCHITECTURE FLOW */}
        <section
          id="architecture"
          ref={flowRef}
          className="mx-auto max-w-6xl px-6 py-20"
        >
          <div className="max-w-2xl mb-12">
            <div className="text-[12px] uppercase tracking-wider text-zinc-500 font-medium mb-2">
              2026 Stellar Mixtape · x402 + Soroban Policies
            </div>
            <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-zinc-50">
              Every agent payment passes through one deterministic firewall.
            </h2>
          </div>

          <motion.div style={{ y: cardY }} className="relative">
            {/* Animated progress rail on desktop */}
            <div className="hidden md:block absolute top-10 left-12 right-12 h-[2px] bg-white/5 overflow-hidden">
              <motion.div
                style={{ scaleX: lineScale, transformOrigin: "left" }}
                className="h-full bg-gradient-to-r from-zinc-400 via-emerald-400 to-zinc-200"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[
                {
                  step: "01",
                  icon: Terminal,
                  title: "HTTP 402 Challenge",
                  body: "An AI agent calls any x402 API. The server responds with 402 Payment Required, merchant address, exact stroops price, and a unique request hash.",
                },
                {
                  step: "02",
                  icon: ShieldCheck,
                  title: "Soroban Policy Check",
                  body: "The delegated agent key invokes LeashVault on Soroban. The contract checks per-call cap, 24h rolling budget, merchant allowlist, replay hash, and freeze state.",
                },
                {
                  step: "03",
                  icon: Zap,
                  title: "Settle or Log Block",
                  body: "Valid calls settle atomically via Stellar Asset Contract and unlock 200 OK. Violations transfer 0 XLM and write a verifiable on-chain AuditRecord.",
                },
              ].map((item, idx) => (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-60px" }}
                  transition={{ duration: 0.5, delay: idx * 0.08 }}
                  className="surface-card rounded-3xl p-7 relative z-10 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-2xl surface-elevated flex items-center justify-center text-zinc-200">
                      <item.icon className="w-5 h-5" />
                    </div>
                    <span className="font-mono text-[12px] text-zinc-500">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="text-[18px] font-semibold tracking-tight text-zinc-100">
                    {item.title}
                  </h3>
                  <p className="text-[14px] leading-relaxed text-zinc-400">
                    {item.body}
                  </p>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </section>

        {/* BENTO GUARANTEES */}
        <section className="mx-auto max-w-6xl px-6 py-16">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            <div className="md:col-span-7 surface-card rounded-3xl p-8 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 text-[12px] text-emerald-400 font-mono">
                  <Lock className="w-3.5 h-3.5" />
                  <span>ENFORCED IN RUST · PROTOCOL 30</span>
                </div>
                <h3 className="text-2xl font-semibold tracking-tight text-zinc-50">
                  Prompt injection cannot drain a Leash vault.
                </h3>
                <p className="text-[14px] leading-relaxed text-zinc-400 max-w-lg">
                  Even if a malicious webpage hijacks your AI agent and tells it to
                  pay 25 XLM or send funds to an attacker address, Soroban rejects
                  the transfer at the contract layer. The agent never holds your main
                  treasury keys.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {[
                  "Per-Call Cap",
                  "24h Rolling Window",
                  "Merchant Allowlist",
                  "SHA-256 Replay Guard",
                  "1-Click Kill Switch",
                ].map((tag) => (
                  <span
                    key={tag}
                    className="px-3 py-1.5 rounded-full surface-elevated text-[12px] text-zinc-300"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="md:col-span-5 surface-card rounded-3xl p-8 flex flex-col justify-between gap-6">
              <div className="space-y-2">
                <div className="text-[12px] uppercase tracking-wider text-zinc-500 font-medium">
                  Ready to inspect
                </div>
                <h3 className="text-2xl font-semibold tracking-tight text-zinc-50">
                  Test real Stellar Testnet transactions now.
                </h3>
                <p className="text-[14px] text-zinc-400 leading-relaxed">
                  Trigger approved x402 API calls, launch simulated rogue overcharges,
                  or flip the on-chain kill switch from the console.
                </p>
              </div>

              <Link
                href="/app"
                className="inline-flex items-center justify-between px-5 py-3.5 rounded-2xl bg-zinc-100 text-zinc-950 text-[14px] font-medium hover:bg-white transition-colors"
              >
                <span>Open Leash Console</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="mx-auto max-w-6xl w-full px-6 py-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-[12px] text-zinc-500">
        <div className="flex items-center gap-2.5">
          <img
            src="/icons/stellar.svg"
            alt="Stellar"
            className="w-4 h-4 rounded-full opacity-80"
          />
          <span>Built on Stellar Soroban (Testnet) for Stellar Hacks: Full Orbit</span>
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
