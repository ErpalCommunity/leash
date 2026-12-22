import {
  Account,
  Address,
  Contract,
  Keypair,
  TransactionBuilder,
  nativeToScVal,
  rpc,
  scValToNative,
  xdr,
} from "@stellar/stellar-sdk";
import {
  LEASH_CONTRACT_ID,
  STELLAR_NETWORK_PASSPHRASE,
  STELLAR_RPC_URL,
} from "./config";

export interface PolicyView {
  id: number;
  owner: string;
  agent: string;
  token: string;
  label: string;
  balance: string;
  per_tx_cap: string;
  daily_budget: string;
  window_spent: string;
  window_start: number;
  total_spent: string;
  tx_count: number;
  blocked_count: number;
  expires_at: number;
  frozen: boolean;
  merchants: string[];
}

export interface AuditRecordView {
  id: number;
  policy_id: number;
  agent: string;
  merchant: string;
  amount: string;
  request_hash: string;
  endpoint: string;
  approved: boolean;
  reject_code: number;
  timestamp: number;
  ledger: number;
  tx_hash?: string;
}

export interface VaultStatsView {
  total_policies: number;
  total_audits: number;
  total_approved: number;
  total_blocked: number;
  total_volume_stroops: string;
  total_saved_stroops: string;
}

const READ_SOURCE_KEY = "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF";

export function getRpcServer(): rpc.Server {
  return new rpc.Server(STELLAR_RPC_URL);
}

function normalizeVal(v: unknown): unknown {
  if (typeof v === "bigint") return v.toString();
  if (v instanceof Uint8Array || Buffer.isBuffer(v)) {
    return Buffer.from(v).toString("hex");
  }
  if (Array.isArray(v)) return v.map(normalizeVal);
  if (v && typeof v === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
      out[k] = normalizeVal(val);
    }
    return out;
  }
  return v;
}

async function simulateRead<T>(method: string, args: xdr.ScVal[] = []): Promise<T> {
  if (!LEASH_CONTRACT_ID) {
    throw new Error("NEXT_PUBLIC_LEASH_CONTRACT_ID is not configured");
  }
  const server = getRpcServer();
  const contract = new Contract(LEASH_CONTRACT_ID);
  const dummyAccount = new Account(READ_SOURCE_KEY, "0");

  const tx = new TransactionBuilder(dummyAccount, {
    fee: "100",
    networkPassphrase: STELLAR_NETWORK_PASSPHRASE,
  })
    .addOperation(contract.call(method, ...args))
    .setTimeout(30)
    .build();

  const sim = await server.simulateTransaction(tx);
  if (rpc.Api.isSimulationError(sim)) {
    throw new Error(`Soroban simulation error (${method}): ${sim.error}`);
  }
  if (!sim.result) {
    throw new Error(`Soroban simulation returned empty result (${method})`);
  }
  const native = scValToNative(sim.result.retval);
  return normalizeVal(native) as T;
}

export async function fetchVaultStats(): Promise<VaultStatsView> {
  const raw = await simulateRead<Record<string, unknown>>("get_stats");
  return {
    total_policies: Number(raw.total_policies ?? 0),
    total_audits: Number(raw.total_audits ?? 0),
    total_approved: Number(raw.total_approved ?? 0),
    total_blocked: Number(raw.total_blocked ?? 0),
    total_volume_stroops: String(raw.total_volume_stroops ?? "0"),
    total_saved_stroops: String(raw.total_saved_stroops ?? "0"),
  };
}

export async function fetchPolicy(policyId: number): Promise<PolicyView> {
  const raw = await simulateRead<Record<string, unknown>>("get_policy", [
    nativeToScVal(BigInt(policyId), { type: "u64" }),
  ]);
  return {
    id: Number(raw.id),
    owner: String(raw.owner),
    agent: String(raw.agent),
    token: String(raw.token),
    label: String(raw.label),
    balance: String(raw.balance),
    per_tx_cap: String(raw.per_tx_cap),
    daily_budget: String(raw.daily_budget),
    window_spent: String(raw.window_spent),
    window_start: Number(raw.window_start),
    total_spent: String(raw.total_spent),
    tx_count: Number(raw.tx_count),
    blocked_count: Number(raw.blocked_count),
    expires_at: Number(raw.expires_at),
    frozen: Boolean(raw.frozen),
    merchants: Array.isArray(raw.merchants) ? raw.merchants.map(String) : [],
  };
}

export async function fetchRecentAudits(limit = 30): Promise<AuditRecordView[]> {
  const raw = await simulateRead<Array<Record<string, unknown>>>("get_recent_audits", [
    nativeToScVal(limit, { type: "u32" }),
  ]);
  return raw.map((r) => ({
    id: Number(r.id),
    policy_id: Number(r.policy_id),
    agent: String(r.agent),
    merchant: String(r.merchant),
    amount: String(r.amount),
    request_hash: String(r.request_hash),
    endpoint: String(r.endpoint),
    approved: Boolean(r.approved),
    reject_code: Number(r.reject_code),
    timestamp: Number(r.timestamp),
    ledger: Number(r.ledger),
  }));
}

export async function checkPolicyOnChain(
  policyId: number,
  merchant: string,
  amountStroops: bigint,
  requestHashHex: string
): Promise<number> {
  const hashBuf = Buffer.from(requestHashHex.replace(/^0x/, ""), "hex");
  const code = await simulateRead<number | string>("check_policy", [
    nativeToScVal(BigInt(policyId), { type: "u64" }),
    new Address(merchant).toScVal(),
    nativeToScVal(amountStroops, { type: "i128" }),
    nativeToScVal(hashBuf, { type: "bytes" }),
  ]);
  return Number(code);
}

