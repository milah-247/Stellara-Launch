use soroban_sdk::{contracttype, Address, Symbol};

#[contracttype]
#[derive(Clone)]
pub struct Launch {
    pub creator: Address,
    pub token: Address,
    pub name: Symbol,
    pub total_supply: i128,
    pub sold: i128,
    pub xlm_raised: i128,
    pub target_xlm: i128,
    pub migrated: bool,
    pub created_at: u64,
}

#[contracttype]
#[derive(Clone)]
pub struct BondingCurve {
    pub virtual_xlm: i128,
    pub virtual_tokens: i128,
}
