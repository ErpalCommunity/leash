#![no_std]
#![allow(deprecated)]

mod error;
mod types;

#[cfg(test)]
mod test;

pub use error::LeashError;
pub use types::{AuditRecord, DataKey, Policy, VaultStats};

use soroban_sdk::{
    contract, contractimpl, symbol_short, token, Address, BytesN, Env, String, Vec,
};

const WINDOW_SECONDS: u64 = 86_400; // 24 hours
const INSTANCE_TTL_THRESHOLD: u32 = 50_000;
const INSTANCE_TTL_EXTEND: u32 = 500_000;
const PERSISTENT_TTL_THRESHOLD: u32 = 50_000;
const PERSISTENT_TTL_EXTEND: u32 = 500_000;

#[contract]
pub struct LeashVault;

#[contractimpl]
impl LeashVault {
    /// Create a new on-chain spending policy vault for an autonomous AI agent.
    /// The owner funds the vault up front with any Stellar Asset Contract token (e.g., XLM SAC or USDC).
    #[allow(clippy::too_many_arguments)]
    pub fn create_policy(
        env: Env,
        owner: Address,
        agent: Address,
        token: Address,
        label: String,
        deposit: i128,
        per_tx_cap: i128,
        daily_budget: i128,
        merchants: Vec<Address>,
        expires_at: u64,
    ) -> Result<u64, LeashError> {
        owner.require_auth();

        if per_tx_cap <= 0 || daily_budget <= 0 || per_tx_cap > daily_budget {
            return Err(LeashError::InvalidConfig);
        }
        if deposit < 0 {
            return Err(LeashError::InvalidConfig);
        }
        let now = env.ledger().timestamp();
        if expires_at != 0 && expires_at <= now {
            return Err(LeashError::SessionExpired);
        }

        if deposit > 0 {
            let token_client = token::Client::new(&env, &token);
            token_client.transfer(&owner, &env.current_contract_address(), &deposit);
        }

        let id = Self::next_policy_id(&env);
        let policy = Policy {
            id,
            owner: owner.clone(),
            agent: agent.clone(),
            token: token.clone(),
            label,
            balance: deposit,
            per_tx_cap,
            daily_budget,
            window_spent: 0,
            window_start: now,
            total_spent: 0,
            tx_count: 0,
            blocked_count: 0,
            expires_at,
            frozen: false,
            merchants,
        };

        Self::save_policy(&env, &policy);

        let mut stats = Self::get_stats(env.clone());
        stats.total_policies += 1;
        Self::save_stats(&env, &stats);

        env.events().publish(
            (symbol_short!("created"), id),
            (owner, agent, token, deposit, per_tx_cap, daily_budget),
        );

        Ok(id)
    }

    /// Top up an existing policy vault balance.
    pub fn fund_policy(
        env: Env,
        owner: Address,
        policy_id: u64,
        amount: i128,
    ) -> Result<i128, LeashError> {
        owner.require_auth();
        if amount <= 0 {
            return Err(LeashError::ZeroAmount);
        }

        let mut policy = Self::load_policy(&env, policy_id)?;
        if policy.owner != owner {
            return Err(LeashError::Unauthorized);
        }

        let token_client = token::Client::new(&env, &policy.token);
        token_client.transfer(&owner, &env.current_contract_address(), &amount);

        policy.balance = policy
            .balance
            .checked_add(amount)
            .ok_or(LeashError::InvalidConfig)?;
        Self::save_policy(&env, &policy);

        env.events()
            .publish((symbol_short!("funded"), policy_id), (owner, amount, policy.balance));

        Ok(policy.balance)
    }

    /// Withdraw unspent funds back to the vault owner at any time.
    pub fn withdraw(
        env: Env,
        owner: Address,
        policy_id: u64,
        amount: i128,
    ) -> Result<i128, LeashError> {
        owner.require_auth();
        if amount <= 0 {
            return Err(LeashError::ZeroAmount);
        }

        let mut policy = Self::load_policy(&env, policy_id)?;
        if policy.owner != owner {
            return Err(LeashError::Unauthorized);
        }
        if policy.balance < amount {
            return Err(LeashError::InsufficientBalance);
        }

        policy.balance -= amount;
        Self::save_policy(&env, &policy);

        let token_client = token::Client::new(&env, &policy.token);
        token_client.transfer(&env.current_contract_address(), &owner, &amount);

        env.events()
            .publish((symbol_short!("withdraw"), policy_id), (owner, amount, policy.balance));

        Ok(policy.balance)
    }

