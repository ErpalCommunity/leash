import crypto from "crypto";
import { NextResponse } from "next/server";
import { LEASH_CONTRACT_ID, STELLAR_NETWORK, XLM_SAC_ID } from "./config";
import { verifyTxOnTestnet } from "./soroban";

export interface X402Challenge {
  x402Version: 1;
  scheme: "soroban-leash";
  network: "stellar-testnet";
  contractId: string;
  asset: string;
  merchant: string;
  maxAmountRequired: string;
  resource: string;
  description: string;
  requestHash: string;
  expiresAt: number;
}

export interface X402PaymentHeader {
  x402Version: 1;
  scheme: "soroban-leash";
  network: "stellar-testnet";
  txHash: string;
  policyId: number;
  requestHash: string;
}

export function createRequestHash(seed: string): string {
  return crypto.createHash("sha256").update(seed).digest("hex");
}

export function build402Response(params: {
  merchant: string;
  amountStroops: string;
  resource: string;
  description: string;
  requestHash?: string;
}): NextResponse {
  const challenge: X402Challenge = {
    x402Version: 1,
    scheme: "soroban-leash",
    network: `stellar-${STELLAR_NETWORK}`,
    contractId: LEASH_CONTRACT_ID,
    asset: XLM_SAC_ID,
    merchant: params.merchant,
    maxAmountRequired: params.amountStroops,
    resource: params.resource,
    description: params.description,
    requestHash:
      params.requestHash ||
      createRequestHash(`${params.resource}:${Date.now()}:${Math.random()}`),
    expiresAt: Math.floor(Date.now() / 1000) + 300,
  };

  const encoded = Buffer.from(JSON.stringify(challenge)).toString("base64");
  return NextResponse.json(
    {
      error: "Payment Required",
      protocol: "x402",
      accepts: [challenge],
    },
    {
      status: 402,
      headers: {
        "X-PAYMENT-REQUIRED": encoded,
        "Cache-Control": "no-store",
      },
    }
  );
}

export async function verifyIncomingX402Payment(
  paymentHeader: string | null,
  expectedMerchant: string,
  expectedAmountStroops: string
) {
  if (!paymentHeader) return { ok: false as const, reason: "Missing X-PAYMENT header" };
  try {
    const decoded = JSON.parse(
      Buffer.from(paymentHeader, "base64").toString("utf8")
    ) as X402PaymentHeader;
    if (!decoded.txHash) {
      return { ok: false as const, reason: "Missing txHash in X-PAYMENT header" };
    }
    const verified = await verifyTxOnTestnet(decoded.txHash);
    if (!verified.verified || !verified.record) {
      return {
        ok: false as const,
        reason: verified.error || "On-chain payment was not approved by LeashVault",
      };
    }
    if (verified.record.merchant !== expectedMerchant) {
      return { ok: false as const, reason: "Merchant address mismatch on-chain" };
    }
    if (BigInt(verified.record.amount) < BigInt(expectedAmountStroops)) {
      return { ok: false as const, reason: "Settled amount is below x402 price" };
    }
    return {
      ok: true as const,
      txHash: decoded.txHash,
      ledger: verified.ledger,
      record: verified.record,
    };
  } catch (err) {
    return {
      ok: false as const,
      reason: err instanceof Error ? err.message : "Invalid X-PAYMENT header",
    };
  }
}
