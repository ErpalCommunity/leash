# Leash

**Put an on-chain spending leash on your AI agent on Stellar.**

Give your autonomous agent a bounded budget on Stellar (per-call cap, rolling 24-hour budget, merchant allowlist, replay protection, and a 1-click kill switch). Your agent pays `HTTP 402` (`x402`) APIs automatically, while a Soroban smart contract blocks every overcharge, prompt-injected destination, or replay attack on-chain.

Built from scratch for **Stellar Hacks: Full Orbit** (Dec 2026), combining two 2026 Stellar tracks: **x402 agent payments** and **Soroban delegated spending policies**.

---

## Live Proof on Stellar Testnet

Everything below is live and verifiable on Stellar Testnet (`Test SDF Network ; September 2015`):

- **Live Web App & Console:** [https://leash-stellar.vercel.app](https://leash-stellar.vercel.app) ([Console](https://leash-stellar.vercel.app/app))
- **Soroban Contract (`LeashVault`):** [`CBAO5DS6RC7GCT5BMU5NJKHGGUWT5JRQART7XW5KMFA7ZPYQ2DYOXL6S`](https://stellar.expert/explorer/testnet/contract/CBAO5DS6RC7GCT5BMU5NJKHGGUWT5JRQART7XW5KMFA7ZPYQ2DYOXL6S)
- **Contract Deploy Tx:** [`dc4ebceb...023d345`](https://stellar.expert/explorer/testnet/tx/dc4ebceb18a173e36c11fe3fc9b174dd646083c032e982f6745f750af023d345)
- **Policy #1 Creation & 50 XLM Funding Tx:** [`df7f7a4d...ae6bd4f`](https://stellar.expert/explorer/testnet/tx/df7f7a4db4ab0c0e3b9a2e133b99b9d504b5185785bbe3d5f93c1a404ae6bd4f)
- **Approved x402 Payment #1 (`0.25 XLM` -> `/api/x402/market-quote`):** [`1d80d619...295189d`](https://stellar.expert/explorer/testnet/tx/1d80d619a71fee7ca1a310e2f937c614230547d4bdcc7882189bcc2d5295189d)
- **Approved x402 Payment #2 (`0.50 XLM` -> `/api/x402/risk-score`):** [`f744af7e...3f22866`](https://stellar.expert/explorer/testnet/tx/f744af7e4675a605e8bd5fb9278613ac42dac0c14a7e2e32d8dc42f913f22866)
- **On-Chain Blocked Overcharge (`25 XLM > 2 XLM cap`, `0 XLM` transferred, `PerTxCapExceeded`):** [`cd9fa596...436b921`](https://stellar.expert/explorer/testnet/tx/cd9fa5965eaecedcab6545f3f8dc0ff6b950618d795faf43d503eb059436b921)
- **On-Chain Blocked Prompt-Injected Wallet (`0.50 XLM` to unapproved merchant, `0 XLM` transferred, `MerchantNotApproved`):** [`59463c55...7ba62d5`](https://stellar.expert/explorer/testnet/tx/59463c55dcd6cedc7516b7991a3a784742da7d49a79382d67873c42457ba62d5)

---

## Who It Is For

Developers and teams deploying autonomous AI agents (coding agents, research bots, DeFi/trading assistants) that pay for data or compute via `x402` (`HTTP 402 Payment Required`), who refuse to hand an uncapped hot wallet or corporate card to an LLM.

---

## How It Works

1. **Owner creates a `LeashVault` policy on Soroban:** Deposits any Stellar Asset Contract token (native XLM SAC or USDC/EURC) and configures:
   - `per_tx_cap`: maximum spend per single x402 request
   - `daily_budget`: rolling 24-hour spending window (`86,400s` on ledger timestamp)
   - `merchants`: explicit allowlist of approved x402 recipient addresses
   - `expires_at`: optional session expiry timestamp
   - `frozen`: 1-click owner kill switch
2. **Agent hits an `x402` endpoint:** Without payment, the API returns `HTTP 402 Payment Required` with an `X-PAYMENT-REQUIRED` header containing the merchant address, exact stroops price, and a unique `sha256` request hash.
3. **Soroban enforces every rule on-chain:** The delegated agent signs `pay_x402` (strict atomic revert) or `pay_x402_audited` (transfers `0` tokens on violation and writes an immutable `AuditRecord` with the exact `LeashError` code).
4. **Merchant verifies on Stellar Testnet and returns `200 OK`:** The server reads the transaction via Soroban RPC, confirms settlement to the expected merchant and amount, and delivers the API payload with an `X-PAYMENT-RESPONSE` receipt.

---

## What Is Real vs. Demo-Scoped

- **Real on Stellar Testnet:** The Soroban Rust contract (`contracts/leash-vault`), all policy state, rolling 24h budget enforcement, merchant allowlist, replay protection, kill switch, XLM SAC transfers, HTTP `402` / `X-PAYMENT` verification, and every transaction hash shown in the UI.
- **Demo-scoped:** The live web console signs test runs using a dedicated Stellar Testnet demo agent key configured via server environment variables so judges and visitors can trigger real Testnet transactions without funding a wallet first. Freighter/Varial wallet connection is also supported for inspecting your own Testnet address. The data payloads returned by `/api/x402/market-quote` and `/api/x402/risk-score` after `200 OK` settlement are sample JSON feeds focused on demonstrating the `x402` payment handshake.

---

## How to Run

### Prerequisites
- Node.js 20+
- Rust + `cargo` (optional, for running Soroban contract unit tests)
- `stellar` CLI 30+ (optional, for redeploying the contract)

### 1. Run Soroban Contract Unit Tests (6/6 passing)
```bash
cd contracts/leash-vault
cargo test
```

### 2. Start the Web App & Live x402 Server (One Command)
```bash
cd web && cp .env.example .env.local && npm install && npm run dev
```

Open `http://localhost:3000` (Landing + Live Testnet Proof) and `http://localhost:3000/app` (Interactive Console).

> Note: Read-only Testnet state (`/api/state`), `HTTP 402` challenges, and `X-PAYMENT` verification work out of the box with `.env.example` values. To trigger live signed Testnet transactions from the local console buttons, set `LEASH_AGENT_SECRET` and `LEASH_OWNER_SECRET` in `web/.env.local` (or test directly on the hosted Vercel deployment).

### 3. Verify Live Contract State via Stellar CLI
```bash
stellar contract invoke \
  --id CBAO5DS6RC7GCT5BMU5NJKHGGUWT5JRQART7XW5KMFA7ZPYQ2DYOXL6S \
  --network testnet \
  -- get_stats
```

---

## Repository Structure

```text
contracts/leash-vault/
  Cargo.toml              # Soroban SDK 30.1.0 contract crate
  src/lib.rs              # LeashVault contract (13 exported functions)
  src/types.rs            # Policy, AuditRecord, VaultStats, DataKey
  src/error.rs            # 11 deterministic LeashError codes
  src/test.rs             # 6 unit tests (happy path, caps, allowlist, 24h reset, replay, freeze, expiry)
web/
  src/lib/config.ts       # Stellar Testnet config, contract ID, error decoder
  src/lib/soroban.ts      # Soroban RPC read/write & tx verifier (@stellar/stellar-sdk)
  src/lib/x402.ts         # HTTP 402 challenge builder & on-chain X-PAYMENT verifier
  src/app/api/x402/*      # Real HTTP 402 endpoints (market-quote, risk-score, rogue-upsell)
  src/app/api/agent/run/  # Autonomous x402 agent runner (submits real Testnet txs)
  src/app/api/cron/agent/ # Scheduled autonomous agent endpoint (Vercel Cron)
  src/app/api/policy/     # On-chain kill switch endpoint
  src/app/api/state/      # Live Soroban Testnet state & audit ledger API
  src/components/         # Landing page (/) & 2-column Console (/app)
```

---

## License

MIT
