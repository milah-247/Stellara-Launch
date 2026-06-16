#![no_std]

mod types;
mod storage;
mod bonding_curve;
mod events;
mod token;

pub use types::*;

use soroban_sdk::{contract, contractimpl, Address, Env, Symbol};
use storage::*;
use bonding_curve::*;
use events::*;
use token::*;

#[contract]
pub struct StellaraLaunch;

#[contractimpl]
impl StellaraLaunch {
    /// Initialize the contract with admin, creation fee, and migration fee.
    pub fn initialize(
        env: Env,
        admin: Address,
        creation_fee: i128,
        migration_fee_bps: u32,
        xlm_sac: Address,
        token_wasm_hash: soroban_sdk::BytesN<32>,
    ) {
        if has_admin(&env) {
            panic!("already initialized");
        }
        admin.require_auth();
        set_admin(&env, &admin);
        set_creation_fee(&env, creation_fee);
        set_migration_fee_bps(&env, migration_fee_bps);
        set_counter(&env, 0u32);
        storage::set_xlm_contract(&env, &xlm_sac);
        storage::set_token_wasm(&env, &token_wasm_hash);
    }

    /// Create a new token launch with a bonding curve.
    pub fn create_launch(
        env: Env,
        creator: Address,
        token_name: Symbol,
        token_symbol: Symbol,
        total_supply: i128,
        target_xlm: i128,
        virtual_xlm: i128,
    ) -> u32 {
        creator.require_auth();
        assert!(total_supply > 0, "supply must be positive");
        assert!(target_xlm > 0, "target must be positive");
        assert!(virtual_xlm > 0, "virtual_xlm must be positive");

        let fee = get_creation_fee(&env);
        let admin = get_admin(&env);

        // Collect creation fee
        if fee > 0 {
            transfer_xlm(&env, &creator, &admin, fee);
        }

        // Deploy token contract and mint total supply to contract
        let token_addr = deploy_token(&env, &creator, &token_name, &token_symbol, total_supply);

        let id = get_counter(&env);
        let launch = Launch {
            creator: creator.clone(),
            token: token_addr.clone(),
            name: token_name.clone(),
            total_supply,
            sold: 0,
            xlm_raised: 0,
            target_xlm,
            migrated: false,
            created_at: env.ledger().timestamp(),
        };
        let curve = BondingCurve {
            virtual_xlm,
            virtual_tokens: total_supply,
        };

        set_launch(&env, id, &launch);
        set_curve(&env, id, &curve);
        set_counter(&env, id + 1);

        emit_launch_created(&env, id, &creator, &token_addr, &token_name, total_supply, target_xlm);
        id
    }

    /// Buy tokens from the bonding curve.
    pub fn buy(
        env: Env,
        buyer: Address,
        launch_id: u32,
        xlm_in: i128,
        min_tokens: i128,
    ) -> i128 {
        buyer.require_auth();
        assert!(xlm_in > 0, "xlm_in must be positive");

        let mut launch = get_launch(&env, launch_id);
        assert!(!launch.migrated, "already migrated");

        let mut curve = get_curve(&env, launch_id);
        let tokens_out = calc_buy(&curve, xlm_in);
        assert!(tokens_out >= min_tokens, "slippage exceeded");

        let available = launch.total_supply - launch.sold;
        assert!(tokens_out <= available, "not enough tokens");

        let contract = env.current_contract_address();
        transfer_xlm(&env, &buyer, &contract, xlm_in);
        transfer_token(&env, &launch.token, &contract, &buyer, tokens_out);

        curve.virtual_xlm += xlm_in;
        curve.virtual_tokens -= tokens_out;
        launch.sold += tokens_out;
        launch.xlm_raised += xlm_in;

        set_launch(&env, launch_id, &launch);
        set_curve(&env, launch_id, &curve);

        emit_token_bought(&env, launch_id, &buyer, xlm_in, tokens_out);
        tokens_out
    }

    /// Sell tokens back to the bonding curve.
    pub fn sell(
        env: Env,
        seller: Address,
        launch_id: u32,
        tokens_in: i128,
        min_xlm: i128,
    ) -> i128 {
        seller.require_auth();
        assert!(tokens_in > 0, "tokens_in must be positive");

        let mut launch = get_launch(&env, launch_id);
        assert!(!launch.migrated, "already migrated");

        let mut curve = get_curve(&env, launch_id);
        let xlm_out = calc_sell(&curve, tokens_in);
        assert!(xlm_out >= min_xlm, "slippage exceeded");

        let contract = env.current_contract_address();
        transfer_token(&env, &launch.token, &seller, &contract, tokens_in);
        transfer_xlm(&env, &contract, &seller, xlm_out);

        curve.virtual_xlm -= xlm_out;
        curve.virtual_tokens += tokens_in;
        launch.sold -= tokens_in;
        launch.xlm_raised -= xlm_out;

        set_launch(&env, launch_id, &launch);
        set_curve(&env, launch_id, &curve);

        emit_token_sold(&env, launch_id, &seller, tokens_in, xlm_out);
        xlm_out
    }

    /// Returns current token price scaled by 1e7 (stroops precision).
    pub fn current_price(env: Env, launch_id: u32) -> i128 {
        let curve = get_curve(&env, launch_id);
        // price = virtual_xlm / virtual_tokens, scaled by 1e7
        (curve.virtual_xlm * 10_000_000) / curve.virtual_tokens
    }

    /// Migrate launch to Stellar DEX once target is reached.
    pub fn migrate(env: Env, caller: Address, launch_id: u32) {
        caller.require_auth();

        let mut launch = get_launch(&env, launch_id);
        assert!(!launch.migrated, "already migrated");
        assert!(launch.xlm_raised >= launch.target_xlm, "target not reached");

        let migration_fee_bps = get_migration_fee_bps(&env);
        let admin = get_admin(&env);
        let contract = env.current_contract_address();

        // Deduct migration fee from raised XLM
        let fee = (launch.xlm_raised * migration_fee_bps as i128) / 10_000;
        let xlm_for_dex = launch.xlm_raised - fee;

        if fee > 0 {
            transfer_xlm(&env, &contract, &admin, fee);
        }

        // Burn unsold tokens
        let unsold = launch.total_supply - launch.sold;
        if unsold > 0 {
            burn_token(&env, &launch.token, &contract, unsold);
        }

        // Add liquidity to Stellar DEX (create offer pairing XLM with sold tokens)
        add_dex_liquidity(&env, &launch.token, &contract, launch.sold, xlm_for_dex);

        launch.migrated = true;
        set_launch(&env, launch_id, &launch);

        emit_migrated(&env, launch_id, &launch.token, launch.xlm_raised, launch.sold);
    }

    /// Read-only: get launch info.
    pub fn get_launch(env: Env, launch_id: u32) -> Launch {
        get_launch(&env, launch_id)
    }

    /// Read-only: get bonding curve state.
    pub fn get_curve(env: Env, launch_id: u32) -> BondingCurve {
        get_curve(&env, launch_id)
    }

    /// Read-only: total number of launches.
    pub fn launch_count(env: Env) -> u32 {
        get_counter(&env)
    }

    /// Admin: update fees.
    pub fn set_fees(env: Env, creation_fee: i128, migration_fee_bps: u32) {
        get_admin(&env).require_auth();
        set_creation_fee(&env, creation_fee);
        set_migration_fee_bps(&env, migration_fee_bps);
    }
}