    /// Instant on-chain kill switch: freeze or unfreeze agent spending.
    pub fn set_frozen(
        env: Env,
        owner: Address,
        policy_id: u64,
        frozen: bool,
    ) -> Result<(), LeashError> {
        owner.require_auth();
        let mut policy = Self::load_policy(&env, policy_id)?;
        if policy.owner != owner {
            return Err(LeashError::Unauthorized);
        }

        policy.frozen = frozen;
        Self::save_policy(&env, &policy);

        env.events()
            .publish((symbol_short!("frozen"), policy_id), frozen);

        Ok(())
    }

    /// Update per-tx cap, daily rolling budget, and expiry.
    pub fn update_limits(
        env: Env,
        owner: Address,
        policy_id: u64,
        per_tx_cap: i128,
        daily_budget: i128,
        expires_at: u64,
    ) -> Result<(), LeashError> {
        owner.require_auth();
        if per_tx_cap <= 0 || daily_budget <= 0 || per_tx_cap > daily_budget {
            return Err(LeashError::InvalidConfig);
        }

        let mut policy = Self::load_policy(&env, policy_id)?;
        if policy.owner != owner {
            return Err(LeashError::Unauthorized);
        }

        policy.per_tx_cap = per_tx_cap;
        policy.daily_budget = daily_budget;
        policy.expires_at = expires_at;
        Self::save_policy(&env, &policy);

        env.events().publish(
            (symbol_short!("limits"), policy_id),
            (per_tx_cap, daily_budget, expires_at),
        );

        Ok(())
    }

    /// Add or remove an approved x402 merchant address from a policy allowlist.
    pub fn set_merchant(
        env: Env,
        owner: Address,
        policy_id: u64,
        merchant: Address,
        allowed: bool,
    ) -> Result<(), LeashError> {
        owner.require_auth();
        let mut policy = Self::load_policy(&env, policy_id)?;
        if policy.owner != owner {
            return Err(LeashError::Unauthorized);
        }

        let mut next: Vec<Address> = Vec::new(&env);
        let mut found = false;
        for m in policy.merchants.iter() {
            if m == merchant {
                found = true;
                if allowed {
                    next.push_back(m);
                }
            } else {
                next.push_back(m);
            }
        }
        if allowed && !found {
            next.push_back(merchant.clone());
        }

        policy.merchants = next;
        Self::save_policy(&env, &policy);

        env.events()
            .publish((symbol_short!("merchant"), policy_id), (merchant, allowed));

        Ok(())
    }

    /// Strict x402 payment entrypoint: executes the transfer if every on-chain rule passes,
    /// or reverts atomically with the exact LeashError code.
    pub fn pay_x402(
        env: Env,
        policy_id: u64,
        merchant: Address,
        amount: i128,
        request_hash: BytesN<32>,
        endpoint: String,
    ) -> Result<AuditRecord, LeashError> {
        let mut policy = Self::load_policy(&env, policy_id)?;
        policy.agent.require_auth();

        let now = env.ledger().timestamp();
        Self::roll_window(&mut policy, now);

        if let Err(err) = Self::validate_payment(&env, &policy, &merchant, amount, &request_hash, now) {
            return Err(err);
        }

        Ok(Self::commit_approved(
            &env,
            &mut policy,
            merchant,
            amount,
            request_hash,
            endpoint,
            now,
        ))
    }

