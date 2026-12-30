# Leash

**Hard on-chain spending limits for AI agents paying `HTTP 402` (`x402`) APIs on Stellar.**

[![CI](https://github.com/ErpalCommunity/leash/actions/workflows/ci.yml/badge.svg)](https://github.com/ErpalCommunity/leash/actions/workflows/ci.yml)
[![Autonomous Agent](https://github.com/ErpalCommunity/leash/actions/workflows/autonomous-agent.yml/badge.svg)](https://github.com/ErpalCommunity/leash/actions/workflows/autonomous-agent.yml)
[![Live App](https://img.shields.io/badge/Live_App-leash--stellar.vercel.app-10b981?style=flat-square)](https://leash-stellar.vercel.app)
[![Stellar Testnet](https://img.shields.io/badge/Stellar-Testnet_(Protocol_30)-09090b?style=flat-square)](https://stellar.expert/explorer/testnet/contract/CBAO5DS6RC7GCT5BMU5NJKHGGUWT5JRQART7XW5KMFA7ZPYQ2DYOXL6S)
[![Tests](https://img.shields.io/badge/cargo_test-8%2F8_passing_(0_warnings)-10b981?style=flat-square)](contracts/leash-vault/src/test.rs)
[![License: MIT](https://img.shields.io/badge/License-MIT-71717a?style=flat-square)](LICENSE)

Give your autonomous AI agent a bounded budget on Stellar (per-call cap, self-resetting 24-hour budget, merchant allowlist, SHA-256 replay protection, and a 1-click kill switch). Your agent settles `HTTP 402` (`x402`) APIs automatically, while a Soroban smart contract blocks every overcharge, prompt-injected destination, or replay attack on-chain.

Built from scratch for **Stellar Hacks: Full Orbit** (Dec 2026), combining **x402 agent payments** with **Soroban delegated spending policies** and a reusable **TypeScript SDK (`@leash-protocol/x402-stellar`)**.

---

## Preview

### Landing + Interactive Policy Guardrail Simulator + Live Telemetry (`/`)
![Leash Landing Page and Live On-Chain Proof](docs/screenshots/hero-live-proof.png)

### Verdict-First Agent Console + Forensic Expandable Audit Log (`/app`)
![Leash Interactive Console and Immutable Soroban Audit Log](docs/screenshots/console-audit.png)

---

## Drop-In TypeScript SDK (`packages/leash-sdk`)

Wrap `fetch()` in 5 lines so any AI agent negotiates `HTTP 402` challenges safely through its bounded Soroban `LeashVault` policy:

```ts
import { createLeashFetch } from "@leash-protocol/x402-stellar";

const leashFetch = createLeashFetch({
  contractId: "CBAO5DS6RC7GCT5BMU5NJKHGGUWT5JRQART7XW5KMFA7ZPYQ2DYOXL6S",
  policyId: 1,
  agentSecret: process.env.LEASH_AGENT_SECRET!,
});

const res = await leashFetch("https://leash-stellar.vercel.app/api/x402/market-quote");
console.log(await res.json());
```

---

## Architecture

```mermaid
flowchart LR
    A[Autonomous AI Agent] -->|1. GET /api/x402/*| B[x402 Paid API]
    B -->|2. HTTP 402 + X-PAYMENT-REQUIRED| A
    A -->|3. pay_x402_audited| C[Soroban LeashVault Contract]
    C -->|Check 5 invariants| D{Policy Valid?}
    D -->|YES: Under Cap & Allowlisted| E[Settle via XLM SAC + Log AuditRecord]
    E -->|4. Retry with X-PAYMENT txHash| B
    B -->|5. Verify on Testnet RPC -> 200 OK| A
    D -->|NO: Overcap / Rogue / Frozen| F[Transfer 0 XLM + Log Blocked AuditRecord]
```

### Five On-Chain Invariants (`contracts/leash-vault/src/lib.rs`)
1. **Delegated Auth:** `policy.agent.require_auth()` isolates the agent session key from the owner's treasury wallet.
2. **Per-Call Cap:** Rejects any single x402 charge above `per_tx_cap` (`LeashError::PerTxCapExceeded`).
3. **Rolling 24h Window:** Resets `window_spent` automatically every `86,400s` on ledger timestamp (`LeashError::DailyBudgetExceeded`).
4. **Merchant Allowlist:** Blocks any destination not explicitly approved by the owner (`LeashError::MerchantNotApproved`).
5. **Replay Guard & Kill Switch:** Prevents duplicate `sha256` request hashes (`LeashError::DuplicateRequest`) and lets the owner freeze or withdraw anytime (`LeashError::VaultFrozen`).

---

## Live Proof on Stellar Testnet

Everything below is live and verifiable on **Stellar Testnet** (`Test SDF Network ; September 2015`):

| Artifact | On-Chain Reference | Result |
| :--- | :--- | :--- |
| **Live Web App, Console & Docs** | [leash-stellar.vercel.app](https://leash-stellar.vercel.app) ([`/app`](https://leash-stellar.vercel.app/app) · [`/docs`](https://leash-stellar.vercel.app/docs)) | Live public deployment |
| **Soroban Contract (`LeashVault`)** | [`CBAO5DS6...DYOXL6S`](https://stellar.expert/explorer/testnet/contract/CBAO5DS6RC7GCT5BMU5NJKHGGUWT5JRQART7XW5KMFA7ZPYQ2DYOXL6S) | 17.5 KB optimized WASM (13 functions) |
| **Contract Deploy Tx** | [`dc4ebceb...023d345`](https://stellar.expert/explorer/testnet/tx/dc4ebceb18a173e36c11fe3fc9b174dd646083c032e982f6745f750af023d345) | Deployed on Protocol 30 |
| **Policy #1 Creation (50 XLM)** | [`df7f7a4d...ae6bd4f`](https://stellar.expert/explorer/testnet/tx/df7f7a4db4ab0c0e3b9a2e133b99b9d504b5185785bbe3d5f93c1a404ae6bd4f) | 2 XLM/call cap, 10 XLM/24h budget |
| **Approved x402 Call (`0.25 XLM`)** | [`1d80d619...295189d`](https://stellar.expert/explorer/testnet/tx/1d80d619a71fee7ca1a310e2f937c614230547d4bdcc7882189bcc2d5295189d) | Settled -> HTTP 200 OK |
| **Approved x402 Call (`0.50 XLM`)** | [`f744af7e...3f22866`](https://stellar.expert/explorer/testnet/tx/f744af7e4675a605e8bd5fb9278613ac42dac0c14a7e2e32d8dc42f913f22866) | Settled -> HTTP 200 OK |
| **Blocked Overcharge (`25 XLM`)** | [`cd9fa596...436b921`](https://stellar.expert/explorer/testnet/tx/cd9fa5965eaecedcab6545f3f8dc0ff6b950618d795faf43d503eb059436b921) | `PerTxCapExceeded` (0 XLM sent) |
| **Blocked Prompt Injection (`0.50 XLM`)** | [`59463c55...7ba62d5`](https://stellar.expert/explorer/testnet/tx/59463c55dcd6cedc7516b7991a3a784742da7d49a79382d67873c42457ba62d5) | `MerchantNotApproved` (0 XLM sent) |

An hourly GitHub Actions workflow (`.github/workflows/autonomous-agent.yml`) continuously triggers real Testnet x402 calls so the on-chain audit ledger keeps growing live.

---

## How to Run

### 1. Run Soroban Contract Unit Tests (8/8 passing, 0 warnings)
```bash
cd contracts/leash-vault
cargo test
```

### 2. Build the TypeScript SDK & Run Live Testnet CLI Check
```bash
cd packages/leash-sdk && npm install && npm run build
node ../../examples/agent-cli.mjs
```

### 3. Start the Web App & x402 Server (One Command)
```bash
cd web && cp .env.example .env.local && npm install && npm run dev
```

Open `http://localhost:3000` (Landing + Simulator), `http://localhost:3000/app` (Live Console), and `http://localhost:3000/docs` (Protocol & SDK Reference).

### 4. Verify Live Contract State via Stellar CLI
```bash
stellar contract invoke \
  --id CBAO5DS6RC7GCT5BMU5NJKHGGUWT5JRQART7XW5KMFA7ZPYQ2DYOXL6S \
  --network testnet \
  -- get_stats
```

See [AGENTS.md](AGENTS.md) for a concise machine-readable verification runbook.

---

## What Is Real vs. Demo-Scoped

- **Real on Stellar Testnet:** The Soroban Rust contract (`contracts/leash-vault`), all policy state, rolling 24h budget enforcement, merchant allowlist, replay protection, kill switch, XLM SAC transfers, HTTP `402` / `X-PAYMENT` verification, `@leash-protocol/x402-stellar` SDK, independent tx hash verifier (`/api/verify/[txHash]`), custom policy deployment via Varial/Freighter (`/api/policy/create-xdr`), and every transaction hash shown in the UI.
- **Demo-scoped:** The hosted console signs test runs with a dedicated Stellar Testnet demo agent key configured via server environment variables so judges and visitors can trigger real Testnet transactions without funding a wallet first. The JSON returned by `/api/x402/market-quote` and `/api/x402/risk-score` after `200 OK` settlement is sample data focused on demonstrating the `x402` payment handshake. The interactive Guardrail Playground on `/` simulates policy math locally in real time, while `/app` submits real transactions to Stellar Testnet.

---

## Repository Structure

```text
.github/workflows/
  ci.yml                  # Automated Rust cargo test + TypeScript SDK & Next.js build CI
  autonomous-agent.yml    # Scheduled hourly autonomous agent hitting live Testnet x402 API
contracts/leash-vault/
  Cargo.toml              # Soroban SDK 30.1.0 contract crate
  src/lib.rs              # LeashVault contract (13 exported functions, 0 warnings)
  src/types.rs            # Policy, AuditRecord, VaultStats, DataKey
  src/error.rs            # 11 deterministic LeashError codes
  src/test.rs             # 8 unit tests covering happy path + dynamic rules + attack vectors
packages/leash-sdk/
  src/index.ts            # @leash-protocol/x402-stellar drop-in fetch wrapper & preflight checker
examples/
  agent-cli.mjs           # Zero-wallet CLI verification demo against live Stellar Testnet
docs/screenshots/         # Production UI screenshots
web/
  src/lib/                # Soroban RPC client, x402 challenge/verifier, Testnet config
  src/app/api/            # Real HTTP 402 endpoints, agent runner, tx verifier, Varial XDR builder
  src/components/         # Landing (/), GuardrailSimulator, CommandPalette (⌘K), Console (/app), Docs (/docs)
```

---

## License

MIT
