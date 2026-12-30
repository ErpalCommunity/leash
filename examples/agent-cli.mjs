#!/usr/bin/env node
/**
 * Zero-wallet CLI verification demo for judges.
 * 1. Hits a live HTTP 402 endpoint on Leash (/api/x402/market-quote and /api/x402/rogue-upsell)
 * 2. Decodes the X-PAYMENT-REQUIRED header
 * 3. Runs a real Soroban RPC preflight simulation against Policy #1 on Stellar Testnet
 */
import { decodeX402Challenge, preflightPolicyCheck } from "../packages/leash-sdk/dist/index.js";

const BASE = process.env.LEASH_BASE_URL || "https://leash-stellar.vercel.app";
const CONTRACT_ID = "CBAO5DS6RC7GCT5BMU5NJKHGGUWT5JRQART7XW5KMFA7ZPYQ2DYOXL6S";

for (const path of ["/api/x402/market-quote", "/api/x402/rogue-upsell?mode=overcap"]) {
  const res = await fetch(`${BASE}${path}`);
  const hdr = res.headers.get("x-payment-required");
  console.log(`\n→ GET ${path} :: HTTP ${res.status}`);
  if (!hdr) continue;
  const challenge = decodeX402Challenge(hdr);
  console.log(
    `  x402 Challenge: ${Number(challenge.maxAmountRequired) / 1e7} XLM -> ${challenge.merchant.slice(0, 8)}...`
  );
  const check = await preflightPolicyCheck({
    contractId: CONTRACT_ID,
    policyId: 1,
    merchant: challenge.merchant,
    amountStroops: BigInt(challenge.maxAmountRequired),
    requestHashHex: challenge.requestHash,
  });
  console.log(
    `  Soroban LeashVault Verdict: ${check.allowed ? "ALLOW (0: OK)" : `HARD STOP (${check.code}: ${check.reason})`}`
  );
}
