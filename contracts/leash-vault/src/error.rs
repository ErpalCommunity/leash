use soroban_sdk::contracterror;

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum LeashError {
    NotFound = 1,
    Unauthorized = 2,
    VaultFrozen = 3,
    SessionExpired = 4,
    MerchantNotApproved = 5,
    PerTxCapExceeded = 6,
    DailyBudgetExceeded = 7,
    InsufficientBalance = 8,
    InvalidConfig = 9,
    ZeroAmount = 10,
    DuplicateRequest = 11,
}
