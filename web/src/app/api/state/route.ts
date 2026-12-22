import { NextResponse } from "next/server";
import {
  APPROVED_MERCHANT_ADDRESS,
  DEMO_AGENT_ADDRESS,
  DEMO_OWNER_ADDRESS,
  DEMO_POLICY_ID,
  LEASH_CONTRACT_ID,
  ROGUE_MERCHANT_ADDRESS,
  XLM_SAC_ID,
} from "@/lib/config";
import { fetchPolicy, fetchRecentAudits, fetchVaultStats } from "@/lib/soroban";
import { getTxHashMap } from "@/lib/tx-store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [stats, policy, audits] = await Promise.all([
      fetchVaultStats(),
      fetchPolicy(DEMO_POLICY_ID).catch(() => null),
      fetchRecentAudits(30),
    ]);

    const txMap = getTxHashMap();
    const enrichedAudits = audits.map((a) => ({
      ...a,
      tx_hash: txMap[a.id] || a.tx_hash,
    }));

    return NextResponse.json({
      ok: true,
      network: "stellar-testnet",
      contractId: LEASH_CONTRACT_ID,
      xlmSacId: XLM_SAC_ID,
      demoPolicyId: DEMO_POLICY_ID,
      addresses: {
        owner: DEMO_OWNER_ADDRESS,
        agent: DEMO_AGENT_ADDRESS,
        approvedMerchant: APPROVED_MERCHANT_ADDRESS,
        rogueMerchant: ROGUE_MERCHANT_ADDRESS,
      },
      stats,
      policy,
      audits: enrichedAudits,
      fetchedAt: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Failed to query Stellar Testnet",
      },
      { status: 500 }
    );
  }
}
