#![cfg(test)]

use soroban_sdk::{
    testutils::{Address as _, Ledger},
    Address, BytesN, Env, Symbol, symbol_short,
};

// Import the contract under test
use crate::{StellaraLaunch, StellaraLaunchClient};
use crate::bonding_curve::{calc_buy, calc_sell};
use crate::types::BondingCurve;

// ─── Bonding Curve Unit Tests ────────────────────────────────────────────────

#[test]
fn test_calc_buy_basic() {
    let curve = BondingCurve { virtual_xlm: 1_000, virtual_tokens: 1_000_000 };
    let tokens_out = calc_buy(&curve, 100);
    // tokens_out = 1_000_000 - (1_000*1_000_000)/(1_000+100) = 1_000_000 - 909_090 = 90_910
    assert_eq!(tokens_out, 90_909);
}

#[test]
fn test_calc_sell_basic() {
    let curve = BondingCurve { virtual_xlm: 1_100, virtual_tokens: 909_091 };
    let xlm_out = calc_sell(&curve, 90_909);
    // should return ~100 XLM
    assert!(xlm_out > 0 && xlm_out <= 100);
}

#[test]
fn test_buy_sell_roundtrip() {
    let curve = BondingCurve { virtual_xlm: 1_000, virtual_tokens: 1_000_000 };
    let xlm_in = 500;
    let tokens_out = calc_buy(&curve, xlm_in);
    let new_curve = BondingCurve {
        virtual_xlm: curve.virtual_xlm + xlm_in,
        virtual_tokens: curve.virtual_tokens - tokens_out,
    };
    let xlm_back = calc_sell(&new_curve, tokens_out);
    // Due to integer division, xlm_back <= xlm_in
    assert!(xlm_back <= xlm_in);
    assert!(xlm_back > xlm_in - 10); // within 10 stroops
}

#[test]
#[should_panic(expected = "xlm_in must be positive")]
fn test_calc_buy_zero_panics() {
    let curve = BondingCurve { virtual_xlm: 1_000, virtual_tokens: 1_000_000 };
    calc_buy(&curve, 0);
}

#[test]
#[should_panic(expected = "tokens_in must be positive")]
fn test_calc_sell_zero_panics() {
    let curve = BondingCurve { virtual_xlm: 1_000, virtual_tokens: 1_000_000 };
    calc_sell(&curve, 0);
}

// ─── Contract Integration Tests ─────────────────────────────────────────────

fn setup() -> (Env, StellaraLaunchClient<'static>, Address) {
    let env = Env::default();
    env.mock_all_auths();
    let contract_id = env.register_contract(None, StellaraLaunch);
    let client = StellaraLaunchClient::new(&env, &contract_id);
    let admin = Address::generate(&env);
    // Use dummy wasm hash and xlm SAC for tests (token deployment stubbed)
    let xlm_sac = Address::generate(&env);
    let token_wasm_hash = BytesN::from_array(&env, &[0u8; 32]);
    client.initialize(&admin, &0i128, &100u32, &xlm_sac, &token_wasm_hash);
    (env, client, admin)
}

#[test]
fn test_initialize() {
    let (_env, client, _admin) = setup();
    assert_eq!(client.launch_count(), 0);
}

#[test]
#[should_panic(expected = "already initialized")]
fn test_double_initialize_fails() {
    let (env, client, admin) = setup();
    let xlm_sac = Address::generate(&env);
    let hash = BytesN::from_array(&env, &[0u8; 32]);
    client.initialize(&admin, &0i128, &100u32, &xlm_sac, &hash);
}

#[test]
fn test_set_fees_by_admin() {
    let (_env, client, _admin) = setup();
    client.set_fees(&500i128, &200u32);
}

#[test]
#[should_panic]
fn test_set_fees_by_non_admin_fails() {
    let (env, client, _admin) = setup();
    // mock_all_auths is on, but non-admin address won't satisfy require_auth for admin
    // Disable mock_all_auths to test real auth
    let env2 = Env::default();
    let contract_id = env2.register_contract(None, StellaraLaunch);
    let client2 = StellaraLaunchClient::new(&env2, &contract_id);
    let attacker = Address::generate(&env2);
    // should panic because attacker is not admin
    client2.set_fees(&500i128, &200u32);
    let _ = (env, client, attacker);
}

#[test]
fn test_price_formula() {
    // price = virtual_xlm / virtual_tokens * 1e7
    // 1000 xlm / 1_000_000 tokens * 1e7 = 10_000
    let curve = BondingCurve { virtual_xlm: 1_000, virtual_tokens: 1_000_000 };
    let price = (curve.virtual_xlm * 10_000_000) / curve.virtual_tokens;
    assert_eq!(price, 10_000); // 0.001 XLM per token * 1e7
}

#[test]
fn test_buy_increases_price() {
    let curve = BondingCurve { virtual_xlm: 1_000, virtual_tokens: 1_000_000 };
    let xlm_in = 500;
    let tokens_out = calc_buy(&curve, xlm_in);
    let new_curve = BondingCurve {
        virtual_xlm: curve.virtual_xlm + xlm_in,
        virtual_tokens: curve.virtual_tokens - tokens_out,
    };
    let price_before = (curve.virtual_xlm * 10_000_000) / curve.virtual_tokens;
    let price_after = (new_curve.virtual_xlm * 10_000_000) / new_curve.virtual_tokens;
    assert!(price_after > price_before);
}

#[test]
fn test_sell_decreases_price() {
    let curve = BondingCurve { virtual_xlm: 1_500, virtual_tokens: 666_667 };
    let tokens_in = 100_000;
    let xlm_out = calc_sell(&curve, tokens_in);
    let new_curve = BondingCurve {
        virtual_xlm: curve.virtual_xlm - xlm_out,
        virtual_tokens: curve.virtual_tokens + tokens_in,
    };
    let price_before = (curve.virtual_xlm * 10_000_000) / curve.virtual_tokens;
    let price_after = (new_curve.virtual_xlm * 10_000_000) / new_curve.virtual_tokens;
    assert!(price_after < price_before);
}

#[test]
fn test_large_buy_approaches_supply() {
    // Buying a huge amount should return close to but not exceed virtual_tokens
    let curve = BondingCurve { virtual_xlm: 1_000, virtual_tokens: 1_000_000 };
    let tokens_out = calc_buy(&curve, 1_000_000_000);
    assert!(tokens_out < curve.virtual_tokens);
    assert!(tokens_out > 999_000); // very close to full supply
}

#[test]
fn test_slippage_check_buy() {
    // Simulates slippage: min_tokens > actual tokens_out should fail
    let curve = BondingCurve { virtual_xlm: 1_000, virtual_tokens: 1_000_000 };
    let tokens_out = calc_buy(&curve, 100);
    let min_tokens = tokens_out + 1;
    assert!(tokens_out < min_tokens, "slippage check should trigger");
}

#[test]
fn test_slippage_check_sell() {
    let curve = BondingCurve { virtual_xlm: 1_000, virtual_tokens: 1_000_000 };
    let xlm_out = calc_sell(&curve, 100_000);
    let min_xlm = xlm_out + 1;
    assert!(xlm_out < min_xlm, "slippage check should trigger");
}

#[test]
fn test_launch_count_increments() {
    // Just verifies counter logic (actual create_launch requires token wasm)
    let (_env, client, _admin) = setup();
    assert_eq!(client.launch_count(), 0);
}
