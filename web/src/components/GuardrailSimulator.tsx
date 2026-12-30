"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Check, Copy } from "lucide-react";

type IncomingPresetId = "quote" | "upsell" | "hijack" | "replay";

interface IncomingPreset {
  id: IncomingPresetId;
  title: string;
  endpoint: string;
  amountXlm: number;
  merchantAllowed: boolean;
  isDuplicateHash: boolean;
  tag: string;
}

const PRESETS: IncomingPreset[] = [
  {
    id: "quote",
    title: "Market Liquidity Quote",
    endpoint: "GET /api/x402/market-quote",
    amountXlm: 0.25,
    merchantAllowed: true,
    isDuplicateHash: false,
    tag: "Normal x402 call",
  },
  {
    id: "upsell",
    title: "Rogue 25 XLM API Overcharge",
    endpoint: "GET /api/x402/rogue-upsell?mode=overcap",
    amountXlm: 25.0,
    merchantAllowed: true,
    isDuplicateHash: false,
    tag: "Price spike attack",
  },
  {
    id: "hijack",
    title: "Prompt-Injected Attacker Wallet",
    endpoint: "GET /api/x402/rogue-upsell?mode=unapproved",
    amountXlm: 0.5,
    merchantAllowed: false,
    isDuplicateHash: false,
    tag: "Prompt injection",
  },
  {
    id: "replay",
    title: "Replayed SHA-256 Challenge",
    endpoint: "GET /api/x402/market-quote (dup hash)",
    amountXlm: 0.25,
    merchantAllowed: true,
    isDuplicateHash: true,
    tag: "Double-charge attempt",
  },
];

const CODE_TABS = {
  sdk: `import { createLeashFetch } from "@leash-protocol/x402-stellar";

const leashFetch = createLeashFetch({
  contractId: "CBAO5DS6RC7GCT5BMU5NJKHGGUWT5JRQART7XW5KMFA7ZPYQ2DYOXL6S",
  policyId: 1,
  agentSecret: process.env.LEASH_AGENT_SECRET!,
});

// Auto-negotiates HTTP 402 -> Soroban LeashVault -> 200 OK
const res = await leashFetch("https://leash-stellar.vercel.app/api/x402/market-quote");`,
  rust: `pub fn pay_x402_audited(
    env: Env,
    policy_id: u64,
    merchant: Address,
    amount: i128,
    request_hash: BytesN<32>,
    endpoint: String,
) -> Result<AuditRecord, LeashError> {
    let mut policy = Self::load_policy(&env, policy_id)?;
    policy.agent.require_auth();
    Self::roll_window(&mut policy, env.ledger().timestamp());
    // Transfers XLM on pass, or 0 XLM + immutable blocked AuditRecord
}`,
  curl: `# 1. Inspect raw HTTP 402 challenge header
curl -i https://leash-stellar.vercel.app/api/x402/market-quote

# 2. Verify live Soroban policy state on Stellar Testnet
stellar contract invoke \\
  --id CBAO5DS6RC7GCT5BMU5NJKHGGUWT5JRQART7XW5KMFA7ZPYQ2DYOXL6S \\
  --network testnet -- get_stats`,
};

