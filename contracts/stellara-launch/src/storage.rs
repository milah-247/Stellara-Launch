use soroban_sdk::{Address, Env, symbol_short, Symbol};
use crate::types::{BondingCurve, Launch};

pub const XLM_CONTRACT_KEY: Symbol = symbol_short!("xlm_sac");
pub const TOKEN_WASM_KEY: Symbol = symbol_short!("tok_wasm");

#[derive(Clone)]
#[soroban_sdk::contracttype]
enum DataKey {
    Admin,
    CreationFee,
    MigrationFeeBps,
    Counter,
    Launch(u32),
    Curve(u32),
}

pub fn has_admin(env: &Env) -> bool {
    env.storage().instance().has(&DataKey::Admin)
}

pub fn set_admin(env: &Env, admin: &Address) {
    env.storage().instance().set(&DataKey::Admin, admin);
}

pub fn get_admin(env: &Env) -> Address {
    env.storage().instance().get(&DataKey::Admin).unwrap()
}

pub fn set_creation_fee(env: &Env, fee: i128) {
    env.storage().instance().set(&DataKey::CreationFee, &fee);
}

pub fn get_creation_fee(env: &Env) -> i128 {
    env.storage().instance().get(&DataKey::CreationFee).unwrap_or(0)
}

pub fn set_migration_fee_bps(env: &Env, bps: u32) {
    env.storage().instance().set(&DataKey::MigrationFeeBps, &bps);
}

pub fn get_migration_fee_bps(env: &Env) -> u32 {
    env.storage().instance().get(&DataKey::MigrationFeeBps).unwrap_or(100)
}

pub fn set_xlm_contract(env: &Env, addr: &Address) {
    env.storage().instance().set(&XLM_CONTRACT_KEY, addr);
}

pub fn set_token_wasm(env: &Env, hash: &soroban_sdk::BytesN<32>) {
    env.storage().instance().set(&TOKEN_WASM_KEY, hash);
}

pub fn set_counter(env: &Env, count: u32) {
    env.storage().instance().set(&DataKey::Counter, &count);
}

pub fn get_counter(env: &Env) -> u32 {
    env.storage().instance().get(&DataKey::Counter).unwrap_or(0)
}

pub fn set_launch(env: &Env, id: u32, launch: &Launch) {
    env.storage().persistent().set(&DataKey::Launch(id), launch);
}

pub fn get_launch(env: &Env, id: u32) -> Launch {
    env.storage().persistent().get(&DataKey::Launch(id)).expect("launch not found")
}

pub fn set_curve(env: &Env, id: u32, curve: &BondingCurve) {
    env.storage().persistent().set(&DataKey::Curve(id), curve);
}

pub fn get_curve(env: &Env, id: u32) -> BondingCurve {
    env.storage().persistent().get(&DataKey::Curve(id)).expect("curve not found")
}
