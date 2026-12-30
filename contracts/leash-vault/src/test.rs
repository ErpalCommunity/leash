#![cfg(test)]

use super::*;
use soroban_sdk::{
    testutils::{Address as _, Ledger},
    token::{Client as TokenClient, StellarAssetClient},
    Address, BytesN, Env, String, Vec,
};

fn setup<'a>() -> (
    Env,
    LeashVaultClient<'a>,
    Address,
    Address,
    Address,
    Address,
    Address,
    TokenClient<'a>,
) {
    let env = Env::default();
    env.mock_all_auths();
    env.ledger().set_timestamp(1_766_400_000);

    let contract_id = env.register(LeashVault, ());
    let client = LeashVaultClient::new(&env, &contract_id);

    let admin = Address::generate(&env);
    let token_addr = env.register_stellar_asset_contract_v2(admin).address();
    let token_admin = StellarAssetClient::new(&env, &token_addr);
    let token_client = TokenClient::new(&env, &token_addr);

    let owner = Address::generate(&env);
    let agent = Address::generate(&env);
    let merchant_ok = Address::generate(&env);
    let merchant_rogue = Address::generate(&env);

    // 1000 XLM in stroops (1 XLM = 10_000_000 stroops)
    token_admin.mint(&owner, &10_000_000_000);

    (
        env,
        client,
        owner,
        agent,
        merchant_ok,
        merchant_rogue,
        token_addr,
        token_client,
    )
}

fn req_hash(env: &Env, seed: u8) -> BytesN<32> {
    let mut bytes = [0u8; 32];
    bytes[0] = seed;
    bytes[31] = seed.wrapping_mul(7);
    BytesN::from_array(env, &bytes)
}

#[test]
fn test_create_and_pay_x402_happy_path() {
    let (env, client, owner, agent, merchant_ok, _, token_addr, token) = setup();
    let mut merchants = Vec::new(&env);
    merchants.push_back(merchant_ok.clone());

    let policy_id = client.create_policy(
        &owner,
        &agent,
        &token_addr,
        &String::from_str(&env, "Research Agent"),
        &100_000_000, // 10 XLM
        &20_000_000,  // 2 XLM per-tx cap
        &50_000_000,  // 5 XLM daily budget
        &merchants,
        &0,
    );

    let rec = client.pay_x402(
        &policy_id,
        &merchant_ok,
        &15_000_000, // 1.5 XLM
        &req_hash(&env, 1),
        &String::from_str(&env, "/api/x402/market-quote"),
    );

    assert!(rec.approved);
    assert_eq!(rec.reject_code, 0);
    assert_eq!(rec.amount, 15_000_000);
    assert_eq!(token.balance(&merchant_ok), 15_000_000);

    let policy = client.get_policy(&policy_id);
    assert_eq!(policy.balance, 85_000_000);
    assert_eq!(policy.window_spent, 15_000_000);
    assert_eq!(policy.tx_count, 1);

    let stats = client.get_stats();
    assert_eq!(stats.total_approved, 1);
    assert_eq!(stats.total_blocked, 0);
    assert_eq!(stats.total_volume_stroops, 15_000_000);
}

#[test]
fn test_blocks_per_tx_cap_and_records_audit() {
    let (env, client, owner, agent, merchant_ok, _, token_addr, token) = setup();
    let mut merchants = Vec::new(&env);
    merchants.push_back(merchant_ok.clone());

    let policy_id = client.create_policy(
        &owner,
        &agent,
        &token_addr,
        &String::from_str(&env, "Cap Guard"),
        &100_000_000,
        &20_000_000,
        &50_000_000,
        &merchants,
        &0,
    );

    // Strict pay_x402 reverts with PerTxCapExceeded
    let err = client.try_pay_x402(
        &policy_id,
        &merchant_ok,
        &25_000_000,
        &req_hash(&env, 2),
        &String::from_str(&env, "/api/x402/rogue-upsell"),
    );
    assert_eq!(err, Err(Ok(LeashError::PerTxCapExceeded)));

    // Audited pay_x402_audited transfers 0 and logs immutable blocked receipt
    let audit = client.pay_x402_audited(
        &policy_id,
        &merchant_ok,
        &25_000_000,
        &req_hash(&env, 2),
        &String::from_str(&env, "/api/x402/rogue-upsell"),
    );
    assert!(!audit.approved);
    assert_eq!(audit.reject_code, LeashError::PerTxCapExceeded as u32);
    assert_eq!(token.balance(&merchant_ok), 0);

    let stats = client.get_stats();
    assert_eq!(stats.total_blocked, 1);
    assert_eq!(stats.total_saved_stroops, 25_000_000);
}

