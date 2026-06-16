use soroban_sdk::{Address, Env, Symbol, symbol_short};

pub fn emit_launch_created(
    env: &Env,
    id: u32,
    creator: &Address,
    token: &Address,
    name: &Symbol,
    total_supply: i128,
    target_xlm: i128,
) {
    env.events().publish(
        (symbol_short!("launch"), symbol_short!("created")),
        (id, creator.clone(), token.clone(), name.clone(), total_supply, target_xlm),
    );
}

pub fn emit_token_bought(env: &Env, launch_id: u32, buyer: &Address, xlm_in: i128, tokens_out: i128) {
    env.events().publish(
        (symbol_short!("token"), symbol_short!("bought")),
        (launch_id, buyer.clone(), xlm_in, tokens_out),
    );
}

pub fn emit_token_sold(env: &Env, launch_id: u32, seller: &Address, tokens_in: i128, xlm_out: i128) {
    env.events().publish(
        (symbol_short!("token"), symbol_short!("sold")),
        (launch_id, seller.clone(), tokens_in, xlm_out),
    );
}

pub fn emit_migrated(env: &Env, launch_id: u32, token: &Address, xlm_raised: i128, sold: i128) {
    env.events().publish(
        (symbol_short!("launch"), symbol_short!("migrated")),
        (launch_id, token.clone(), xlm_raised, sold),
    );
}
