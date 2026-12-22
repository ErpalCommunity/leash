"use client";

import React, { useCallback, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowUpRight,
  Check,
  Copy,
  Loader2,
  Lock,
  Play,
  RefreshCw,
  Search,
  Unlock,
  Wallet,
} from "lucide-react";
import { Navbar } from "./Navbar";
import { AtmosphereCanvas } from "./AtmosphereCanvas";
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
  stats?: VaultStatsView;
  policy?: PolicyView | null;
  audits?: AuditRecordView[];
}

interface RunResult {
  ok: boolean;
  txHash?: string;
  ledger?: number;
  record?: AuditRecordView;
  reason?: { code: string; label: string; detail: string };
  steps?: Array<{ step: string; status: string; detail: string }>;
  error?: string;
}

interface VerifyResult {
  ok: boolean;
  txHash?: string;
  ledger?: number;
  record?: AuditRecordView;
  reason?: { code: string; label: string; detail: string };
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

  // Live Verify Any Tx Hash
  const [verifyInput, setVerifyInput] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [verifyRes, setVerifyRes] = useState<VerifyResult | null>(null);

  // Create Custom Policy via Varial / Freighter
  const [showCreate, setShowCreate] = useState(false);
  const [creatingPolicy, setCreatingPolicy] = useState(false);
  const [createLabel, setCreateLabel] = useState("My Autonomous Agent");
  const [createAgent, setCreateAgent] = useState("");
  const [createMerchant, setCreateMerchant] = useState("");
  const [createDeposit, setCreateDeposit] = useState("10");
  const [createPerTx, setCreatePerTx] = useState("1");
  const [createDaily, setCreateDaily] = useState("5");
  const [createStatus, setCreateStatus] = useState<{ ok: boolean; msg: string; txHash?: string } | null>(null);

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

  async function handleVerifyTx(e: React.FormEvent) {
    e.preventDefault();
    if (!verifyInput.trim()) return;
    setVerifying(true);
    setVerifyRes(null);
    try {
      const res = await fetch(`/api/verify/${encodeURIComponent(verifyInput.trim())}`);
      const json = (await res.json()) as VerifyResult;
      setVerifyRes(json);
    } catch (err) {
      setVerifyRes({
        ok: false,
        error: err instanceof Error ? err.message : "Failed to verify tx",
      });
    } finally {
      setVerifying(false);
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

  async function handleCreatePolicy(e: React.FormEvent) {
    e.preventDefault();
    if (!walletAddr) {
      setCreateStatus({ ok: false, msg: "Connect Varial / Freighter wallet on Testnet first." });
      return;
    }
    setCreatingPolicy(true);
    setCreateStatus(null);
    try {
      const prepRes = await fetch("/api/policy/create-xdr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          owner: walletAddr,
          agent: createAgent.trim() || state?.policy?.agent,
          merchant: createMerchant.trim() || state?.policy?.merchants?.[0],
          label: createLabel.trim(),
          depositXlm: Number(createDeposit),
          perTxCapXlm: Number(createPerTx),
          dailyBudgetXlm: Number(createDaily),
        }),
      });
      const prep = await prepRes.json();
      if (!prep.ok) throw new Error(prep.error || "Failed to prepare transaction");

      const freighter = await import("@stellar/freighter-api");
      const signed = await freighter.signTransaction(prep.xdr, {
        networkPassphrase: prep.networkPassphrase,
      });
      if (!signed || !("signedTxXdr" in signed) || !signed.signedTxXdr) {
        throw new Error("Wallet signature was cancelled");
      }

      const subRes = await fetch("/api/policy/submit-xdr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ signedXdr: signed.signedTxXdr }),
      });
      const sub = await subRes.json();
      if (!sub.ok) throw new Error(sub.error || "Failed to submit to Testnet");

