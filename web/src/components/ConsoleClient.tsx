"use client";

import React, { useCallback, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  Lock,
  Play,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Unlock,
  Wallet,
} from "lucide-react";
import { Navbar } from "./Navbar";
import {
  decodeRejectCode,
  explorerAccountUrl,
  explorerContractUrl,
  explorerTxUrl,
  shortAddr,
  stroopsToXlm,
} from "@/lib/config";
import type { AuditRecordView, PolicyView, VaultStatsView } from "@/lib/soroban";

interface StatePayload {
  ok: boolean;
  contractId: string;
  addresses?: {
    owner: string;
    agent: string;
    approvedMerchant: string;
    rogueMerchant: string;
  };
  stats?: VaultStatsView;
  policy?: PolicyView | null;
  audits?: AuditRecordView[];
  error?: string;
}

interface RunResult {
  ok: boolean;
  scenario?: string;
  txHash?: string;
  ledger?: number;
  record?: AuditRecordView;
  reason?: { code: string; label: string; detail: string };
  steps?: Array<{ step: string; status: string; detail: string }>;
  error?: string;
}

export function ConsoleClient() {
  const [state, setState] = useState<StatePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [runningScenario, setRunningScenario] = useState<string | null>(null);
  const [lastRun, setLastRun] = useState<RunResult | null>(null);
  const [freezing, setFreezing] = useState(false);
  const [filter, setFilter] = useState<"all" | "approved" | "blocked">("all");
  const [walletAddr, setWalletAddr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const loadState = useCallback(async () => {
    try {
      const res = await fetch("/api/state", { cache: "no-store" });
      const data = (await res.json()) as StatePayload;
      setState(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadState();
  }, [loadState]);

  async function triggerScenario(
    scenario: "market-quote" | "risk-score" | "rogue-overcap" | "rogue-merchant"
  ) {
    setRunningScenario(scenario);
    setLastRun(null);
    try {
      const res = await fetch("/api/agent/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenario }),
      });
      const json = (await res.json()) as RunResult;
      setLastRun(json);
      await loadState();
    } catch (err) {
      setLastRun({
        ok: false,
        error: err instanceof Error ? err.message : "Network error",
      });
    } finally {
      setRunningScenario(null);
    }
  }

  async function toggleFreeze() {
    if (!state?.policy) return;
    setFreezing(true);
    try {
      await fetch("/api/policy/freeze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ frozen: !state.policy.frozen }),
      });
      await loadState();
    } finally {
      setFreezing(false);
    }
  }

  async function connectFreighter() {
    try {
      const freighter = await import("@stellar/freighter-api");
      const access = await freighter.requestAccess();
      if (access && "address" in access && access.address) {
        setWalletAddr(access.address);
      }
    } catch {
      setWalletAddr(null);
    }
  }

  const policy = state?.policy;
  const stats = state?.stats;
  const audits = (state?.audits || []).filter((a) => {
    if (filter === "approved") return a.approved;
    if (filter === "blocked") return !a.approved;
    return true;
  });

  const dailyPct =
    policy && Number(policy.daily_budget) > 0
      ? Math.min(100, (Number(policy.window_spent) / Number(policy.daily_budget)) * 100)
      : 0;

  const cliCmd = state?.contractId
    ? `stellar contract invoke --id ${state.contractId} --network testnet -- get_policy --policy_id 1`
    : "";

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1 mx-auto max-w-6xl w-full px-6 py-8 space-y-6">
        {/* Top bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-50">
              Agent Spending Console
            </h1>
            <p className="text-[13px] text-zinc-400 mt-0.5">
              Every button submits a real Soroban transaction on Stellar Testnet.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={loadState}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full surface-pill text-[12px] text-zinc-300 hover:text-white transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Sync Testnet</span>
            </button>

            <button
              onClick={connectFreighter}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full surface-elevated text-[12px] text-zinc-200 hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Wallet className="w-3.5 h-3.5 text-zinc-400" />
              <span>
                {walletAddr ? shortAddr(walletAddr, 5, 4) : "Connect Varial / Freighter"}
              </span>
            </button>
          </div>
        </div>

        {/* 2-Column Master-Detail Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN: Policy Vault + Live x402 Triggers */}
          <div className="lg:col-span-5 space-y-5">
            {/* Active Policy Card */}
            <div className="surface-card rounded-3xl p-6 space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-zinc-500 font-medium">
                    Policy #1 · Active Vault
                  </div>
                  <div className="text-[17px] font-semibold text-zinc-100 mt-0.5">
                    {policy?.label || "Autonomous x402 Research Agent"}
                  </div>
                </div>

                <button
                  onClick={toggleFreeze}
                  disabled={freezing || !policy}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium transition-colors cursor-pointer ${
                    policy?.frozen
                      ? "bg-rose-500/15 text-rose-300 hover:bg-rose-500/25"
                      : "surface-elevated text-zinc-200 hover:bg-white/10"
                  }`}
                >
                  {freezing ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : policy?.frozen ? (
                    <Unlock className="w-3.5 h-3.5" />
                  ) : (
                    <Lock className="w-3.5 h-3.5" />
                  )}
                  <span>{policy?.frozen ? "Unfreeze Vault" : "Kill Switch"}</span>
                </button>
              </div>

              {/* Balance & Caps */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="surface-elevated rounded-2xl p-3">
                  <div className="text-[11px] text-zinc-500">Vault Balance</div>
                  <div className="text-[16px] font-mono font-semibold text-zinc-100 mt-1">
                    {policy ? `${stroopsToXlm(policy.balance)}` : "—"}
                    <span className="text-[11px] text-zinc-500 ml-1">XLM</span>
                  </div>
                </div>
                <div className="surface-elevated rounded-2xl p-3">
                  <div className="text-[11px] text-zinc-500">Per-Call Cap</div>
                  <div className="text-[16px] font-mono font-semibold text-zinc-100 mt-1">
                    {policy ? `${stroopsToXlm(policy.per_tx_cap)}` : "—"}
                    <span className="text-[11px] text-zinc-500 ml-1">XLM</span>
                  </div>
                </div>
                <div className="surface-elevated rounded-2xl p-3">
                  <div className="text-[11px] text-zinc-500">24h Budget</div>
                  <div className="text-[16px] font-mono font-semibold text-zinc-100 mt-1">
                    {policy ? `${stroopsToXlm(policy.daily_budget)}` : "—"}
                    <span className="text-[11px] text-zinc-500 ml-1">XLM</span>
                  </div>
                </div>
              </div>

              {/* Rolling 24h Budget Meter */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="text-zinc-400">Rolling 24h spend</span>
                  <span className="font-mono text-zinc-200">
                    {policy ? stroopsToXlm(policy.window_spent) : "0.00"} /{" "}
                    {policy ? stroopsToXlm(policy.daily_budget) : "10.00"} XLM
                  </span>
                </div>
                <div className="h-2 rounded-full bg-white/5 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-400 transition-all duration-500"
                    style={{ width: `${dailyPct}%` }}
                  />
                </div>
              </div>

              {/* On-chain addresses */}
              <div className="space-y-2 pt-1 text-[12px]">
                {policy && (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="text-zinc-500">Delegated Agent</span>
                      <a
                        href={explorerAccountUrl(policy.agent)}
                        target="_blank"
                        rel="noreferrer"
                        className="font-mono text-zinc-300 hover:text-white inline-flex items-center gap-1"
                      >
                        {shortAddr(policy.agent, 6, 5)}
                        <ArrowUpRight className="w-3 h-3 text-zinc-500" />
                      </a>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-zinc-500">Approved Merchant</span>
                      <a
                        href={explorerAccountUrl(policy.merchants[0] || "")}
                        target="_blank"
                        rel="noreferrer"
                        className="font-mono text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1"
                      >
                        {shortAddr(policy.merchants[0] || "", 6, 5)}
                        <ArrowUpRight className="w-3 h-3" />
                      </a>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Live x402 Agent Runner */}
            <div className="surface-card rounded-3xl p-6 space-y-4">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-zinc-500 font-medium">
                  Live x402 Testnet Runner
                </div>
                <div className="text-[15px] font-medium text-zinc-100 mt-0.5">
                  Execute real Soroban transactions
                </div>
              </div>

              <div className="space-y-2.5">
                {[
                  {
                    id: "market-quote" as const,
                    title: "Pay /api/x402/market-quote",
                    sub: "0.25 XLM · Approved merchant · Expect APPROVED",
                    kind: "ok",
                  },
                  {
                    id: "risk-score" as const,
                    title: "Pay /api/x402/risk-score",
                    sub: "0.50 XLM · Approved merchant · Expect APPROVED",
                    kind: "ok",
                  },
                  {
                    id: "rogue-overcap" as const,
                    title: "Attack: Rogue 25 XLM Upsell",
                    sub: "25.00 XLM > 2 XLM cap · Expect BLOCKED on-chain",
                    kind: "attack",
                  },
                  {
                    id: "rogue-merchant" as const,
                    title: "Attack: Prompt-Injected Wallet",
                    sub: "0.50 XLM -> Unapproved addr · Expect BLOCKED",
                    kind: "attack",
                  },
                ].map((btn) => {
                  const busy = runningScenario === btn.id;
                  return (
                    <button
                      key={btn.id}
                      onClick={() => triggerScenario(btn.id)}
                      disabled={runningScenario !== null}
                      className="w-full text-left surface-elevated hover:bg-[#1e1e26] disabled:opacity-50 rounded-2xl p-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer"
                    >
                      <div>
                        <div className="text-[13px] font-medium text-zinc-100 flex items-center gap-2">
                          <span
                            className={`w-2 h-2 rounded-full ${
                              btn.kind === "ok" ? "bg-emerald-400" : "bg-rose-400"
                            }`}
                          />
                          {btn.title}
                        </div>
                        <div className="text-[11px] text-zinc-500 mt-0.5 pl-4">
                          {btn.sub}
                        </div>
                      </div>
                      <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-zinc-300 shrink-0">
                        {busy ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Play className="w-3.5 h-3.5" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Execution Trace */}
              <AnimatePresence>
                {lastRun && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="surface-elevated rounded-2xl p-4 space-y-2.5"
                  >
                    {lastRun.error ? (
                      <div className="text-[12px] text-rose-400">{lastRun.error}</div>
                    ) : (
                      <>
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-mono uppercase text-zinc-400">
                            Execution Trace
                          </span>
                          {lastRun.txHash && (
                            <a
                              href={explorerTxUrl(lastRun.txHash)}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[11px] font-mono text-emerald-400 hover:underline inline-flex items-center gap-1"
                            >
                              Stellar Expert ↗
                            </a>
                          )}
                        </div>
                        <div className="space-y-1.5">
                          {lastRun.steps?.map((s, i) => (
                            <div key={i} className="text-[12px]">
                              <span className="font-mono text-zinc-300">{s.step}</span>{" "}
                              <span className="text-zinc-500">→</span>{" "}
                              <span
                                className={`font-mono ${
                                  s.status.includes("BLOCKED") || s.status.includes("ABORTED")
                                    ? "text-rose-400"
                                    : "text-emerald-400"
                                }`}
                              >
                                {s.status}
                              </span>
                              <div className="text-[11px] text-zinc-500">{s.detail}</div>
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Verify via CLI */}
            {cliCmd && (
              <div className="surface-card rounded-3xl p-5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] uppercase tracking-wider text-zinc-500 font-medium">
                    Verify via Stellar CLI
                  </span>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(cliCmd);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1800);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-white cursor-pointer"
                  >
                    {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copied ? "Copied" : "Copy"}</span>
                  </button>
                </div>
                <pre className="text-[11px] font-mono text-zinc-400 surface-elevated rounded-xl p-3 overflow-x-auto no-scrollbar">
                  {cliCmd}
                </pre>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: Live On-Chain Audit Ledger */}
          <div className="lg:col-span-7 surface-card rounded-3xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-zinc-500 font-medium">
                  Immutable Soroban Audit Log
                </div>
                <div className="text-[17px] font-semibold text-zinc-100 mt-0.5">
                  {stats?.total_audits ?? audits.length} Verified On-Chain Events
                </div>
              </div>

              <div className="inline-flex p-1 rounded-full surface-elevated text-[12px]">
                {(["all", "approved", "blocked"] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setFilter(tab)}
                    className={`px-3 py-1 rounded-full capitalize transition-colors cursor-pointer ${
                      filter === tab
                        ? "bg-zinc-100 text-zinc-950 font-medium"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            {/* Summary Strip */}
            <div className="grid grid-cols-3 gap-3">
              <div className="surface-elevated rounded-2xl p-3.5">
                <div className="text-[11px] text-zinc-500">Approved</div>
                <div className="text-xl font-mono font-semibold text-emerald-400 mt-0.5">
                  {stats?.total_approved ?? 0}
                </div>
              </div>
              <div className="surface-elevated rounded-2xl p-3.5">
                <div className="text-[11px] text-zinc-500">Blocked</div>
                <div className="text-xl font-mono font-semibold text-rose-400 mt-0.5">
                  {stats?.total_blocked ?? 0}
                </div>
              </div>
              <div className="surface-elevated rounded-2xl p-3.5">
                <div className="text-[11px] text-zinc-500">XLM Saved</div>
                <div className="text-xl font-mono font-semibold text-zinc-100 mt-0.5">
                  {stroopsToXlm(stats?.total_saved_stroops || "0")} XLM
                </div>
              </div>
            </div>

            {/* Audit List */}
            <div className="space-y-2.5">
              {audits.map((a) => {
                const reason = decodeRejectCode(a.reject_code);
                const dt = a.timestamp
                  ? new Date(a.timestamp * 1000).toLocaleString("en-US", {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                      hour12: false,
                    })
                  : "";
                return (
                  <div
                    key={a.id}
                    className="surface-elevated rounded-2xl p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {a.approved ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : (
                          <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                        )}
                        <span className="font-mono text-[13px] text-zinc-100 truncate">
                          {a.endpoint}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono ${
                            a.approved
                              ? "bg-emerald-500/10 text-emerald-400"
                              : "bg-rose-500/10 text-rose-400"
                          }`}
                        >
                          {a.approved ? "APPROVED" : reason.code}
                        </span>
                        <span
                          className={`font-mono text-[13px] ${
                            a.approved ? "text-zinc-100" : "text-rose-400 line-through"
                          }`}
                        >
                          {stroopsToXlm(a.amount)} XLM
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500 pl-6">
                      <div className="flex flex-wrap items-center gap-3 font-mono">
                        <span>Audit #{a.id}</span>
                        <span>Ledger #{a.ledger}</span>
                        <span>sha256:{a.request_hash.slice(0, 10)}</span>
                        <span>{dt}</span>
                      </div>

                      <div className="flex items-center gap-3">
                        {a.tx_hash ? (
                          <a
                            href={explorerTxUrl(a.tx_hash)}
                            target="_blank"
                            rel="noreferrer"
                            className="text-zinc-300 hover:text-white inline-flex items-center gap-1"
                          >
                            <span>Tx {shortAddr(a.tx_hash, 6, 4)}</span>
                            <ArrowUpRight className="w-3 h-3" />
                          </a>
                        ) : (
                          state?.contractId && (
                            <a
                              href={explorerContractUrl(state.contractId)}
                              target="_blank"
                              rel="noreferrer"
                              className="text-zinc-400 hover:text-white inline-flex items-center gap-1"
                            >
                              <span>Contract</span>
                              <ArrowUpRight className="w-3 h-3" />
                            </a>
                          )
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

              {!loading && audits.length === 0 && (
                <div className="surface-elevated rounded-2xl p-8 text-center text-[13px] text-zinc-500">
                  No audit records match this filter yet.
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
