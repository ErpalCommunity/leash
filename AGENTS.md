# AGENTS.md

Machine-friendly verification guide for **Leash** (Stellar Hacks: Full Orbit).

## Summary
- **Contract:** `contracts/leash-vault` (Rust, `soroban-sdk = "30.1.0"`)
- **Live Testnet Contract ID:** `CBAO5DS6RC7GCT5BMU5NJKHGGUWT5JRQART7XW5KMFA7ZPYQ2DYOXL6S`
- **Network:** Stellar Testnet (`https://soroban-testnet.stellar.org`, `Test SDF Network ; September 2015`)
- **TypeScript SDK:** `packages/leash-sdk` (`@leash-protocol/x402-stellar`) + `examples/agent-cli.mjs`
- **Web App, Console & Docs:** `web/` (Next.js 15, TypeScript, `@stellar/stellar-sdk`)

## 1. Verify Smart Contract Tests
```bash
cd contracts/leash-vault && cargo test
```
Expected: `8 passed; 0 failed` (0 warnings).

## 2. Verify TypeScript SDK & Live Stellar Testnet Preflight CLI
```bash
cd packages/leash-sdk && npm install && npm run build && node ../../examples/agent-cli.mjs
```
Expected: Decodes live `HTTP 402` headers and simulates `check_policy` on Stellar Testnet (`ALLOW (0: OK)` for `0.25 XLM`, `HARD STOP (6: PerTxCapExceeded)` for `25 XLM`).

## 3. Build Optimized Soroban WASM
```bash
cd contracts/leash-vault && stellar contract build
```
Expected artifact: `target/wasm32v1-none/release/leash_vault.wasm`.

## 4. Verify Live Testnet Deployment via Stellar CLI
```bash
stellar contract invoke --id CBAO5DS6RC7GCT5BMU5NJKHGGUWT5JRQART7XW5KMFA7ZPYQ2DYOXL6S --network testnet -- get_stats
stellar contract invoke --id CBAO5DS6RC7GCT5BMU5NJKHGGUWT5JRQART7XW5KMFA7ZPYQ2DYOXL6S --network testnet -- get_policy --policy_id 1
```

## 5. Run Web App, Console & x402 Server Locally
```bash
cd web && cp .env.example .env.local && npm install && npm run build && npm run start
```
Routes:
- `/` — Landing + Interactive Policy Guardrail Simulator + Live Testnet Run Bars
- `/app` — Interactive Agent Console + Forensic Audit Log + Tx Hash Verifier + Varial/Freighter Policy Deployer
- `/docs` — Complete Protocol & TypeScript SDK Reference
- `GET /api/x402/market-quote` — Returns `HTTP 402 Payment Required` with `X-PAYMENT-REQUIRED`
- `GET /api/state` — Live Soroban Testnet telemetry & audit records
