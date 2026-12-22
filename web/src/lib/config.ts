export const STELLAR_NETWORK = "testnet" as const;
export const STELLAR_RPC_URL =
  process.env.NEXT_PUBLIC_STELLAR_RPC_URL || "https://soroban-testnet.stellar.org";
export const STELLAR_NETWORK_PASSPHRASE =
  process.env.NEXT_PUBLIC_STELLAR_PASSPHRASE || "Test SDF Network ; September 2015";

export const LEASH_CONTRACT_ID =
  process.env.NEXT_PUBLIC_LEASH_CONTRACT_ID || "";
export const XLM_SAC_ID =
  process.env.NEXT_PUBLIC_XLM_SAC_ID ||
  "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC";

export const DEMO_POLICY_ID = Number(process.env.NEXT_PUBLIC_DEMO_POLICY_ID || "1");
export const DEMO_OWNER_ADDRESS = process.env.NEXT_PUBLIC_DEMO_OWNER_ADDRESS || "";
export const DEMO_AGENT_ADDRESS = process.env.NEXT_PUBLIC_DEMO_AGENT_ADDRESS || "";
export const APPROVED_MERCHANT_ADDRESS =
  process.env.NEXT_PUBLIC_APPROVED_MERCHANT_ADDRESS || "";
export const ROGUE_MERCHANT_ADDRESS =
  process.env.NEXT_PUBLIC_ROGUE_MERCHANT_ADDRESS || "";

export const STROOPS_PER_XLM = 10_000_000;

export function stroopsToXlm(stroops: string | number | bigint): string {
  const n = Number(stroops) / STROOPS_PER_XLM;
  if (Number.isNaN(n)) return "0.00";
  return n.toFixed(n < 0.1 && n > 0 ? 4 : 2);
}

export function xlmToStroops(xlm: number): bigint {
  return BigInt(Math.round(xlm * STROOPS_PER_XLM));
}

export function explorerTxUrl(txHash: string): string {
  return `https://stellar.expert/explorer/testnet/tx/${txHash}`;
}

export function explorerContractUrl(contractId: string): string {
  return `https://stellar.expert/explorer/testnet/contract/${contractId}`;
}

export function explorerAccountUrl(address: string): string {
  return `https://stellar.expert/explorer/testnet/account/${address}`;
}

export function shortAddr(addr: string, head = 6, tail = 4): string {
  if (!addr || addr.length <= head + tail + 3) return addr;
  return `${addr.slice(0, head)}...${addr.slice(-tail)}`;
}

export const LEASH_ERROR_MAP: Record<number, { code: string; label: string; detail: string }> = {
  0: {
    code: "OK",
    label: "Approved",
    detail: "Passed all on-chain Soroban policy checks and settled to merchant.",
  },
  1: { code: "NotFound", label: "Policy Not Found", detail: "No policy exists for this ID." },
  2: { code: "Unauthorized", label: "Unauthorized", detail: "Signer is not the policy owner or delegated agent." },
  3: {
    code: "VaultFrozen",
    label: "Vault Frozen (Kill Switch)",
    detail: "Owner activated the on-chain kill switch. All agent payments are halted.",
  },
  4: {
    code: "SessionExpired",
    label: "Session Expired",
    detail: "Agent session TTL expired on-chain. Owner must renew limits.",
  },
  5: {
    code: "MerchantNotApproved",
    label: "Unapproved Merchant",
    detail: "Destination address is not on the policy merchant allowlist.",
  },
  6: {
    code: "PerTxCapExceeded",
    label: "Per-Call Cap Exceeded",
    detail: "Requested x402 payment exceeds the per-transaction cap.",
  },
  7: {
    code: "DailyBudgetExceeded",
    label: "24h Budget Exceeded",
    detail: "Payment would exceed the rolling 24-hour spending window.",
  },
  8: {
    code: "InsufficientBalance",
    label: "Insufficient Vault Balance",
    detail: "Vault balance is lower than the requested x402 charge.",
  },
  9: { code: "InvalidConfig", label: "Invalid Policy Config", detail: "Policy limits are invalid." },
  10: { code: "ZeroAmount", label: "Zero Amount", detail: "Payment amount must be positive." },
  11: {
    code: "DuplicateRequest",
    label: "Replay Blocked",
    detail: "This x402 request hash was already paid once. Double-charge prevented.",
  },
};

export function decodeRejectCode(code: number) {
  return (
    LEASH_ERROR_MAP[code] || {
      code: `Error_${code}`,
      label: `Policy Rejected (#${code})`,
      detail: "Blocked by Soroban LeashVault policy contract.",
    }
  );
}