async function submitSignedContractCall(
  signerSecret: string,
  method: string,
  args: xdr.ScVal[]
): Promise<{ txHash: string; ledger: number; result: unknown }> {
  if (!LEASH_CONTRACT_ID) {
    throw new Error("NEXT_PUBLIC_LEASH_CONTRACT_ID is not configured");
  }
  const server = getRpcServer();
  const keypair = Keypair.fromSecret(signerSecret.trim());
  const account = await server.getAccount(keypair.publicKey());
  const contract = new Contract(LEASH_CONTRACT_ID);

  const tx = new TransactionBuilder(account, {
    fee: "100000",
    networkPassphrase: STELLAR_NETWORK_PASSPHRASE,
  })
    .addOperation(contract.call(method, ...args))
    .setTimeout(60)
    .build();

  const prepared = await server.prepareTransaction(tx);
  prepared.sign(keypair);

  const sent = await server.sendTransaction(prepared);
  if (sent.status === "ERROR") {
    throw new Error(`Transaction rejected by RPC: ${JSON.stringify(sent.errorResult)}`);
  }

  for (let i = 0; i < 25; i++) {
    await new Promise((r) => setTimeout(r, 1200));
    const status = await server.getTransaction(sent.hash);
    if (status.status === "SUCCESS") {
      const retval = status.returnValue ? normalizeVal(scValToNative(status.returnValue)) : null;
      return {
        txHash: sent.hash,
        ledger: status.ledger,
        result: retval,
      };
    }
    if (status.status === "FAILED") {
      throw new Error(`Transaction failed on Stellar Testnet (${sent.hash})`);
    }
  }
  throw new Error(`Timed out waiting for Stellar Testnet confirmation (${sent.hash})`);
}

export async function submitAuditedX402Payment(params: {
  agentSecret: string;
  policyId: number;
  merchant: string;
  amountStroops: bigint;
  requestHashHex: string;
  endpoint: string;
}): Promise<{ txHash: string; ledger: number; record: AuditRecordView }> {
  const hashBuf = Buffer.from(params.requestHashHex.replace(/^0x/, ""), "hex");
  const { txHash, ledger, result } = await submitSignedContractCall(
    params.agentSecret,
    "pay_x402_audited",
    [
      nativeToScVal(BigInt(params.policyId), { type: "u64" }),
      new Address(params.merchant).toScVal(),
      nativeToScVal(params.amountStroops, { type: "i128" }),
      nativeToScVal(hashBuf, { type: "bytes" }),
      nativeToScVal(params.endpoint, { type: "string" }),
    ]
  );

  const r = (result || {}) as Record<string, unknown>;
  return {
    txHash,
    ledger,
    record: {
      id: Number(r.id ?? 0),
      policy_id: Number(r.policy_id ?? params.policyId),
      agent: String(r.agent ?? ""),
      merchant: String(r.merchant ?? params.merchant),
      amount: String(r.amount ?? params.amountStroops.toString()),
      request_hash: String(r.request_hash ?? params.requestHashHex),
      endpoint: String(r.endpoint ?? params.endpoint),
      approved: Boolean(r.approved),
      reject_code: Number(r.reject_code ?? 0),
      timestamp: Number(r.timestamp ?? Math.floor(Date.now() / 1000)),
      ledger: Number(r.ledger ?? ledger),
      tx_hash: txHash,
    },
  };
}

export async function submitOwnerFreeze(params: {
  ownerSecret: string;
  policyId: number;
  frozen: boolean;
}): Promise<{ txHash: string; ledger: number }> {
  const { txHash, ledger } = await submitSignedContractCall(
    params.ownerSecret,
    "set_frozen",
    [
      new Address(Keypair.fromSecret(params.ownerSecret).publicKey()).toScVal(),
      nativeToScVal(BigInt(params.policyId), { type: "u64" }),
      nativeToScVal(params.frozen, { type: "bool" }),
    ]
  );
  return { txHash, ledger };
}

export async function verifyTxOnTestnet(txHash: string): Promise<{
  verified: boolean;
  ledger?: number;
  record?: AuditRecordView;
  error?: string;
}> {
  try {
    const server = getRpcServer();
    const res = await server.getTransaction(txHash);
    if (res.status !== "SUCCESS") {
      return { verified: false, error: `Transaction status is ${res.status}` };
    }
    const retval = res.returnValue
      ? (normalizeVal(scValToNative(res.returnValue)) as Record<string, unknown>)
      : null;
    if (!retval) {
      return { verified: false, error: "Transaction has no contract return value" };
    }
    return {
      verified: Boolean(retval.approved),
      ledger: res.ledger,
      record: {
        id: Number(retval.id ?? 0),
        policy_id: Number(retval.policy_id ?? 0),
        agent: String(retval.agent ?? ""),
        merchant: String(retval.merchant ?? ""),
        amount: String(retval.amount ?? "0"),
        request_hash: String(retval.request_hash ?? ""),
        endpoint: String(retval.endpoint ?? ""),
        approved: Boolean(retval.approved),
        reject_code: Number(retval.reject_code ?? 0),
        timestamp: Number(retval.timestamp ?? 0),
        ledger: Number(retval.ledger ?? res.ledger),
        tx_hash: txHash,
      },
    };
  } catch (err) {
    return { verified: false, error: err instanceof Error ? err.message : String(err) };
  }
}