    /// Audited x402 payment entrypoint:
    /// - Enforces agent.require_auth().
    /// - If all rules pass, transfers funds to the merchant and writes an approved AuditRecord.
    /// - If ANY policy rule fails, transfers 0 tokens and writes an immutable on-chain blocked AuditRecord
    ///   so every rejected rogue charge is verifiable on Stellar Explorer.
    pub fn pay_x402_audited(
        env: Env,
        policy_id: u64,
        merchant: Address,
        amount: i128,
        request_hash: BytesN<32>,
        endpoint: String,
    ) -> Result<AuditRecord, LeashError> {
        let mut policy = Self::load_policy(&env, policy_id)?;
        policy.agent.require_auth();

        let now = env.ledger().timestamp();
        Self::roll_window(&mut policy, now);

        match Self::validate_payment(&env, &policy, &merchant, amount, &request_hash, now) {
            Ok(()) => Ok(Self::commit_approved(
                &env,
                &mut policy,
                merchant,
                amount,
                request_hash,
                endpoint,
                now,
            )),
            Err(err) => {
                let code = err as u32;
                policy.blocked_count += 1;
                Self::save_policy(&env, &policy);

                let audit_id = Self::next_audit_id(&env);
                let record = AuditRecord {
                    id: audit_id,
                    policy_id,
                    agent: policy.agent.clone(),
                    merchant: merchant.clone(),
                    amount,
                    request_hash,
                    endpoint,
                    approved: false,
                    reject_code: code,
                    timestamp: now,
                    ledger: env.ledger().sequence(),
                };
                Self::save_audit(&env, &record);

                let mut stats = Self::get_stats(env.clone());
                stats.total_audits += 1;
                stats.total_blocked += 1;
                if amount > 0 {
                    stats.total_saved_stroops = stats.total_saved_stroops.saturating_add(amount);
                }
                Self::save_stats(&env, &stats);

                env.events().publish(
                    (symbol_short!("blocked"), policy_id),
                    (merchant, amount, code, audit_id),
                );

                Ok(record)
            }
        }
    }

    /// Dry-run preflight check (returns 0 if allowed, or the exact LeashError code).
    pub fn check_policy(
        env: Env,
        policy_id: u64,
        merchant: Address,
        amount: i128,
        request_hash: BytesN<32>,
    ) -> Result<u32, LeashError> {
        let mut policy = Self::load_policy(&env, policy_id)?;
        let now = env.ledger().timestamp();
        Self::roll_window(&mut policy, now);

        match Self::validate_payment(&env, &policy, &merchant, amount, &request_hash, now) {
            Ok(()) => Ok(0),
            Err(err) => Ok(err as u32),
        }
    }

    pub fn get_policy(env: Env, policy_id: u64) -> Result<Policy, LeashError> {
        Self::load_policy(&env, policy_id)
    }

    pub fn get_audit(env: Env, audit_id: u64) -> Result<AuditRecord, LeashError> {
        let key = DataKey::Audit(audit_id);
        env.storage()
            .persistent()
            .get(&key)
            .ok_or(LeashError::NotFound)
    }

    pub fn get_recent_audits(env: Env, limit: u32) -> Vec<AuditRecord> {
        let total: u64 = env
            .storage()
            .instance()
            .get(&DataKey::AuditCount)
            .unwrap_or(0);
        let mut out = Vec::new(&env);
        let cap = if limit == 0 { 20 } else { limit.min(50) } as u64;
        let start = total.saturating_sub(cap) + 1;
        if total == 0 {
            return out;
        }
        let mut i = total;
        while i >= start {
            if let Some(rec) = env.storage().persistent().get(&DataKey::Audit(i)) {
                out.push_back(rec);
            }
            if i == start {
                break;
            }
            i -= 1;
        }
        out
    }

    pub fn get_stats(env: Env) -> VaultStats {
        env.storage()
            .instance()
            .get(&DataKey::Stats)
            .unwrap_or(VaultStats {
                total_policies: 0,
                total_audits: 0,
                total_approved: 0,
                total_blocked: 0,
                total_volume_stroops: 0,
                total_saved_stroops: 0,
            })
    }

    // ---- Internal helpers ----

    fn roll_window(policy: &mut Policy, now: u64) {
        if now >= policy.window_start.saturating_add(WINDOW_SECONDS) {
            policy.window_start = now;
            policy.window_spent = 0;
        }
    }

    fn validate_payment(
        env: &Env,
        policy: &Policy,
        merchant: &Address,
        amount: i128,
        request_hash: &BytesN<32>,
        now: u64,
    ) -> Result<(), LeashError> {
        if amount <= 0 {
            return Err(LeashError::ZeroAmount);
        }
        if policy.frozen {
            return Err(LeashError::VaultFrozen);
        }
        if policy.expires_at != 0 && now >= policy.expires_at {
            return Err(LeashError::SessionExpired);
        }

        let used_key = DataKey::UsedRequest(policy.id, request_hash.clone());
        if env.storage().persistent().has(&used_key) {
            return Err(LeashError::DuplicateRequest);
        }

        let mut approved_merchant = false;
        for m in policy.merchants.iter() {
            if &m == merchant {
                approved_merchant = true;
                break;
            }
        }
        if !approved_merchant {
            return Err(LeashError::MerchantNotApproved);
        }

        if amount > policy.per_tx_cap {
            return Err(LeashError::PerTxCapExceeded);
        }

        let next_window_spent = policy
            .window_spent
            .checked_add(amount)
            .ok_or(LeashError::DailyBudgetExceeded)?;
        if next_window_spent > policy.daily_budget {
            return Err(LeashError::DailyBudgetExceeded);
        }

        if policy.balance < amount {
            return Err(LeashError::InsufficientBalance);
        }

        Ok(())
    }