      setCreateStatus({
        ok: true,
        msg: `New policy deployed on Stellar Testnet (ledger #${sub.ledger || "pending"}).`,
        txHash: sub.txHash,
      });
      await loadState();
    } catch (err) {
      setCreateStatus({
        ok: false,
        msg: err instanceof Error ? err.message : "Failed to deploy policy",
      });
    } finally {
      setCreatingPolicy(false);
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
    <div className="min-h-screen flex flex-col relative bg-[#070605]">
      <AtmosphereCanvas />
      <Navbar />

      <main className="relative z-20 flex-1 mx-auto max-w-[1320px] w-full px-5 sm:px-10 py-10 space-y-8">
        {/* Console Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[rgba(236,228,214,0.12)]">
          <div>
            <div className="eyebrow-rule mb-2">Stellar Testnet · Live Console</div>
            <h1 className="font-serif text-3xl sm:text-5xl text-[#ece4d6] leading-tight">
              Agent Spending Firewall
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={loadState}
              className="btn-ghost inline-flex items-center gap-2 px-4 py-2.5 text-[11px] tracking-[0.18em] uppercase cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Sync</span>
            </button>

            <button
              onClick={() => setShowCreate((v) => !v)}
              className="btn-gold inline-flex items-center gap-2 px-4 py-2.5 text-[11px] font-semibold tracking-[0.18em] uppercase cursor-pointer"
            >
              <span>{showCreate ? "Close Form" : "+ New Policy"}</span>
            </button>

            <button
              onClick={connectFreighter}
              className="btn-ghost inline-flex items-center gap-2 px-4 py-2.5 text-[11px] tracking-[0.18em] uppercase cursor-pointer"
            >
              <Wallet className="w-3.5 h-3.5 text-[#d2ad66]" />
              <span>
                {walletAddr ? shortAddr(walletAddr, 5, 4) : "Connect Varial / Freighter"}
              </span>
            </button>
          </div>
        </div>

        {/* Optional Create Policy Drawer (Varial / Freighter) */}
        <AnimatePresence>
          {showCreate && (
            <motion.form
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              onSubmit={handleCreatePolicy}
              className="arch-panel p-6 space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] font-mono tracking-[0.22em] uppercase text-[#d2ad66]">
                    DEPLOY CUSTOM VAULT · VARIAL / FREIGHTER
                  </div>
                  <div className="font-serif text-2xl text-[#ece4d6]">
                    Create Your Own On-Chain Agent Policy
                  </div>
                </div>
                <span className="text-[11px] font-mono text-[#9a9184]">
                  {walletAddr ? `Owner: ${shortAddr(walletAddr, 6, 4)}` : "Connect Testnet wallet to sign"}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="space-y-1.5 block">
                  <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#9a9184]">
                    Policy Label
                  </span>
                  <input
                    value={createLabel}
                    onChange={(e) => setCreateLabel(e.target.value)}
                    className="w-full bg-[#070605] border border-[rgba(236,228,214,0.16)] px-3.5 py-2.5 text-[12px] font-mono text-[#ece4d6] focus:outline-none focus:border-[#d2ad66]"
                  />
                </label>
                <label className="space-y-1.5 block">
                  <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#9a9184]">
                    Delegated Agent Address
                  </span>
                  <input
                    value={createAgent}
                    onChange={(e) => setCreateAgent(e.target.value)}
                    placeholder={state?.policy?.agent || "G..."}
                    className="w-full bg-[#070605] border border-[rgba(236,228,214,0.16)] px-3.5 py-2.5 text-[12px] font-mono text-[#ece4d6] placeholder:text-[#5d564d] focus:outline-none focus:border-[#d2ad66]"
                  />
                </label>
                <label className="space-y-1.5 block">
                  <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#9a9184]">
                    Approved x402 Merchant
                  </span>
                  <input
                    value={createMerchant}
                    onChange={(e) => setCreateMerchant(e.target.value)}
                    placeholder={state?.policy?.merchants?.[0] || "G..."}
                    className="w-full bg-[#070605] border border-[rgba(236,228,214,0.16)] px-3.5 py-2.5 text-[12px] font-mono text-[#ece4d6] placeholder:text-[#5d564d] focus:outline-none focus:border-[#d2ad66]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
                <label className="space-y-1.5 block">
                  <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#9a9184]">
                    Deposit (XLM)
                  </span>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={createDeposit}
                    onChange={(e) => setCreateDeposit(e.target.value)}
                    className="w-full bg-[#070605] border border-[rgba(236,228,214,0.16)] px-3.5 py-2.5 text-[12px] font-mono text-[#ece4d6] focus:outline-none focus:border-[#d2ad66]"
                  />
                </label>
                <label className="space-y-1.5 block">
                  <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#9a9184]">
                    Per-Call Cap (XLM)
                  </span>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={createPerTx}
                    onChange={(e) => setCreatePerTx(e.target.value)}
                    className="w-full bg-[#070605] border border-[rgba(236,228,214,0.16)] px-3.5 py-2.5 text-[12px] font-mono text-[#ece4d6] focus:outline-none focus:border-[#d2ad66]"
                  />
                </label>
                <label className="space-y-1.5 block">
                  <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#9a9184]">
                    24h Budget (XLM)
                  </span>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={createDaily}
                    onChange={(e) => setCreateDaily(e.target.value)}
                    className="w-full bg-[#070605] border border-[rgba(236,228,214,0.16)] px-3.5 py-2.5 text-[12px] font-mono text-[#ece4d6] focus:outline-none focus:border-[#d2ad66]"
                  />
                </label>
                <button
                  type="submit"
                  disabled={creatingPolicy}
                  className="btn-gold h-[42px] inline-flex items-center justify-center gap-2 text-[11px] font-semibold tracking-[0.2em] uppercase cursor-pointer"
                >
                  {creatingPolicy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Sign &amp; Deploy</span>
                </button>
              </div>

              {createStatus && (
                <div
                  className={`font-mono text-[11px] p-3 border ${
                    createStatus.ok
                      ? "border-emerald-400/35 text-emerald-400 bg-emerald-500/5"
                      : "border-rose-400/35 text-rose-400 bg-rose-500/5"
                  }`}
                >
                  {createStatus.msg}{" "}
                  {createStatus.txHash && (
                    <a
                      href={explorerTxUrl(createStatus.txHash)}
                      target="_blank"
                      rel="noreferrer"
                      className="underline ml-2"
                    >
                      Stellar Expert ↗
                    </a>
                  )}
                </div>
              )}
            </motion.form>
          )}
        </AnimatePresence>

        {/* 2-Column Master-Detail Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT: Policy Vault + Live x402 Runner */}
          <div className="lg:col-span-5 space-y-6">
            {/* Policy Vault Panel */}
            <div className="arch-panel p-6 space-y-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-[10px] font-mono tracking-[0.22em] uppercase text-[#d2ad66]">
                    POLICY #01 · SOROBAN VAULT
                  </div>
                  <div className="font-serif text-2xl text-[#ece4d6] mt-1">
                    {policy?.label || "Autonomous x402 Research Agent"}
                  </div>
                </div>

                <button
                  onClick={toggleFreeze}
                  disabled={freezing || !policy}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-[10px] font-mono tracking-[0.18em] uppercase border transition-colors cursor-pointer ${
                    policy?.frozen
                      ? "border-rose-400/50 bg-rose-500/15 text-rose-300"
                      : "border-[rgba(236,228,214,0.18)] text-[#ece4d6] hover:border-[#d2ad66]"
                  }`}
                >
                  {freezing ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : policy?.frozen ? (
                    <Unlock className="w-3 h-3" />
                  ) : (
                    <Lock className="w-3 h-3 text-[#d2ad66]" />
                  )}
                  <span>{policy?.frozen ? "Unfreeze" : "Kill Switch"}</span>
                </button>
              </div>

              {/* 3-Column Metrics */}
              <div className="grid grid-cols-3 border border-[rgba(236,228,214,0.12)] divide-x divide-[rgba(236,228,214,0.12)] bg-[#070605]/70">
                <div className="p-3.5">
                  <div className="text-[10px] tracking-[0.18em] uppercase text-[#9a9184]">
                    Balance
                  </div>
                  <div className="font-serif text-2xl text-[#ece4d6] tabular-nums mt-1">
                    {policy ? stroopsToXlm(policy.balance) : "—"}
                  </div>
                  <div className="text-[10px] font-mono text-[#5d564d]">XLM</div>
                </div>
                <div className="p-3.5">
                  <div className="text-[10px] tracking-[0.18em] uppercase text-[#9a9184]">
                    Per-Call
                  </div>
                  <div className="font-serif text-2xl text-[#d2ad66] tabular-nums mt-1">
                    {policy ? stroopsToXlm(policy.per_tx_cap) : "—"}
                  </div>
                  <div className="text-[10px] font-mono text-[#5d564d]">MAX XLM</div>
                </div>
                <div className="p-3.5">
                  <div className="text-[10px] tracking-[0.18em] uppercase text-[#9a9184]">
                    24h Cap
                  </div>
                  <div className="font-serif text-2xl text-[#ece4d6] tabular-nums mt-1">
                    {policy ? stroopsToXlm(policy.daily_budget) : "—"}
                  </div>
                  <div className="text-[10px] font-mono text-[#5d564d]">XLM / DAY</div>
                </div>
              </div>

              {/* 24h Rolling Spend Bar */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-[#9a9184]">ROLLING 24H WINDOW</span>
                  <span className="text-[#ece4d6]">
                    {policy ? stroopsToXlm(policy.window_spent) : "0.00"} /{" "}
                    {policy ? stroopsToXlm(policy.daily_budget) : "10.00"} XLM
                  </span>
                </div>
                <div className="h-[3px] w-full bg-[rgba(236,228,214,0.1)] overflow-hidden">
                  <div
                    className="h-full bg-[#d2ad66] transition-all duration-500"
                    style={{ width: `${dailyPct}%` }}
                  />
                </div>
              </div>

              {/* Addresses */}
              {policy && (
                <div className="space-y-2 pt-2 border-t border-[rgba(236,228,214,0.1)] text-[11px] font-mono">
                  <div className="flex items-center justify-between">
                    <span className="text-[#9a9184]">DELEGATED AGENT</span>
                    <a
                      href={explorerAccountUrl(policy.agent)}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#ece4d6] hover:text-[#d2ad66] inline-flex items-center gap-1"
                    >
                      {shortAddr(policy.agent, 6, 5)}
                      <ArrowUpRight className="w-3 h-3" />
                    </a>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#9a9184]">ALLOWLISTED MERCHANT</span>
                    <a
                      href={explorerAccountUrl(policy.merchants[0] || "")}
                      target="_blank"
                      rel="noreferrer"
                      className="text-emerald-400 hover:underline inline-flex items-center gap-1"
                    >
                      {shortAddr(policy.merchants[0] || "", 6, 5)}
                      <ArrowUpRight className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              )}
            </div>

            {/* Live x402 Testnet Runner */}
            <div className="arch-panel p-6 space-y-4">
              <div>
                <div className="text-[10px] font-mono tracking-[0.22em] uppercase text-[#d2ad66]">
                  LIVE X402 TESTNET RUNNER
                </div>
                <div className="font-serif text-2xl text-[#ece4d6] mt-0.5">
                  Execute Real Soroban Calls
                </div>
              </div>

              <div className="divide-y divide-[rgba(236,228,214,0.1)] border border-[rgba(236,228,214,0.12)] bg-[#070605]/80">
                {[
                  {
                    id: "market-quote" as const,
                    title: "GET /api/x402/market-quote",
                    sub: "0.25 XLM · Approved merchant · Expect APPROVED",
                    kind: "ok",
                  },
                  {
                    id: "risk-score" as const,
                    title: "GET /api/x402/risk-score",
                    sub: "0.50 XLM · Approved merchant · Expect APPROVED",
                    kind: "ok",
                  },
                  {
                    id: "rogue-overcap" as const,
                    title: "ATTACK: Rogue 25 XLM Upsell",
                    sub: "25.00 XLM > 2 XLM cap · Expect BLOCKED on-chain",
                    kind: "attack",
                  },
                  {
                    id: "rogue-merchant" as const,
                    title: "ATTACK: Prompt-Injected Wallet",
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
                      className="w-full text-left px-4 py-3.5 hover:bg-white/[0.03] disabled:opacity-50 flex items-center justify-between gap-3 transition-colors cursor-pointer"
                    >
                      <div>
                        <div className="font-mono text-[12px] text-[#ece4d6] flex items-center gap-2.5">
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              btn.kind === "ok" ? "bg-emerald-400" : "bg-rose-400"
                            }`}
                          />
                          {btn.title}
                        </div>
                        <div className="text-[11px] text-[#9a9184] mt-0.5 pl-4">
                          {btn.sub}
                        </div>
                      </div>
                      <div className="w-7 h-7 border border-[rgba(236,228,214,0.15)] flex items-center justify-center text-[#d2ad66] shrink-0">
                        {busy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Play className="w-3 h-3" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              <AnimatePresence>
                {lastRun && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="border border-[rgba(210,173,102,0.28)] bg-[#070605] p-4 space-y-2.5 font-mono text-[11px]"
                  >
                    {lastRun.error ? (
                      <div className="text-rose-400">{lastRun.error}</div>
                    ) : (
                      <>
                        <div className="flex items-center justify-between">
                          <span className="text-[#d2ad66] tracking-widest">
                            EXECUTION TRACE
                          </span>
                          {lastRun.txHash && (
                            <a
                              href={explorerTxUrl(lastRun.txHash)}
                              target="_blank"
                              rel="noreferrer"
                              className="text-emerald-400 hover:underline"
                            >
                              Stellar Expert ↗
                            </a>
                          )}
                        </div>
                        <div className="space-y-1.5">
                          {lastRun.steps?.map((s, i) => (
                            <div key={i}>
                              <span className="text-[#ece4d6]">{s.step}</span>{" "}
                              <span className="text-[#5d564d]">→</span>{" "}
                              <span
                                className={
                                  s.status.includes("BLOCKED") || s.status.includes("ABORTED")
                                    ? "text-rose-400"
                                    : "text-emerald-400"
                                }
                              >
                                {s.status}
                              </span>
                              <div className="text-[#9a9184] text-[10px]">{s.detail}</div>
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
              <div className="arch-panel p-5 space-y-2.5">
                <div className="flex items-center justify-between text-[10px] font-mono tracking-[0.2em] uppercase text-[#9a9184]">
                  <span>VERIFY VIA STELLAR CLI</span>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(cliCmd);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1600);
                    }}
                    className="inline-flex items-center gap-1 text-[#d2ad66] hover:underline cursor-pointer"
                  >
                    {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copied ? "COPIED" : "COPY"}</span>
                  </button>
                </div>
                <pre className="text-[11px] font-mono text-[#c4bbae] bg-[#070605] border border-[rgba(236,228,214,0.1)] p-3 overflow-x-auto no-scrollbar">
                  {cliCmd}
                </pre>
              </div>
            )}
          </div>

          {/* RIGHT: Verify Any Tx Hash + Immutable Audit Ledger */}
          <div className="lg:col-span-7 space-y-6">
            {/* Verify Any Tx Hash Box */}
            <div className="arch-panel p-6 space-y-4">
              <div className="text-[10px] font-mono tracking-[0.22em] uppercase text-[#d2ad66]">
                INDEPENDENT PROOF VERIFIER
              </div>
              <form onSubmit={handleVerifyTx} className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={verifyInput}
                  onChange={(e) => setVerifyInput(e.target.value)}
                  placeholder="Paste any 64-char Stellar Testnet tx hash..."
                  className="flex-1 bg-[#070605] border border-[rgba(236,228,214,0.16)] px-4 py-3 text-[12px] font-mono text-[#ece4d6] placeholder:text-[#5d564d] focus:outline-none focus:border-[#d2ad66]"
                />
                <button
                  type="submit"
                  disabled={verifying}
                  className="btn-gold inline-flex items-center justify-center gap-2 px-5 py-3 text-[11px] font-semibold tracking-[0.2em] uppercase cursor-pointer"
                >
                  {verifying ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Search className="w-3.5 h-3.5" />
                  )}
                  <span>Verify On-Chain</span>
                </button>
              </form>

              {verifyRes && (
                <div className="border border-[rgba(236,228,214,0.14)] bg-[#070605] p-4 font-mono text-[11px] space-y-1.5">
                  {verifyRes.ok && verifyRes.record ? (
                    <>
                      <div className="flex items-center justify-between">
                        <span
                          className={
                            verifyRes.record.approved ? "text-emerald-400" : "text-rose-400"
                          }
                        >
                          {verifyRes.record.approved
                            ? "VERIFIED APPROVED PAYMENT"
                            : `VERIFIED BLOCKED (${verifyRes.reason?.code})`}
                        </span>
                        <span className="text-[#9a9184]">Ledger #{verifyRes.ledger}</span>
                      </div>
                      <div className="text-[#ece4d6]">
                        Endpoint: {verifyRes.record.endpoint} ·{" "}
                        {stroopsToXlm(verifyRes.record.amount)} XLM
                      </div>
                      <div className="text-[#9a9184]">
                        sha256: {verifyRes.record.request_hash}
                      </div>
                    </>
                  ) : (
                    <div className="text-rose-400">{verifyRes.error}</div>
                  )}
                </div>
              )}
            </div>

            {/* Immutable Soroban Audit Ledger */}
            <div className="arch-panel p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-[10px] font-mono tracking-[0.22em] uppercase text-[#d2ad66]">
                    IMMUTABLE SOROBAN AUDIT LOG
                  </div>
                  <div className="font-serif text-2xl text-[#ece4d6] mt-0.5">
                    {stats?.total_audits ?? audits.length} Verified On-Chain Records
                  </div>
                </div>

                <div className="inline-flex border border-[rgba(236,228,214,0.14)] bg-[#070605]">
                  {(["all", "approved", "blocked"] as const).map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setFilter(tab)}
                      className={`px-3.5 py-1.5 text-[10px] font-mono tracking-[0.18em] uppercase transition-colors cursor-pointer ${
                        filter === tab
                          ? "bg-[#d2ad66] text-black font-semibold"
                          : "text-[#9a9184] hover:text-[#ece4d6]"
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              </div>

              {/* Records */}
              <div className="border border-[rgba(236,228,214,0.12)] divide-y divide-[rgba(236,228,214,0.1)] bg-[#070605]/80">
                {audits.map((a) => {
                  const reason = decodeRejectCode(a.reject_code);
                  return (
                    <div key={a.id} className="p-4 space-y-2 hover:bg-white/[0.02] transition-colors">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              a.approved ? "bg-emerald-400" : "bg-rose-400"
                            }`}
                          />
                          <span className="font-mono text-[13px] text-[#ece4d6] truncate">
                            {a.endpoint}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span
                            className={`font-mono text-[10px] tracking-[0.14em] uppercase px-2 py-0.5 border ${
                              a.approved
                                ? "border-emerald-400/35 text-emerald-400"
                                : "border-rose-400/35 text-rose-400"
                            }`}
                          >
                            {a.approved ? "APPROVED" : reason.code}
                          </span>
                          <span
                            className={`font-mono text-[13px] ${
                              a.approved ? "text-[#ece4d6]" : "text-rose-400 line-through"
                            }`}
                          >
                            {stroopsToXlm(a.amount)} XLM
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#9a9184] pl-4">
                        <div className="flex flex-wrap items-center gap-3">
                          <span>#{a.id}</span>
                          <span>Ledger #{a.ledger}</span>
                          <span>sha256:{a.request_hash.slice(0, 10)}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          {a.tx_hash && (
                            <button
                              onClick={() => setVerifyInput(a.tx_hash || "")}
                              className="text-[#9a9184] hover:text-[#ece4d6] cursor-pointer"
                            >
                              Inspect
                            </button>
                          )}
                          {a.tx_hash ? (
                            <a
                              href={explorerTxUrl(a.tx_hash)}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[#d2ad66] hover:underline inline-flex items-center gap-1"
                            >
                              <span>{shortAddr(a.tx_hash, 6, 4)} ↗</span>
                            </a>
                          ) : (
                            state?.contractId && (
                              <a
                                href={explorerContractUrl(state.contractId)}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[#9a9184] hover:text-[#ece4d6]"
                              >
                                Contract ↗
                              </a>
                            )
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
