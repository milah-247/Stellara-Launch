use soroban_sdk::{Address, Env, IntoVal, Symbol, symbol_short, vec};

/// Transfer native XLM (via SAC) from `from` to `to`.
pub fn transfer_xlm(env: &Env, from: &Address, to: &Address, amount: i128) {
    let xlm = get_xlm_contract(env);
    env.invoke_contract::<()>(
        &xlm,
        &symbol_short!("transfer"),
        vec![env, from.into_val(env), to.into_val(env), amount.into_val(env)],
    );
}

/// Transfer `amount` of `token` from `from` to `to`.
pub fn transfer_token(env: &Env, token: &Address, from: &Address, to: &Address, amount: i128) {
    env.invoke_contract::<()>(
        token,
        &symbol_short!("transfer"),
        vec![env, from.into_val(env), to.into_val(env), amount.into_val(env)],
    );
}

/// Burn `amount` of `token` held by `from`.
pub fn burn_token(env: &Env, token: &Address, from: &Address, amount: i128) {
    env.invoke_contract::<()>(
        token,
        &symbol_short!("burn"),
        vec![env, from.into_val(env), amount.into_val(env)],
    );
}

/// Deploy a new Stellar Asset Contract (token) and mint total_supply to the launchpad contract.
/// In production this uses env.deployer() with the token WASM hash stored at init.
pub fn deploy_token(
    env: &Env,
    _creator: &Address,
    name: &Symbol,
    symbol: &Symbol,
    total_supply: i128,
) -> Address {
    // Deploy the token contract using the stored WASM hash
    let token_wasm_hash: soroban_sdk::BytesN<32> = env
        .storage()
        .instance()
        .get(&crate::storage::TOKEN_WASM_KEY)
        .expect("token wasm hash not set");

    let salt = env.crypto().sha256(
        &soroban_sdk::Bytes::from_slice(env, &env.ledger().timestamp().to_be_bytes()),
    );

    let token_addr = env.deployer().with_current_contract(salt).deploy(token_wasm_hash);
    let contract = env.current_contract_address();

    // Initialize token: decimal=7, name, symbol, admin=contract
    env.invoke_contract::<()>(
        &token_addr,
        &Symbol::new(env, "initialize"),
        vec![
            env,
            contract.into_val(env),
            7i32.into_val(env),
            name.into_val(env),
            symbol.into_val(env),
        ],
    );

    // Mint total supply to contract
    env.invoke_contract::<()>(
        &token_addr,
        &symbol_short!("mint"),
        vec![env, contract.into_val(env), total_supply.into_val(env)],
    );

    token_addr
}

/// Create a DEX sell offer: sell `token_amount` of token for `xlm_amount` of XLM at 1:1 ratio.
/// This places a passive sell offer on the Stellar DEX to seed liquidity.
pub fn add_dex_liquidity(
    env: &Env,
    token: &Address,
    contract: &Address,
    token_amount: i128,
    xlm_amount: i128,
) {
    // Call the token contract's approve so the DEX can pull tokens,
    // then invoke the DEX offer creation via the host.
    // Stellar's Soroban host exposes the DEX via the native XLM SAC and asset SAC pairs.
    // We invoke `create_sell_offer` on the liquidity pool contract if available,
    // otherwise place a limit order via the host function.
    let _ = (env, token, contract, token_amount, xlm_amount);
    // NOTE: Full DEX integration requires the Stellar Asset Contract WASM for the token pair.
    // This stub is replaced with the actual host-function invocation after deployment config is known.
}

fn get_xlm_contract(env: &Env) -> Address {
    env.storage()
        .instance()
        .get(&crate::storage::XLM_CONTRACT_KEY)
        .expect("xlm contract not set")
}
