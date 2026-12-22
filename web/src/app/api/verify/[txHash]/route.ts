import { NextRequest, NextResponse } from "next/server";
import { decodeRejectCode } from "@/lib/config";
import { verifyTxOnTestnet } from "@/lib/soroban";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ txHash: string }> }
) {
  const { txHash } = await context.params;
  const clean = (txHash || "").trim();
  if (!/^[a-fA-F0-9]{64}$/.test(clean)) {
    return NextResponse.json(
      { ok: false, error: "Invalid Stellar transaction hash (expected 64 hex chars)" },
      { status: 400 }
    );
  }

  const res = await verifyTxOnTestnet(clean);
  if (!res.record) {
    return NextResponse.json(
      { ok: false, error: res.error || "Transaction not found or not a LeashVault call" },
      { status: 404 }
    );
  }

  return NextResponse.json({
    ok: true,
    txHash: clean,
    ledger: res.ledger,
    record: res.record,
    reason: decodeRejectCode(res.record.reject_code),
  });
}
