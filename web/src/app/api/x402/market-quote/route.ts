import { NextRequest, NextResponse } from "next/server";
import { APPROVED_MERCHANT_ADDRESS } from "@/lib/config";
import { build402Response, verifyIncomingX402Payment } from "@/lib/x402";

export const dynamic = "force-dynamic";

const PRICE_STROOPS = "2500000"; // 0.25 XLM

export async function GET(req: NextRequest) {
  const paymentHeader = req.headers.get("x-payment");
  if (!paymentHeader) {
    return build402Response({
      merchant: APPROVED_MERCHANT_ADDRESS,
      amountStroops: PRICE_STROOPS,
      resource: "/api/x402/market-quote",
      description: "Live Stellar XLM/USDC & Soroban liquidity quote (0.25 XLM)",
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
      resource: "/api/x402/market-quote",
      settled: true,
      txHash: verification.txHash,
      ledger: verification.ledger,
      data: {
        pair: "XLM/USDC",
        oracle: "Reflector + Stellar SDEX",
        spotPrice: 0.3418,
        spreadBps: 4.2,
        liquidityDepthUsd: 4_820_000,
        timestamp: new Date().toISOString(),
      },
    },
    {
      status: 200,
      headers: {
        "X-PAYMENT-RESPONSE": Buffer.from(
          JSON.stringify({
            txHash: verification.txHash,
            ledger: verification.ledger,
            settledStroops: PRICE_STROOPS,
          })
        ).toString("base64"),
      },
    }
  );
}
