use soroban_sdk::{contracttype, Address, BytesN, String, Vec};

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Policy {
    pub id: u64,
    pub owner: Address,
    pub agent: Address,
    pub token: Address,
    pub label: String,
    pub balance: i128,
    pub per_tx_cap: i128,
    pub daily_budget: i128,
    pub window_spent: i128,
    pub window_start: u64,
    pub total_spent: i128,
    pub tx_count: u32,
    pub blocked_count: u32,
    pub expires_at: u64,
    pub frozen: bool,
    pub merchants: Vec<Address>,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct AuditRecord {
    pub id: u64,
    pub policy_id: u64,
    pub agent: Address,
    pub merchant: Address,
    pub amount: i128,
    pub request_hash: BytesN<32>,
    pub endpoint: String,
    pub approved: bool,
    pub reject_code: u32,
    pub timestamp: u64,
    pub ledger: u32,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct VaultStats {
    pub total_policies: u64,
    pub total_audits: u64,
    pub total_approved: u64,
    pub total_blocked: u64,
    pub total_volume_stroops: i128,
    pub total_saved_stroops: i128,
}

#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    PolicyCount,
    AuditCount,
    Stats,
    Policy(u64),
    Audit(u64),
    UsedRequest(u64, BytesN<32>),
}