#[test]
fn test_blocks_unapproved_merchant() {
    let (env, client, owner, agent, merchant_ok, merchant_rogue, token_addr, token) = setup();
    let mut merchants = Vec::new(&env);
    merchants.push_back(merchant_ok);

    let policy_id = client.create_policy(
        &owner,
        &agent,
        &token_addr,
        &String::from_str(&env, "Allowlist Guard"),
        &100_000_000,
        &20_000_000,
        &50_000_000,
        &merchants,
        &0,
    );

    let audit = client.pay_x402_audited(
        &policy_id,
        &merchant_rogue,
        &5_000_000,
        &req_hash(&env, 3),
        &String::from_str(&env, "/api/x402/unverified"),
    );
    assert!(!audit.approved);
    assert_eq!(audit.reject_code, LeashError::MerchantNotApproved as u32);
    assert_eq!(token.balance(&merchant_rogue), 0);
}

#[test]
fn test_daily_budget_and_24h_window_reset() {
    let (env, client, owner, agent, merchant_ok, _, token_addr, _) = setup();
    let mut merchants = Vec::new(&env);
    merchants.push_back(merchant_ok.clone());

    let policy_id = client.create_policy(
        &owner,
        &agent,
        &token_addr,
        &String::from_str(&env, "Daily Window"),
        &200_000_000,
        &20_000_000,
        &30_000_000, // 3 XLM daily budget
        &merchants,
        &0,
    );

    client.pay_x402(
        &policy_id,
        &merchant_ok,
        &20_000_000,
        &req_hash(&env, 10),
        &String::from_str(&env, "/api/x402/market-quote"),
    );

    // Second 1.5 XLM pushes daily total to 3.5 XLM > 3.0 XLM -> blocked
    let blocked = client.pay_x402_audited(
        &policy_id,
        &merchant_ok,
        &15_000_000,
        &req_hash(&env, 11),
        &String::from_str(&env, "/api/x402/risk-score"),
    );
    assert!(!blocked.approved);
    assert_eq!(blocked.reject_code, LeashError::DailyBudgetExceeded as u32);

    // Advance ledger by 24h + 1s -> window resets!
    env.ledger().set_timestamp(1_766_400_000 + 86_401);
    let ok = client.pay_x402(
        &policy_id,
        &merchant_ok,
        &15_000_000,
        &req_hash(&env, 12),
        &String::from_str(&env, "/api/x402/risk-score"),
    );
    assert!(ok.approved);
}

#[test]
fn test_freeze_kill_switch_and_replay_protection() {
    let (env, client, owner, agent, merchant_ok, _, token_addr, _) = setup();
    let mut merchants = Vec::new(&env);
    merchants.push_back(merchant_ok.clone());

    let policy_id = client.create_policy(
        &owner,
        &agent,
        &token_addr,
        &String::from_str(&env, "Kill Switch"),
        &100_000_000,
        &20_000_000,
        &50_000_000,
        &merchants,
        &0,
    );

    let h = req_hash(&env, 99);
    client.pay_x402(
        &policy_id,
        &merchant_ok,
        &5_000_000,
        &h,
        &String::from_str(&env, "/api/x402/market-quote"),
    );

    // Replay same request_hash -> DuplicateRequest
    let dup = client.try_pay_x402(
        &policy_id,
        &merchant_ok,
        &5_000_000,
        &h,
        &String::from_str(&env, "/api/x402/market-quote"),
    );
    assert_eq!(dup, Err(Ok(LeashError::DuplicateRequest)));

    // Owner flips kill switch
    client.set_frozen(&owner, &policy_id, &true);
    let frozen = client.pay_x402_audited(
        &policy_id,
        &merchant_ok,
        &5_000_000,
        &req_hash(&env, 100),
        &String::from_str(&env, "/api/x402/market-quote"),
    );
    assert!(!frozen.approved);
    assert_eq!(frozen.reject_code, LeashError::VaultFrozen as u32);
}

