import { NextRequest, NextResponse } from "next/server";
import { DEMO_POLICY_ID } from "@/lib/config";
import { submitOwnerFreeze } from "@/lib/soroban";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const ownerSecret = process.env.LEASH_OWNER_SECRET;
  if (!ownerSecret) {
    return NextResponse.json(
      { ok: false, error: "LEASH_OWNER_SECRET is not configured on server" },
      { status: 500 }
    );
  }

  let body: { frozen?: boolean } = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const frozen = Boolean(body.frozen);
  try {
    const res = await submitOwnerFreeze({
      ownerSecret,
      policyId: DEMO_POLICY_ID,
      frozen,
    });
    return NextResponse.json({
      ok: true,
      frozen,
      txHash: res.txHash,
      ledger: res.ledger,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Failed to toggle freeze on-chain",
      },
      { status: 500 }
    );
  }
}
