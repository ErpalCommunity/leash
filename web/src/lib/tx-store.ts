import fs from "fs";
import path from "path";

export interface TxLinkEntry {
  auditId: number;
  txHash: string;
  scenario?: string;
}

const DATA_FILE = path.join(process.cwd(), "src", "data", "tx-links.json");
const memMap = new Map<number, TxLinkEntry>();

function loadSeeded(): Record<string, TxLinkEntry> {
  try {
    if (fs.existsSync(DATA_FILE)) {
      return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
    }
  } catch {
    // ignore read error on serverless
  }
  return {};
}

export function getTxHashMap(): Record<number, string> {
  const seeded = loadSeeded();
  const out: Record<number, string> = {};
  for (const [k, v] of Object.entries(seeded)) {
    out[Number(k)] = v.txHash;
  }
  for (const [k, v] of memMap.entries()) {
    out[k] = v.txHash;
  }
  return out;
}

export function rememberTxHash(auditId: number, txHash: string, scenario?: string) {
  if (!auditId || !txHash) return;
  const entry: TxLinkEntry = { auditId, txHash, scenario };
  memMap.set(auditId, entry);
  try {
    const dir = path.dirname(DATA_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const current = loadSeeded();
    current[String(auditId)] = entry;
    fs.writeFileSync(DATA_FILE, JSON.stringify(current, null, 2));
  } catch {
    // Read-only filesystem on Vercel serverless: in-memory map still works
  }
}
