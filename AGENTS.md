# AGENTS.md

Machine-friendly verification guide for **Leash** (Stellar Hacks: Full Orbit).

## Summary
- **Contract:** `contracts/leash-vault` (Rust, `soroban-sdk = "30.1.0"`)
- **Live Testnet Contract ID:** `CBAO5DS6RC7GCT5BMU5NJKHGGUWT5JRQART7XW5KMFA7ZPYQ2DYOXL6S`
- **Network:** Stellar Testnet (`https://soroban-testnet.stellar.org`, `Test SDF Network ; September 2015`)
- **Web App & x402 API:** `web/` (Next.js 15, TypeScript, `@stellar/stellar-sdk`)

## Verify Smart Contract Tests
```bash
cd contracts/leash-vault && cargo test
```
Expected: `6 passed; 0 failed`.

## Build Optimized Soroban WASM
```bash
cd contracts/leash-vault && stellar contract build
```
Expected artifact: `target/wasm32v1-none/release/leash_vault.wasm`.

## Verify Live Testnet Deployment
```bash
stellar contract invoke --id CBAO5DS6RC7GCT5BMU5NJKHGGUWT5JRQART7XW5KMFA7ZPYQ2DYOXL6S --network testnet -- get_stats
stellar contract invoke --id CBAO5DS6RC7GCT5BMU5NJKHGGUWT5JRQART7XW5KMFA7ZPYQ2DYOXL6S --network testnet -- get_policy --policy_id 1
```

## Run Web App & x402 Server Locally
```bash
cd web && cp .env.example .env.local && npm install && npm run build && npm run start
```
Then verify:
1. `curl -i http://localhost:3000/api/x402/market-quote` -> returns `HTTP/1.1 402 Payment Required` with `X-PAYMENT-REQUIRED` header.
2. `curl -s http://localhost:3000/api/state` -> returns live `stats`, `policy`, and `audits` queried directly from Stellar Testnet RPC.