    fn commit_approved(
        env: &Env,
        policy: &mut Policy,
        merchant: Address,
        amount: i128,
        request_hash: BytesN<32>,
        endpoint: String,
        now: u64,
    ) -> AuditRecord {
        policy.balance -= amount;
        policy.window_spent += amount;
        policy.total_spent += amount;
        policy.tx_count += 1;
        Self::save_policy(env, policy);

        let used_key = DataKey::UsedRequest(policy.id, request_hash.clone());
        env.storage().persistent().set(&used_key, &true);
        env.storage().persistent().extend_ttl(
            &used_key,
            PERSISTENT_TTL_THRESHOLD,
            PERSISTENT_TTL_EXTEND,
        );

        let token_client = token::Client::new(env, &policy.token);
        token_client.transfer(&env.current_contract_address(), &merchant, &amount);

        let audit_id = Self::next_audit_id(env);
        let record = AuditRecord {
            id: audit_id,
            policy_id: policy.id,
            agent: policy.agent.clone(),
            merchant: merchant.clone(),
            amount,
            request_hash,
            endpoint,
            approved: true,
            reject_code: 0,
            timestamp: now,
            ledger: env.ledger().sequence(),
        };
        Self::save_audit(env, &record);

        let mut stats = Self::get_stats(env.clone());
        stats.total_audits += 1;
        stats.total_approved += 1;
        stats.total_volume_stroops = stats.total_volume_stroops.saturating_add(amount);
        Self::save_stats(env, &stats);

        env.events().publish(
            (symbol_short!("paid"), policy.id),
            (merchant, amount, audit_id),
        );

        record
    }

    fn load_policy(env: &Env, policy_id: u64) -> Result<Policy, LeashError> {
        let key = DataKey::Policy(policy_id);
        env.storage()
            .persistent()
            .get(&key)
            .ok_or(LeashError::NotFound)
    }

    fn save_policy(env: &Env, policy: &Policy) {
        let key = DataKey::Policy(policy.id);
        env.storage().persistent().set(&key, policy);
        env.storage().persistent().extend_ttl(
            &key,
            PERSISTENT_TTL_THRESHOLD,
            PERSISTENT_TTL_EXTEND,
        );
    }

    fn save_audit(env: &Env, record: &AuditRecord) {
        let key = DataKey::Audit(record.id);
        env.storage().persistent().set(&key, record);
        env.storage().persistent().extend_ttl(
            &key,
            PERSISTENT_TTL_THRESHOLD,
            PERSISTENT_TTL_EXTEND,
        );
    }

    fn save_stats(env: &Env, stats: &VaultStats) {
        env.storage().instance().set(&DataKey::Stats, stats);
        env.storage()
            .instance()
            .extend_ttl(INSTANCE_TTL_THRESHOLD, INSTANCE_TTL_EXTEND);
    }

    fn next_policy_id(env: &Env) -> u64 {
        let next = env
            .storage()
            .instance()
            .get::<_, u64>(&DataKey::PolicyCount)
            .unwrap_or(0)
            + 1;
        env.storage().instance().set(&DataKey::PolicyCount, &next);
        env.storage()
            .instance()
            .extend_ttl(INSTANCE_TTL_THRESHOLD, INSTANCE_TTL_EXTEND);
        next
    }

    fn next_audit_id(env: &Env) -> u64 {
        let next = env
            .storage()
            .instance()
            .get::<_, u64>(&DataKey::AuditCount)
            .unwrap_or(0)
            + 1;
        env.storage().instance().set(&DataKey::AuditCount, &next);
        env.storage()
            .instance()
            .extend_ttl(INSTANCE_TTL_THRESHOLD, INSTANCE_TTL_EXTEND);
        next
    }
}
