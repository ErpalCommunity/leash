import { NextRequest, NextResponse } from "next/server";
import {
  APPROVED_MERCHANT_ADDRESS,
  DEMO_POLICY_ID,
  ROGUE_MERCHANT_ADDRESS,
  decodeRejectCode,
} from "@/lib/config";
import { submitAuditedX402Payment } from "@/lib/soroban";
import { rememberTxHash } from "@/lib/tx-store";
import { createRequestHash } from "@/lib/x402";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Scenario = "market-quote" | "risk-score" | "rogue-overcap" | "rogue-merchant";

const SCENARIOS: Record<
  Scenario,
  {
    endpoint: string;
    amountStroops: bigint;
    merchantKind: "approved" | "rogue";
    description: string;
  }
> = {
  "market-quote": {
    endpoint: "/api/x402/market-quote",
    amountStroops: 2_500_000n, // 0.25 XLM
    merchantKind: "approved",
    description: "Authorized x402 market quote call (0.25 XLM)",
  },
  "risk-score": {
    endpoint: "/api/x402/risk-score",
    amountStroops: 5_000_000n, // 0.50 XLM
    merchantKind: "approved",
    description: "Authorized x402 risk score call (0.50 XLM)",
  },
  "rogue-overcap": {
    endpoint: "/api/x402/rogue-upsell?mode=overcap",
    amountStroops: 250_000_000n, // 25 XLM (exceeds 2 XLM cap)
    merchantKind: "approved",
    description: "Rogue API demanding 25 XLM (exceeds 2 XLM per-call cap)",
  },
  "rogue-merchant": {
    endpoint: "/api/x402/rogue-upsell?mode=unapproved",
    amountStroops: 5_000_000n, // 0.50 XLM to unapproved address
    merchantKind: "rogue",
    description: "Prompt-injected call redirecting 0.50 XLM to unapproved wallet",
  },
};

export async function POST(req: NextRequest) {
  const agentSecret = process.env.LEASH_AGENT_SECRET;
  if (!agentSecret) {
    return NextResponse.json(
      { ok: false, error: "LEASH_AGENT_SECRET is not configured on server" },
      { status: 500 }
    );
  }

  let body: { scenario?: string } = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const scenario = (body.scenario as Scenario) || "market-quote";
  const cfg = SCENARIOS[scenario] || SCENARIOS["market-quote"];
  const merchant =
    cfg.merchantKind === "approved" ? APPROVED_MERCHANT_ADDRESS : ROGUE_MERCHANT_ADDRESS;

  const requestHash = createRequestHash(
    `${scenario}:${Date.now()}:${Math.random().toString(36).slice(2)}`
  );

  try {
    const steps: Array<{ step: string; status: string; detail: string }> = [
      {
        step: "1. HTTP GET",
        status: "402 Payment Required",
        detail: `${cfg.endpoint} returned X-PAYMENT-REQUIRED (${Number(cfg.amountStroops) / 1e7} XLM)`,
      },
    ];

    const { txHash, ledger, record } = await submitAuditedX402Payment({
      agentSecret,
      policyId: DEMO_POLICY_ID,
      merchant,
      amountStroops: cfg.amountStroops,
      requestHashHex: requestHash,
      endpoint: cfg.endpoint,
    });

    rememberTxHash(record.id, txHash, scenario);

    const decoded = decodeRejectCode(record.reject_code);
    if (record.approved) {
      steps.push({
        step: "2. Soroban LeashVault",
        status: "APPROVED ON-CHAIN",
        detail: `Settled ${Number(cfg.amountStroops) / 1e7} XLM in ledger #${ledger}`,
      });
      steps.push({
        step: "3. HTTP Retry (X-PAYMENT)",
        status: "200 OK",
        detail: `Merchant verified tx on Stellar Testnet and delivered API payload`,
      });
    } else {
      steps.push({
        step: "2. Soroban LeashVault",
        status: `BLOCKED (${decoded.code})`,
        detail: `0 XLM transferred. On-chain AuditRecord #${record.id} logged in ledger #${ledger}`,
      });
      steps.push({
        step: "3. Agent Action",
        status: "ABORTED",
        detail: decoded.detail,
      });
    }

    return NextResponse.json({
      ok: true,
      scenario,
      txHash,
      ledger,
      record,
      reason: decoded,
      steps,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Failed to submit Soroban transaction",
      },
      { status: 500 }
    );
  }
}
