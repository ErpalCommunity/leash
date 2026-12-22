import { NextRequest, NextResponse } from "next/server";
import {
  Address,
  Contract,
  TransactionBuilder,
  nativeToScVal,
} from "@stellar/stellar-sdk";
import {
  LEASH_CONTRACT_ID,
  STELLAR_NETWORK_PASSPHRASE,
  XLM_SAC_ID,
  xlmToStroops,
} from "@/lib/config";
import { getRpcServer } from "@/lib/soroban";

export const dynamic = "force-dynamic";

/**
 * Builds and simulates an unsigned Soroban `create_policy` XDR transaction
 * ready for the user to sign in Freighter / Varial wallet on Stellar Testnet.
 */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      owner: string;
      agent: string;
      merchant: string;
      label: string;
      depositXlm: number;
      perTxCapXlm: number;
      dailyBudgetXlm: number;
    };

    if (!body.owner || !body.agent || !body.merchant) {
      return NextResponse.json(
        { ok: false, error: "Owner, agent, and merchant Stellar addresses are required" },
        { status: 400 }
      );
    }

    const server = getRpcServer();
    const account = await server.getAccount(body.owner);
    const contract = new Contract(LEASH_CONTRACT_ID);

    const tx = new TransactionBuilder(account, {
      fee: "100000",
      networkPassphrase: STELLAR_NETWORK_PASSPHRASE,
    })
      .addOperation(
        contract.call(
          "create_policy",
          new Address(body.owner).toScVal(),
          new Address(body.agent).toScVal(),
          new Address(XLM_SAC_ID).toScVal(),
          nativeToScVal((body.label || "Custom AI Agent").slice(0, 48), { type: "string" }),
          nativeToScVal(xlmToStroops(Number(body.depositXlm || 10)), { type: "i128" }),
          nativeToScVal(xlmToStroops(Number(body.perTxCapXlm || 1)), { type: "i128" }),
          nativeToScVal(xlmToStroops(Number(body.dailyBudgetXlm || 5)), { type: "i128" }),
          nativeToScVal([new Address(body.merchant)], { type: "vec" }),
          nativeToScVal(BigInt(0), { type: "u64" })
        )
      )
      .setTimeout(180)
      .build();

    const prepared = await server.prepareTransaction(tx);
    return NextResponse.json({
      ok: true,
      xdr: prepared.toXDR(),
      networkPassphrase: STELLAR_NETWORK_PASSPHRASE,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Failed to prepare create_policy XDR",
      },
      { status: 500 }
    );
  }
}