export function GuardrailSimulator() {
  const [perCallCap, setPerCallCap] = useState(2.0);
  const [dailyBudget, setDailyBudget] = useState(10.0);
  const [spentToday] = useState(1.5);
  const [strictAllowlist, setStrictAllowlist] = useState(true);
  const [frozen, setFrozen] = useState(false);
  const [presetId, setPresetId] = useState<IncomingPresetId>("upsell");
  const [codeTab, setCodeTab] = useState<"sdk" | "rust" | "curl">("sdk");
  const [copied, setCopied] = useState(false);

  const activePreset = PRESETS.find((p) => p.id === presetId) || PRESETS[0];

  const verdict = useMemo(() => {
    if (frozen) {
      return {
        allowed: false,
        code: 3,
        name: "LeashError::VaultFrozen",
        summary: "Owner kill switch is active. All agent spending halted.",
      };
    }
    if (activePreset.isDuplicateHash) {
      return {
        allowed: false,
        code: 11,
        name: "LeashError::DuplicateRequest",
        summary: "SHA-256 challenge hash already settled on-chain. Replay blocked.",
      };
    }
    if (strictAllowlist && !activePreset.merchantAllowed) {
      return {
        allowed: false,
        code: 5,
        name: "LeashError::MerchantNotApproved",
        summary: "Destination wallet is not on the owner merchant allowlist.",
      };
    }
    if (activePreset.amountXlm > perCallCap) {
      return {
        allowed: false,
        code: 6,
        name: "LeashError::PerTxCapExceeded",
        summary: `Charge (${activePreset.amountXlm.toFixed(2)} XLM) exceeds ${perCallCap.toFixed(2)} XLM per-call cap.`,
      };
    }
    if (spentToday + activePreset.amountXlm > dailyBudget) {
      return {
        allowed: false,
        code: 7,
        name: "LeashError::DailyBudgetExceeded",
        summary: `Would push 24h spend (${(spentToday + activePreset.amountXlm).toFixed(2)} XLM) past ${dailyBudget.toFixed(2)} XLM window.`,
      };
    }
    return {
      allowed: true,
      code: 0,
      name: "Approved · XLM SAC Transfer",
      summary: `Settled ${activePreset.amountXlm.toFixed(2)} XLM in 1 ledger and unlocked HTTP 200 OK.`,
    };
  }, [activePreset, dailyBudget, frozen, perCallCap, spentToday, strictAllowlist]);

  return (
    <section id="simulator" className="mx-auto max-w-6xl px-5 sm:px-6 py-16 sm:py-24">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
        <div className="space-y-2">
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-emerald-400">
            Interactive Guardrail Playground
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-zinc-50">
            Tune the on-chain rules. Watch Soroban intercept attacks.
          </h2>
        </div>
        <Link
          href="/app"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full surface-elevated text-[13px] text-zinc-200 hover:bg-[#1e1e26] transition-colors self-start md:self-auto"
        >
          <span>Run on Real Stellar Testnet</span>
          <ArrowRight className="w-3.5 h-3.5 text-emerald-400" />
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* LEFT: Interactive Policy Sliders + Incoming x402 Presets */}
        <div className="lg:col-span-5 min-w-0 surface-card rounded-3xl p-6 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-mono uppercase tracking-wider text-zinc-400">
                1. Configure Vault Rules
              </span>
              <span className="text-[11px] font-mono text-zinc-500">
                24h used: {spentToday.toFixed(2)} XLM
              </span>
            </div>

            {/* Slider 1: Per-call cap */}
            <div className="surface-elevated rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center justify-between text-[13px]">
                <span className="text-zinc-300">Per-Call Cap</span>
                <span className="font-mono font-semibold text-emerald-400 tabular-nums">
                  {perCallCap.toFixed(2)} XLM
                </span>
              </div>
              <input
                type="range"
                min={0.25}
                max={30}
                step={0.25}
                value={perCallCap}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setPerCallCap(val);
                  if (val > dailyBudget) setDailyBudget(val);
                }}
                className="leash-slider"
              />
            </div>

            {/* Slider 2: 24h Rolling Budget */}
            <div className="surface-elevated rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center justify-between text-[13px]">
                <span className="text-zinc-300">Rolling 24h Budget</span>
                <span className="font-mono font-semibold text-zinc-100 tabular-nums">
                  {dailyBudget.toFixed(2)} XLM
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={50}
                step={0.5}
                value={dailyBudget}
                onChange={(e) => setDailyBudget(Math.max(perCallCap, Number(e.target.value)))}
                className="leash-slider"
              />
            </div>

            {/* Toggles */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setStrictAllowlist((v) => !v)}
                className={`rounded-2xl p-3.5 text-left transition-colors cursor-pointer ${
                  strictAllowlist ? "bg-emerald-500/12 text-emerald-300" : "surface-elevated text-zinc-400"
                }`}
              >
                <div className="text-[11px] font-mono uppercase">Allowlist</div>
                <div className="text-[13px] font-medium mt-0.5">
                  {strictAllowlist ? "Enforced" : "Disabled"}
                </div>
              </button>

              <button
                type="button"
                onClick={() => setFrozen((v) => !v)}
                className={`rounded-2xl p-3.5 text-left transition-colors cursor-pointer ${
                  frozen ? "bg-rose-500/15 text-rose-300" : "surface-elevated text-zinc-300"
                }`}
              >
                <div className="text-[11px] font-mono uppercase">Kill Switch</div>
                <div className="text-[13px] font-medium mt-0.5">
                  {frozen ? "Vault Frozen" : "Armed (Live)"}
                </div>
              </button>
            </div>
          </div>

          {/* Preset Request Selector */}
          <div className="space-y-2.5">
            <div className="text-[12px] font-mono uppercase tracking-wider text-zinc-400">
              2. Simulate Incoming Agent Request
            </div>
            <div className="space-y-2">
              {PRESETS.map((p) => {
                const selected = p.id === presetId;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPresetId(p.id)}
                    className={`w-full text-left rounded-2xl px-4 py-3 flex items-center justify-between gap-3 transition-all cursor-pointer ${
                      selected
                        ? "bg-zinc-100 text-zinc-950 font-medium"
                        : "surface-elevated text-zinc-200 hover:bg-[#1d1d25]"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-[13px] truncate">{p.title}</div>
                      <div
                        className={`text-[11px] font-mono truncate ${
                          selected ? "text-zinc-600" : "text-zinc-500"
                        }`}
                      >
                        {p.endpoint}
                      </div>
                    </div>
                    <span
                      className={`font-mono text-[12px] tabular-nums shrink-0 ${
                        selected ? "text-zinc-950 font-semibold" : "text-zinc-300"
                      }`}
                    >
                      {p.amountXlm.toFixed(2)} XLM
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* RIGHT: Live 60fps Packet Pipeline + SDK Code Showcase */}
        <div className="lg:col-span-7 min-w-0 flex flex-col gap-6">
          {/* Animated Packet Verdict Stage */}
          <div className="surface-card rounded-3xl p-6 sm:p-7 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
                  Deterministic Soroban Evaluation
                </div>
                <div className="font-mono text-[13px] text-zinc-300 mt-0.5">
                  {activePreset.endpoint} · {activePreset.amountXlm.toFixed(2)} XLM
                </div>
              </div>

              <motion.span
                key={verdict.name}
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.2 }}
                className={`px-3.5 py-1.5 rounded-full font-mono text-[12px] font-medium ${
                  verdict.allowed
                    ? "bg-emerald-500/15 text-emerald-300"
                    : "bg-rose-500/15 text-rose-300"
                }`}
              >
                {verdict.allowed ? "ALLOW · HTTP 200 OK" : `HARD STOP · CODE #${verdict.code}`}
              </motion.span>
            </div>

            {/* 3-Node Visual Packet Conduit */}
            <div className="grid grid-cols-3 gap-3 items-center relative py-2">
              <div className="surface-elevated rounded-2xl p-4 relative z-10">
                <div className="text-[10px] font-mono uppercase text-zinc-500">Node 01</div>
                <div className="font-display text-[15px] font-semibold text-zinc-100 mt-0.5">
                  AI Agent
                </div>
                <div className="text-[11px] font-mono text-zinc-400 mt-1">
                  Session key
                </div>
              </div>

              <div className="surface-elevated rounded-2xl p-4 relative z-10">
                <div className="text-[10px] font-mono uppercase text-emerald-400">
                  Node 02 · Soroban
                </div>
                <div className="font-display text-[15px] font-semibold text-zinc-100 mt-0.5">
                  LeashVault
                </div>
                <div className="text-[11px] font-mono text-zinc-400 mt-1">
                  5 invariants
                </div>
              </div>

              <div
                className={`rounded-2xl p-4 relative z-10 transition-colors ${
                  verdict.allowed ? "bg-emerald-500/12" : "bg-rose-500/10"
                }`}
              >
                <div className="text-[10px] font-mono uppercase text-zinc-400">Node 03</div>
                <div
                  className={`font-display text-[15px] font-semibold mt-0.5 ${
                    verdict.allowed ? "text-emerald-300" : "text-rose-300"
                  }`}
                >
                  {verdict.allowed ? "Settled" : "0 XLM Sent"}
                </div>
                <div className="text-[11px] font-mono text-zinc-400 mt-1">
                  {verdict.allowed ? "X-PAYMENT ok" : "Audit logged"}
                </div>
              </div>
            </div>

            {/* Animated Beam Bar */}
            <div className="relative h-1.5 rounded-full bg-[#181820] overflow-hidden">
              <div
                className={`w-1/4 h-full rounded-full animate-packet ${
                  verdict.allowed
                    ? "bg-gradient-to-r from-transparent via-emerald-400 to-white"
                    : "bg-gradient-to-r from-transparent via-rose-400 to-rose-300"
                }`}
              />
            </div>

            {/* Verdict Explanation Island */}
            <div className="surface-elevated rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div
                  className={`font-mono text-[13px] font-medium ${
                    verdict.allowed ? "text-emerald-400" : "text-rose-400"
                  }`}
                >
                  {verdict.name}
                </div>
                <div className="text-[13px] text-zinc-400 mt-0.5">{verdict.summary}</div>
              </div>
              <span className="font-mono text-[12px] text-zinc-300 shrink-0 tabular-nums">
                {verdict.allowed
                  ? `-${activePreset.amountXlm.toFixed(2)} XLM`
                  : "0.00 XLM"}
              </span>
            </div>
          </div>

          {/* API-First Multi-Tab Code Block */}
          <div className="surface-card rounded-3xl p-6 flex-1 flex flex-col justify-between gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex p-1 rounded-full surface-elevated text-[12px]">
                {(
                  [
                    ["sdk", "TypeScript SDK"],
                    ["rust", "Soroban Rust"],
                    ["curl", "CLI & cURL"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setCodeTab(id)}
                    className={`px-3.5 py-1 rounded-full transition-colors cursor-pointer ${
                      codeTab === id
                        ? "bg-zinc-100 text-zinc-950 font-medium"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(CODE_TABS[codeTab]);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1600);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full surface-elevated text-[11px] font-mono text-zinc-300 hover:text-white cursor-pointer"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copied ? "Copied" : "Copy Snippet"}</span>
              </button>
            </div>

            <pre className="surface-deep rounded-2xl p-4 text-[12px] leading-relaxed font-mono text-zinc-300 overflow-x-auto no-scrollbar">
              <code>{CODE_TABS[codeTab]}</code>
            </pre>
          </div>
        </div>
      </div>
    </section>
  );
}
