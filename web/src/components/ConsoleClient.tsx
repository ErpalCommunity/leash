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
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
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

  const [verifyInput, setVerifyInput] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [verifyRes, setVerifyRes] = useState<VerifyResult | null>(null);

  const [showCreate, setShowCreate] = useState(false);
  const [creatingPolicy, setCreatingPolicy] = useState(false);
  const [createLabel, setCreateLabel] = useState("My Autonomous Agent");
  const [createAgent, setCreateAgent] = useState("");
  const [createMerchant, setCreateMerchant] = useState("");
  const [createDeposit, setCreateDeposit] = useState("10");
  const [createPerTx, setCreatePerTx] = useState("1");
  const [createDaily, setCreateDaily] = useState("5");
  const [createStatus, setCreateStatus] = useState<{
    ok: boolean;
    msg: string;
    txHash?: string;
  } | null>(null);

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
      setCreateStatus({
        ok: false,
        msg: "Connect Varial / Freighter wallet on Testnet first.",
      });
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
    <div className="min-h-screen flex flex-col relative obsidian-canvas">
      <AtmosphereCanvas />
      <Navbar />

      <main className="relative z-20 flex-1 mx-auto max-w-6xl w-full px-6 py-8 space-y-6">
        {/* Top bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-50">
              Agent Spending Console
            </h1>
            <p className="text-[13px] text-zinc-400 mt-0.5">
              Every action submits or verifies a real Soroban transaction on Stellar Testnet.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={loadState}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full surface-pill text-[12px] text-zinc-300 hover:text-white transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Sync Testnet</span>
            </button>

            <button
              onClick={() => setShowCreate((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-zinc-100 text-zinc-950 text-[12px] font-medium hover:bg-white transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showCreate ? "Close Form" : "New Policy"}</span>
            </button>

            <button
              onClick={connectFreighter}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full surface-elevated text-[12px] text-zinc-200 hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Wallet className="w-3.5 h-3.5 text-emerald-400" />
              <span>
                {walletAddr ? shortAddr(walletAddr, 5, 4) : "Connect Varial / Freighter"}
              </span>
            </button>
          </div>
        </div>

        {/* Expandable Create Policy Drawer */}
        <AnimatePresence>
          {showCreate && (
            <motion.form
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              onSubmit={handleCreatePolicy}
              className="surface-card rounded-3xl p-6 space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-emerald-400 font-mono">
                    Custom Soroban Policy · Varial / Freighter
                  </div>
                  <div className="text-[17px] font-semibold text-zinc-100 mt-0.5">
                    Deploy Your Own On-Chain Spending Vault
                  </div>
                </div>
                <span className="text-[12px] font-mono text-zinc-500">
                  {walletAddr
                    ? `Owner: ${shortAddr(walletAddr, 6, 4)}`
                    : "Connect Testnet wallet first"}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <label className="space-y-1.5 block">
                  <span className="text-[11px] text-zinc-400">Policy Label</span>
                  <input
                    value={createLabel}
                    onChange={(e) => setCreateLabel(e.target.value)}
                    className="w-full surface-elevated rounded-xl px-3.5 py-2.5 text-[13px] text-zinc-100 focus:outline-none"
                  />
                </label>
                <label className="space-y-1.5 block">
                  <span className="text-[11px] text-zinc-400">Delegated Agent Address</span>
                  <input
                    value={createAgent}
                    onChange={(e) => setCreateAgent(e.target.value)}
                    placeholder={state?.policy?.agent || "G..."}
                    className="w-full surface-elevated rounded-xl px-3.5 py-2.5 text-[13px] font-mono text-zinc-100 placeholder:text-zinc-600 focus:outline-none"
                  />
                </label>
                <label className="space-y-1.5 block">
                  <span className="text-[11px] text-zinc-400">Approved x402 Merchant</span>
                  <input
                    value={createMerchant}
                    onChange={(e) => setCreateMerchant(e.target.value)}
                    placeholder={state?.policy?.merchants?.[0] || "G..."}
                    className="w-full surface-elevated rounded-xl px-3.5 py-2.5 text-[13px] font-mono text-zinc-100 placeholder:text-zinc-600 focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5 items-end">
                <label className="space-y-1.5 block">
                  <span className="text-[11px] text-zinc-400">Deposit (XLM)</span>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={createDeposit}
                    onChange={(e) => setCreateDeposit(e.target.value)}
                    className="w-full surface-elevated rounded-xl px-3.5 py-2.5 text-[13px] font-mono text-zinc-100 focus:outline-none"
                  />
                </label>
                <label className="space-y-1.5 block">
                  <span className="text-[11px] text-zinc-400">Per-Call Cap (XLM)</span>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={createPerTx}
                    onChange={(e) => setCreatePerTx(e.target.value)}
                    className="w-full surface-elevated rounded-xl px-3.5 py-2.5 text-[13px] font-mono text-zinc-100 focus:outline-none"
                  />
                </label>
                <label className="space-y-1.5 block">
                  <span className="text-[11px] text-zinc-400">24h Budget (XLM)</span>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={createDaily}
                    onChange={(e) => setCreateDaily(e.target.value)}
                    className="w-full surface-elevated rounded-xl px-3.5 py-2.5 text-[13px] font-mono text-zinc-100 focus:outline-none"
                  />
                </label>
                <button
                  type="submit"
                  disabled={creatingPolicy}
                  className="h-[42px] rounded-xl bg-zinc-100 text-zinc-950 text-[13px] font-medium hover:bg-white inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  {creatingPolicy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Sign &amp; Deploy</span>
                </button>
              </div>

              {createStatus && (
                <div
                  className={`rounded-xl p-3 text-[12px] font-mono ${
                    createStatus.ok
                      ? "bg-emerald-500/10 text-emerald-400"
                      : "bg-rose-500/10 text-rose-400"
                  }`}
                >
                  {createStatus.msg}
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
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN */}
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

              <div className="grid grid-cols-3 gap-2.5">
                <div className="surface-elevated rounded-2xl p-3">
                  <div className="text-[11px] text-zinc-500">Vault Balance</div>
                  <div className="text-[16px] font-mono font-semibold text-zinc-100 mt-1">
                    {policy ? stroopsToXlm(policy.balance) : "—"}
                    <span className="text-[11px] text-zinc-500 ml-1">XLM</span>
                  </div>
                </div>
                <div className="surface-elevated rounded-2xl p-3">
                  <div className="text-[11px] text-zinc-500">Per-Call Cap</div>
                  <div className="text-[16px] font-mono font-semibold text-emerald-400 mt-1">
                    {policy ? stroopsToXlm(policy.per_tx_cap) : "—"}
                    <span className="text-[11px] text-zinc-500 ml-1">XLM</span>
                  </div>
                </div>
                <div className="surface-elevated rounded-2xl p-3">
                  <div className="text-[11px] text-zinc-500">24h Budget</div>
                  <div className="text-[16px] font-mono font-semibold text-zinc-100 mt-1">
                    {policy ? stroopsToXlm(policy.daily_budget) : "—"}
                    <span className="text-[11px] text-zinc-500 ml-1">XLM</span>
                  </div>
                </div>
              </div>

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

              {policy && (
                <div className="space-y-2 pt-1 text-[12px]">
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
                </div>
              )}
            </div>

            {/* Live x402 Runner */}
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
                      className="w-full text-left surface-elevated hover:bg-[#202028] disabled:opacity-50 rounded-2xl p-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer"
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

              <AnimatePresence>
                {lastRun && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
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
                              className="text-[11px] font-mono text-emerald-400 hover:underline"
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
                    {copied ? (
                      <Check className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>{copied ? "Copied" : "Copy"}</span>
                  </button>
                </div>
                <pre className="text-[11px] font-mono text-zinc-400 surface-elevated rounded-xl p-3 whitespace-pre-wrap break-all">
                  {cliCmd}
                </pre>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: Proof Verifier + Immutable Audit Log */}
          <div className="lg:col-span-7 space-y-5">
            {/* Independent Proof Verifier */}
            <div className="surface-card rounded-3xl p-6 space-y-3.5">
              <div className="text-[11px] uppercase tracking-wider text-zinc-500 font-medium">
                Independent On-Chain Tx Verifier
              </div>
              <form onSubmit={handleVerifyTx} className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={verifyInput}
                  onChange={(e) => setVerifyInput(e.target.value)}
                  placeholder="Paste any 64-char Stellar Testnet tx hash..."
                  className="flex-1 surface-elevated rounded-2xl px-4 py-2.5 text-[12px] font-mono text-zinc-100 placeholder:text-zinc-600 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={verifying}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-zinc-100 text-zinc-950 text-[12px] font-medium hover:bg-white cursor-pointer"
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
                <div className="surface-elevated rounded-2xl p-4 font-mono text-[11px] space-y-1">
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
                        <span className="text-zinc-500">Ledger #{verifyRes.ledger}</span>
                      </div>
                      <div className="text-zinc-200">
                        {verifyRes.record.endpoint} · {stroopsToXlm(verifyRes.record.amount)} XLM
                      </div>
                      <div className="text-zinc-500">
                        sha256:{verifyRes.record.request_hash}
                      </div>
                    </>
                  ) : (
                    <div className="text-rose-400">{verifyRes.error}</div>
                  )}
                </div>
              )}
            </div>

            {/* Audit Log */}
            <div className="surface-card rounded-3xl p-6 space-y-5">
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

              <div className="space-y-2.5">
                {audits.map((a) => {
                  const reason = decodeRejectCode(a.reject_code);
                  return (
                    <div key={a.id} className="surface-elevated rounded-2xl p-4 space-y-2">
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
                        </div>

                        <div className="flex items-center gap-3">
                          {a.tx_hash && (
                            <button
                              onClick={() => setVerifyInput(a.tx_hash || "")}
                              className="text-zinc-400 hover:text-zinc-200 font-mono cursor-pointer"
                            >
                              Inspect
                            </button>
                          )}
                          {a.tx_hash ? (
                            <a
                              href={explorerTxUrl(a.tx_hash)}
                              target="_blank"
                              rel="noreferrer"
                              className="text-zinc-300 hover:text-white inline-flex items-center gap-1 font-mono"
                            >
                              <span>{shortAddr(a.tx_hash, 6, 4)}</span>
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
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
