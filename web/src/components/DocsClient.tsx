"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Copy } from "lucide-react";
import { Navbar } from "./Navbar";
import { AtmosphereCanvas } from "./AtmosphereCanvas";
import { LEASH_CONTRACT_ID, LEASH_ERROR_MAP, explorerContractUrl } from "@/lib/config";

function CodeSnippet({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="relative surface-deep rounded-2xl p-4">
      <button
        type="button"
        onClick={() => {
          navigator.clipboard.writeText(code);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
        className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full surface-elevated text-[11px] font-mono text-zinc-400 hover:text-white cursor-pointer"
      >
        {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
        <span>{copied ? "Copied" : "Copy"}</span>
      </button>
      <pre className="text-[12px] font-mono text-zinc-300 leading-relaxed overflow-x-auto pr-16 no-scrollbar">
        <code>{code}</code>
      </pre>
    </div>
  );
}

const SECTIONS = [
  { id: "overview", num: "01", title: "Overview" },
  { id: "handshake", num: "02", title: "x402 Protocol Handshake" },
  { id: "contract", num: "03", title: "Soroban Contract ABI" },
  { id: "sdk", num: "04", title: "TypeScript SDK" },
  { id: "errors", num: "05", title: "Invariants & Error Codes" },
  { id: "cli", num: "06", title: "CLI Verification" },
];

export function DocsClient() {
  return (
    <div className="min-h-screen w-full max-w-[100vw] overflow-x-hidden flex flex-col relative obsidian-canvas">
      <AtmosphereCanvas />
      <Navbar />

      <main className="relative z-20 flex-1 mx-auto max-w-6xl w-full px-5 sm:px-6 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Sticky TOC */}
          <aside className="lg:col-span-3 lg:sticky lg:top-24 surface-card rounded-3xl p-5 space-y-3">
            <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 px-2">
              Documentation
            </div>
            <nav className="space-y-1">
              {SECTIONS.map((s) => (
                <a
                  key={s.id}
                  href={`#${s.id}`}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] text-zinc-400 hover:text-zinc-100 hover:bg-[#15151b] transition-colors"
                >
                  <span className="font-mono text-[11px] text-emerald-400">{s.num}</span>
                  <span>{s.title}</span>
                </a>
              ))}
            </nav>
            <div className="pt-2">
              <Link
                href="/app"
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-zinc-100 text-zinc-950 text-[12px] font-medium hover:bg-white transition-colors"
              >
                <span>Try Live Console</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </aside>

          {/* Main Structured Sections */}
          <div className="lg:col-span-9 space-y-8">
            <section id="overview" className="surface-card rounded-3xl p-7 sm:p-8 space-y-4">
              <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-400">
                01 · Overview
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-zinc-50">
                Leash Protocol &amp; SDK Reference
              </h1>
              <p className="text-[15px] leading-relaxed text-zinc-400">
                Leash is an on-chain spending firewall for autonomous AI agents paying{" "}
                <span className="font-mono text-zinc-200">HTTP 402 Payment Required</span>{" "}
                APIs on Stellar. Owners deposit Stellar Asset Contract tokens (XLM SAC,
                USDC, EURC) into <span className="font-mono text-zinc-200">LeashVault</span>{" "}
                and delegate a restricted session keypair to their agent.
              </p>
              {LEASH_CONTRACT_ID && (
                <div className="surface-elevated rounded-2xl p-4 flex flex-wrap items-center justify-between gap-2 font-mono text-[12px]">
                  <span className="text-zinc-400">Live Testnet Contract:</span>
                  <a
                    href={explorerContractUrl(LEASH_CONTRACT_ID)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-emerald-400 hover:underline break-all"
                  >
                    {LEASH_CONTRACT_ID} ↗
                  </a>
                </div>
              )}
            </section>

            <section id="handshake" className="surface-card rounded-3xl p-7 sm:p-8 space-y-4">
              <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-400">
                02 · x402 Protocol Handshake
              </div>
              <h2 className="font-display text-2xl font-semibold text-zinc-50">
                Single Round-Trip HTTP 402 Settlement
              </h2>
              <p className="text-[14px] leading-relaxed text-zinc-400">
                1. Agent sends an unauthenticated HTTP request to any x402-protected resource.
                <br />
                2. Server responds with <span className="font-mono text-zinc-200">402</span> and
                a base64-encoded <span className="font-mono text-zinc-200">X-PAYMENT-REQUIRED</span>{" "}
                header specifying <span className="font-mono text-zinc-200">merchant</span>,{" "}
                <span className="font-mono text-zinc-200">maxAmountRequired</span> (stroops), and{" "}
                <span className="font-mono text-zinc-200">requestHash</span> (SHA-256).
                <br />
                3. Agent invokes <span className="font-mono text-zinc-200">pay_x402_audited</span>{" "}
                on Soroban and retries with <span className="font-mono text-zinc-200">X-PAYMENT</span>.
              </p>
              <CodeSnippet
                code={`{
  "x402Version": 1,
  "scheme": "soroban-leash",
  "network": "stellar-testnet",
  "contractId": "CBAO5DS6RC7GCT5BMU5NJKHGGUWT5JRQART7XW5KMFA7ZPYQ2DYOXL6S",
  "merchant": "GDI7WOPCMJRZ2MCJEA7SWCVCEU577PAMXL2W2FGYGXPFQXZMFXURSAHX",
  "maxAmountRequired": "2500000",
  "resource": "/api/x402/market-quote",
  "requestHash": "4311686b1ddb2d7e0168bcd6ad181e0a1d8bceb714f45154711a27d03e112ca9"
}`}
              />
            </section>

            <section id="contract" className="surface-card rounded-3xl p-7 sm:p-8 space-y-4">
              <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-400">
                03 · Soroban Contract ABI
              </div>
              <h2 className="font-display text-2xl font-semibold text-zinc-50">
                13 Exported Functions (soroban-sdk 30.1.0)
              </h2>
              <CodeSnippet
                code={`// Owner Vault Lifecycle
create_policy(owner, agent, token, label, deposit, per_tx_cap, daily_budget, merchants, expires_at) -> Result<u64, LeashError>
fund_policy(owner, policy_id, amount) -> Result<i128, LeashError>
withdraw(owner, policy_id, amount) -> Result<i128, LeashError>
set_frozen(owner, policy_id, frozen) -> Result<(), LeashError>
update_limits(owner, policy_id, per_tx_cap, daily_budget, expires_at) -> Result<(), LeashError>
set_merchant(owner, policy_id, merchant, allowed) -> Result<(), LeashError>

// Delegated Agent x402 Execution & Read-Only Simulation
pay_x402(policy_id, merchant, amount, request_hash, endpoint) -> Result<AuditRecord, LeashError>
pay_x402_audited(policy_id, merchant, amount, request_hash, endpoint) -> Result<AuditRecord, LeashError>
check_policy(policy_id, merchant, amount, request_hash) -> Result<u32, LeashError>

// Telemetry & Forensic Audit Queries
get_policy(policy_id) -> Result<Policy, LeashError>
get_audit(audit_id) -> Result<AuditRecord, LeashError>
get_recent_audits(limit) -> Vec<AuditRecord>
get_stats() -> VaultStats`}
              />
            </section>

            <section id="sdk" className="surface-card rounded-3xl p-7 sm:p-8 space-y-4">
              <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-400">
                04 · TypeScript SDK (`packages/leash-sdk`)
              </div>
              <h2 className="font-display text-2xl font-semibold text-zinc-50">
                Wrap fetch() in 5 Lines
              </h2>
              <CodeSnippet
                code={`import { createLeashFetch, preflightPolicyCheck } from "@leash-protocol/x402-stellar";

const leashFetch = createLeashFetch({
  contractId: "CBAO5DS6RC7GCT5BMU5NJKHGGUWT5JRQART7XW5KMFA7ZPYQ2DYOXL6S",
  policyId: 1,
  agentSecret: process.env.LEASH_AGENT_SECRET!,
  onAudit: (audit) => console.log("Soroban audit:", audit.txHash, audit.approved),
});

const response = await leashFetch("https://leash-stellar.vercel.app/api/x402/market-quote");
const quote = await response.json();`}
              />
            </section>

            <section id="errors" className="surface-card rounded-3xl p-7 sm:p-8 space-y-4">
              <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-400">
                05 · Invariants &amp; Error Codes
              </div>
              <h2 className="font-display text-2xl font-semibold text-zinc-50">
                Deterministic LeashError Reference
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13px]">
                  <thead>
                    <tr className="text-zinc-500 font-mono text-[11px] uppercase">
                      <th className="py-2 pr-4">Code</th>
                      <th className="py-2 pr-4">Variant</th>
                      <th className="py-2">On-Chain Condition</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {Object.entries(LEASH_ERROR_MAP).map(([num, info]) => (
                      <tr key={num}>
                        <td className="py-2.5 pr-4 font-mono text-emerald-400">#{num}</td>
                        <td className="py-2.5 pr-4 font-mono text-zinc-200">{info.code}</td>
                        <td className="py-2.5 text-zinc-400">{info.detail}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section id="cli" className="surface-card rounded-3xl p-7 sm:p-8 space-y-4">
              <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-400">
                06 · CLI Verification
              </div>
              <h2 className="font-display text-2xl font-semibold text-zinc-50">
                Verify Everything Locally in 60 Seconds
              </h2>
              <CodeSnippet
                code={`# 1. Run all 8 Soroban Rust unit tests (0 warnings)
cd contracts/leash-vault && cargo test

# 2. Build the SDK and run live Stellar Testnet preflight checks
cd ../../packages/leash-sdk && npm install && npm run build
node ../../examples/agent-cli.mjs

# 3. Query live Testnet stats directly via Stellar CLI
stellar contract invoke \\
  --id CBAO5DS6RC7GCT5BMU5NJKHGGUWT5JRQART7XW5KMFA7ZPYQ2DYOXL6S \\
  --network testnet -- get_stats`}
              />
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
