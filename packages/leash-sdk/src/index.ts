import crypto from "node:crypto";
import {
  Account,
  Address,
  Contract,
  Keypair,
  TransactionBuilder,
  nativeToScVal,
  rpc,
  scValToNative,
} from "@stellar/stellar-sdk";

export interface X402Challenge {
  x402Version: 1;
  scheme: "soroban-leash";
  network: string;
  contractId: string;
  asset: string;
  merchant: string;
  maxAmountRequired: string;
  resource: string;
  description: string;
  requestHash: string;
  expiresAt: number;
}

export interface LeashAuditOutcome {
  id: number;
  policyId: number;
  approved: boolean;
  rejectCode: number;
  rejectReason: string;
  txHash: string;
  ledger: number;
  amountStroops: string;
}

export interface LeashClientOptions {
  /** Soroban RPC endpoint (defaults to Stellar Testnet) */
  rpcUrl?: string;
  /** Stellar network passphrase (defaults to Testnet passphrase) */
  networkPassphrase?: string;
  /** Deployed LeashVault contract ID */
  contractId: string;
  /** Numeric policy ID inside LeashVault */
  policyId: number;
  /** Delegated agent secret key (S...) — never the owner treasury key */
  agentSecret: string;
  /** Optional hook fired whenever an x402 payment is settled or blocked on-chain */
  onAudit?: (outcome: LeashAuditOutcome) => void;
}

export const LEASH_ERROR_CODES: Record<number, string> = {
  0: "OK",
  1: "NotFound",
  2: "Unauthorized",
  3: "VaultFrozen",
  4: "SessionExpired",
  5: "MerchantNotApproved",
  6: "PerTxCapExceeded",
  7: "DailyBudgetExceeded",
  8: "InsufficientBalance",
  9: "InvalidConfig",
  10: "ZeroAmount",
  11: "DuplicateRequest",
};

const READ_SOURCE = "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF";

export function decodeX402Challenge(headerValue: string): X402Challenge {
  const raw = Buffer.from(headerValue, "base64").toString("utf8");
  return JSON.parse(raw) as X402Challenge;
}

export function sha256Hex(input: string): string {
  return crypto.createHash("sha256").update(input).digest("hex");
}

/**
 * Read-only Soroban simulation of `check_policy` before spending gas.
 * Returns `0` if allowed, or the exact deterministic `LeashError` code (`1..11`).
 */
export async function preflightPolicyCheck(params: {
  rpcUrl?: string;
  networkPassphrase?: string;
  contractId: string;
  policyId: number;
  merchant: string;
  amountStroops: bigint;
  requestHashHex: string;
}): Promise<{ code: number; reason: string; allowed: boolean }> {
  const server = new rpc.Server(params.rpcUrl || "https://soroban-testnet.stellar.org");
  const contract = new Contract(params.contractId);
  const dummy = new Account(READ_SOURCE, "0");

  const tx = new TransactionBuilder(dummy, {
    fee: "100",
    networkPassphrase: params.networkPassphrase || "Test SDF Network ; September 2015",
  })
    .addOperation(
      contract.call(
        "check_policy",
        nativeToScVal(BigInt(params.policyId), { type: "u64" }),
        new Address(params.merchant).toScVal(),
        nativeToScVal(params.amountStroops, { type: "i128" }),
        nativeToScVal(Buffer.from(params.requestHashHex.replace(/^0x/, ""), "hex"), {
          type: "bytes",
        })
      )
    )
    .setTimeout(30)
    .build();

  const sim = await server.simulateTransaction(tx);
  if (rpc.Api.isSimulationError(sim) || !sim.result) {
    throw new Error("Soroban check_policy simulation failed");
  }
  const code = Number(scValToNative(sim.result.retval));
  return {
    code,
    reason: LEASH_ERROR_CODES[code] || `Error_${code}`,
    allowed: code === 0,
  };
}

/**
 * Wraps standard `fetch()` so any autonomous AI agent automatically negotiates
 * `HTTP 402 Payment Required` challenges through its bounded Soroban `LeashVault` policy.
 */
export function createLeashFetch(opts: LeashClientOptions): typeof fetch {
  const rpcUrl = opts.rpcUrl || "https://soroban-testnet.stellar.org";
  const passphrase = opts.networkPassphrase || "Test SDF Network ; September 2015";

  return async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const first = await fetch(input, init);
    if (first.status !== 402) return first;

    const challengeHeader = first.headers.get("x-payment-required");
    if (!challengeHeader) return first;

    const challenge = decodeX402Challenge(challengeHeader);
    const requestHash =
      challenge.requestHash || sha256Hex(`${challenge.resource}:${Date.now()}`);

    const server = new rpc.Server(rpcUrl);
    const keypair = Keypair.fromSecret(opts.agentSecret.trim());
    const account = await server.getAccount(keypair.publicKey());
    const contract = new Contract(opts.contractId);

    const tx = new TransactionBuilder(account, {
      fee: "100000",
      networkPassphrase: passphrase,
    })
      .addOperation(
        contract.call(
          "pay_x402_audited",
          nativeToScVal(BigInt(opts.policyId), { type: "u64" }),
          new Address(challenge.merchant).toScVal(),
          nativeToScVal(BigInt(challenge.maxAmountRequired), { type: "i128" }),
          nativeToScVal(Buffer.from(requestHash.replace(/^0x/, ""), "hex"), {
            type: "bytes",
          }),
          nativeToScVal(challenge.resource, { type: "string" })
        )
      )
      .setTimeout(60)
      .build();

    const prepared = await server.prepareTransaction(tx);
    prepared.sign(keypair);
    const sent = await server.sendTransaction(prepared);
    if (sent.status === "ERROR") {
      throw new Error(`Leash Soroban RPC error: ${JSON.stringify(sent.errorResult)}`);
    }

    let ledger = 0;
    let retval: Record<string, unknown> | null = null;
    for (let i = 0; i < 25; i++) {
      await new Promise((r) => setTimeout(r, 1200));
      const st = await server.getTransaction(sent.hash);
      if (st.status === "SUCCESS") {
        ledger = st.ledger;
        retval = st.returnValue
          ? (scValToNative(st.returnValue) as Record<string, unknown>)
          : null;
        break;
      }
      if (st.status === "FAILED") {
        throw new Error(`Leash Soroban tx failed (${sent.hash})`);
      }
    }

    const approved = Boolean(retval?.approved);
    const rejectCode = Number(retval?.reject_code ?? 0);
    const outcome: LeashAuditOutcome = {
      id: Number(retval?.id ?? 0),
      policyId: opts.policyId,
      approved,
      rejectCode,
      rejectReason: LEASH_ERROR_CODES[rejectCode] || `Error_${rejectCode}`,
      txHash: sent.hash,
      ledger,
      amountStroops: challenge.maxAmountRequired,
    };
    opts.onAudit?.(outcome);

    if (!approved) {
      throw new Error(
        `Leash firewall blocked x402 payment (${outcome.rejectReason}) — 0 XLM sent. Audit tx: ${sent.hash}`
      );
    }

    const paymentHeader = Buffer.from(
      JSON.stringify({
        x402Version: 1,
        scheme: "soroban-leash",
        network: challenge.network,
        txHash: sent.hash,
        policyId: opts.policyId,
        requestHash,
      })
    ).toString("base64");

    const nextHeaders = new Headers(init?.headers);
    nextHeaders.set("X-PAYMENT", paymentHeader);
    return fetch(input, { ...init, headers: nextHeaders });
  };
}
