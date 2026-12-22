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

  // Alternate between a normal approved x402 quote call and an occasional blocked rogue test
  const hour = new Date().getUTCHours();
  const isRogueTest = hour % 12 === 0;

  const endpoint = isRogueTest
    ? "/api/x402/rogue-upsell?mode=overcap"
    : "/api/x402/market-quote";
  const amountStroops = isRogueTest ? 250_000_000n : 2_500_000n;
  const merchant = isRogueTest ? APPROVED_MERCHANT_ADDRESS : APPROVED_MERCHANT_ADDRESS;
  const requestHash = createRequestHash(`cron:${Date.now()}:${endpoint}`);

  try {
    const res = await submitAuditedX402Payment({
      agentSecret,
      policyId: DEMO_POLICY_ID,
      merchant: merchant || ROGUE_MERCHANT_ADDRESS,
      amountStroops,
      requestHashHex: requestHash,
      endpoint,
    });
    rememberTxHash(res.record.id, res.txHash, isRogueTest ? "cron-rogue" : "cron-quote");
    return NextResponse.json({ ok: true, txHash: res.txHash, ledger: res.ledger, record: res.record });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Cron run failed" },
      { status: 500 }
    );
  }
}