#[test]
fn test_withdraw_and_session_expiry() {
    let (env, client, owner, agent, merchant_ok, _, token_addr, token) = setup();
    let mut merchants = Vec::new(&env);
    merchants.push_back(merchant_ok.clone());

    let expiry = 1_766_400_000 + 3_600;
    let policy_id = client.create_policy(
        &owner,
        &agent,
        &token_addr,
        &String::from_str(&env, "Expiring"),
        &50_000_000,
        &10_000_000,
        &30_000_000,
        &merchants,
        &expiry,
    );

    let bal_before = token.balance(&owner);
    let rem = client.withdraw(&owner, &policy_id, &20_000_000);
    assert_eq!(rem, 30_000_000);
    assert_eq!(token.balance(&owner), bal_before + 20_000_000);

    // Expire the session
    env.ledger().set_timestamp(expiry + 1);
    let exp = client.try_pay_x402(
        &policy_id,
        &merchant_ok,
        &5_000_000,
        &req_hash(&env, 55),
        &String::from_str(&env, "/api/x402/market-quote"),
    );
    assert_eq!(exp, Err(Ok(LeashError::SessionExpired)));
}

#[test]
fn test_dynamic_merchant_allowlist_and_limits() {
    let (env, client, owner, agent, merchant_ok, merchant_rogue, token_addr, _) = setup();
    let mut merchants = Vec::new(&env);
    merchants.push_back(merchant_ok.clone());

    let policy_id = client.create_policy(
        &owner,
        &agent,
        &token_addr,
        &String::from_str(&env, "Dynamic Rules"),
        &100_000_000,
        &10_000_000,
        &30_000_000,
        &merchants,
        &0,
    );

    // Initially merchant_rogue is rejected in preflight check
    let code_before = client.check_policy(
        &policy_id,
        &merchant_rogue,
        &5_000_000,
        &req_hash(&env, 71),
    );
    assert_eq!(code_before, LeashError::MerchantNotApproved as u32);

    // Owner allowlists merchant_rogue and raises per-tx cap to 2.5 XLM
    client.set_merchant(&owner, &policy_id, &merchant_rogue, &true);
    client.update_limits(&owner, &policy_id, &25_000_000, &60_000_000, &0);

    let code_after = client.check_policy(
        &policy_id,
        &merchant_rogue,
        &22_000_000,
        &req_hash(&env, 71),
    );
    assert_eq!(code_after, 0);

    // Revoke merchant_ok and confirm it is blocked
    client.set_merchant(&owner, &policy_id, &merchant_ok, &false);
    let revoked_code = client.check_policy(
        &policy_id,
        &merchant_ok,
        &5_000_000,
        &req_hash(&env, 72),
    );
    assert_eq!(revoked_code, LeashError::MerchantNotApproved as u32);
}

#[test]
fn test_fund_topup_and_insufficient_balance() {
    let (env, client, owner, agent, merchant_ok, _, token_addr, _) = setup();
    let mut merchants = Vec::new(&env);
    merchants.push_back(merchant_ok.clone());

    let policy_id = client.create_policy(
        &owner,
        &agent,
        &token_addr,
        &String::from_str(&env, "Topup Vault"),
        &5_000_000, // 0.5 XLM initial deposit
        &20_000_000,
        &50_000_000,
        &merchants,
        &0,
    );

    // 1.0 XLM charge exceeds 0.5 XLM vault balance
    let low_code = client.check_policy(
        &policy_id,
        &merchant_ok,
        &10_000_000,
        &req_hash(&env, 88),
    );
    assert_eq!(low_code, LeashError::InsufficientBalance as u32);

    // Top up +2.0 XLM -> payment now succeeds
    let new_bal = client.fund_policy(&owner, &policy_id, &20_000_000);
    assert_eq!(new_bal, 25_000_000);

    let paid = client.pay_x402(
        &policy_id,
        &merchant_ok,
        &10_000_000,
        &req_hash(&env, 88),
        &String::from_str(&env, "/api/x402/risk-score"),
    );
    assert!(paid.approved);
}
