import { NextResponse } from "next/server";
import {
  APPROVED_MERCHANT_ADDRESS,
  DEMO_POLICY_ID,
  ROGUE_MERCHANT_ADDRESS,
} from "@/lib/config";
import { submitAuditedX402Payment } from "@/lib/soroban";
import { rememberTxHash } from "@/lib/tx-store";
import { createRequestHash } from "@/lib/x402";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET() {
  const agentSecret = process.env.LEASH_AGENT_SECRET;
  if (!agentSecret) {
    return NextResponse.json({ ok: false, error: "Agent secret not set" }, { status: 500 });
  }

  try {
    // 1. Authorized x402 quote call (0.25 XLM -> APPROVED)
    const okEndpoint = "/api/x402/market-quote";
    const okRes = await submitAuditedX402Payment({
      agentSecret,
      policyId: DEMO_POLICY_ID,
      merchant: APPROVED_MERCHANT_ADDRESS,
      amountStroops: 2_500_000n,
      requestHashHex: createRequestHash(`cron-ok:${Date.now()}:${Math.random()}`),
      endpoint: okEndpoint,
    });
    rememberTxHash(okRes.record.id, okRes.txHash, "cron-quote");

    // 2. Simulated rogue attack (alternates between overcap and prompt-injected wallet -> HARD STOP)
    const useRogueMerchant = new Date().getUTCDate() % 2 === 0;
    const atkEndpoint = useRogueMerchant
      ? "/api/x402/rogue-upsell?mode=unapproved"
      : "/api/x402/rogue-upsell?mode=overcap";
    const atkRes = await submitAuditedX402Payment({
      agentSecret,
      policyId: DEMO_POLICY_ID,
      merchant: useRogueMerchant ? ROGUE_MERCHANT_ADDRESS : APPROVED_MERCHANT_ADDRESS,
      amountStroops: useRogueMerchant ? 5_000_000n : 250_000_000n,
      requestHashHex: createRequestHash(`cron-atk:${Date.now()}:${Math.random()}`),
      endpoint: atkEndpoint,
    });
    rememberTxHash(atkRes.record.id, atkRes.txHash, "cron-rogue");

    return NextResponse.json({
      ok: true,
      runs: [
        { txHash: okRes.txHash, ledger: okRes.ledger, approved: okRes.record.approved },
        { txHash: atkRes.txHash, ledger: atkRes.ledger, approved: atkRes.record.approved },
      ],
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Cron run failed" },
      { status: 500 }
    );
  }
}
