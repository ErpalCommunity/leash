# `@leash-protocol/x402-stellar`

Drop-in TypeScript SDK that wraps `fetch()` so autonomous AI agents can pay `HTTP 402` (`x402`) APIs on Stellar under strict on-chain Soroban `LeashVault` spending guardrails.

## Usage (5 lines)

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

## Read-Only Preflight Check

```ts
import { preflightPolicyCheck, sha256Hex } from "@leash-protocol/x402-stellar";

const verdict = await preflightPolicyCheck({
  contractId: "CBAO5DS6RC7GCT5BMU5NJKHGGUWT5JRQART7XW5KMFA7ZPYQ2DYOXL6S",
  policyId: 1,
  merchant: "GDI7WOPCMJRZ2MCJEA7SWCVCEU577PAMXL2W2FGYGXPFQXZMFXURSAHX",
  amountStroops: 250_000_000n, // 25 XLM -> blocked by 2 XLM per-call cap
  requestHashHex: sha256Hex("preflight-demo"),
});
// { code: 6, reason: 'PerTxCapExceeded', allowed: false }
```
