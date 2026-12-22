import { NextRequest, NextResponse } from "next/server";
import { APPROVED_MERCHANT_ADDRESS } from "@/lib/config";
import { build402Response, verifyIncomingX402Payment } from "@/lib/x402";

export const dynamic = "force-dynamic";

const PRICE_STROOPS = "5000000"; // 0.50 XLM

export async function GET(req: NextRequest) {
  const paymentHeader = req.headers.get("x-payment");
  if (!paymentHeader) {
    return build402Response({
      merchant: APPROVED_MERCHANT_ADDRESS,
      amountStroops: PRICE_STROOPS,
      resource: "/api/x402/risk-score",
      description: "On-chain Soroban contract risk & collateral audit feed (0.50 XLM)",
    });
  }

  const verification = await verifyIncomingX402Payment(
    paymentHeader,
    APPROVED_MERCHANT_ADDRESS,
    PRICE_STROOPS
  );
  if (!verification.ok) {
    return NextResponse.json(
      { error: "x402 Payment Verification Failed", reason: verification.reason },
      { status: 402 }
    );
  }

  return NextResponse.json(
    {
      resource: "/api/x402/risk-score",
      settled: true,
      txHash: verification.txHash,
      ledger: verification.ledger,
      data: {
        protocol: "Blend v2.1 Pool",
        riskGrade: "A-",
        utilizationPct: 68.4,
        oracleDriftBps: 1.8,
        status: "HEALTHY",
        timestamp: new Date().toISOString(),
      },
    },
    { status: 200 }
  );
}
