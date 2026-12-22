import { NextRequest, NextResponse } from "next/server";
import { TransactionBuilder } from "@stellar/stellar-sdk";
import { STELLAR_NETWORK_PASSPHRASE } from "@/lib/config";
import { getRpcServer } from "@/lib/soroban";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const { signedXdr } = (await req.json()) as { signedXdr?: string };
    if (!signedXdr) {
      return NextResponse.json({ ok: false, error: "signedXdr is required" }, { status: 400 });
    }
    const server = getRpcServer();
    const tx = TransactionBuilder.fromXDR(signedXdr, STELLAR_NETWORK_PASSPHRASE);
    const sent = await server.sendTransaction(tx);
    if (sent.status === "ERROR") {
      return NextResponse.json(
        { ok: false, error: `RPC rejected tx: ${JSON.stringify(sent.errorResult)}` },
        { status: 400 }
      );
    }

    for (let i = 0; i < 20; i++) {
      await new Promise((r) => setTimeout(r, 1200));
      const st = await server.getTransaction(sent.hash);
      if (st.status === "SUCCESS") {
        return NextResponse.json({ ok: true, txHash: sent.hash, ledger: st.ledger });
      }
      if (st.status === "FAILED") {
        return NextResponse.json({ ok: false, error: "Transaction failed on-chain", txHash: sent.hash }, { status: 400 });
      }
    }
    return NextResponse.json({ ok: true, txHash: sent.hash, pending: true });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to submit signed XDR" },
      { status: 500 }
    );
  }
}
