#!/usr/bin/env bash
# Stellara Launch — deployment script (Testnet / Mainnet)
set -euo pipefail

NETWORK="${NETWORK:-testnet}"
ADMIN_SECRET="${ADMIN_SECRET:?Set ADMIN_SECRET}"
CREATION_FEE="${CREATION_FEE:-10000000}"       # 1 XLM in stroops
MIGRATION_FEE_BPS="${MIGRATION_FEE_BPS:-100}"   # 1%

if [[ "$NETWORK" == "mainnet" ]]; then
  RPC_URL="https://soroban.stellar.org"
  NETWORK_PASSPHRASE="Public Global Stellar Network ; September 2015"
else
  RPC_URL="https://soroban-testnet.stellar.org"
  NETWORK_PASSPHRASE="Test SDF Network ; September 2015"
fi

ADMIN_PK=$(stellar keys show "$ADMIN_SECRET" 2>/dev/null || \
  stellar keys add admin --secret-key "$ADMIN_SECRET" && stellar keys show admin)

echo "==> Building contract..."
cd contracts/stellara-launch
cargo build --release --target wasm32-unknown-unknown
WASM="target/wasm32-unknown-unknown/release/stellara_launch.wasm"
cd ../..

echo "==> Optimizing WASM..."
stellar contract optimize --wasm "contracts/stellara-launch/$WASM"
OPT_WASM="contracts/stellara-launch/${WASM%.wasm}.optimized.wasm"

echo "==> Uploading token contract WASM (SAC)..."
TOKEN_WASM_HASH=$(stellar contract upload \
  --wasm "$OPT_WASM" \
  --source "$ADMIN_SECRET" \
  --rpc-url "$RPC_URL" \
  --network-passphrase "$NETWORK_PASSPHRASE" \
  2>&1 | tail -1)
echo "Token WASM hash: $TOKEN_WASM_HASH"

echo "==> Deploying launchpad contract..."
CONTRACT_ID=$(stellar contract deploy \
  --wasm "$OPT_WASM" \
  --source "$ADMIN_SECRET" \
  --rpc-url "$RPC_URL" \
  --network-passphrase "$NETWORK_PASSPHRASE" \
  2>&1 | tail -1)
echo "Contract ID: $CONTRACT_ID"

echo "==> Getting native XLM SAC address..."
XLM_SAC=$(stellar contract id asset \
  --asset native \
  --network-passphrase "$NETWORK_PASSPHRASE" \
  2>&1 | tail -1)

echo "==> Initializing contract..."
stellar contract invoke \
  --id "$CONTRACT_ID" \
  --source "$ADMIN_SECRET" \
  --rpc-url "$RPC_URL" \
  --network-passphrase "$NETWORK_PASSPHRASE" \
  -- initialize \
  --admin "$ADMIN_PK" \
  --creation_fee "$CREATION_FEE" \
  --migration_fee_bps "$MIGRATION_FEE_BPS" \
  --xlm_sac "$XLM_SAC" \
  --token_wasm_hash "$TOKEN_WASM_HASH"

echo ""
echo "==> Deployment complete!"
echo "CONTRACT_ID=$CONTRACT_ID"
echo "NETWORK=$NETWORK"
echo "RPC_URL=$RPC_URL"
echo ""
echo "Add to your .env files:"
echo "  NEXT_PUBLIC_CONTRACT_ID=$CONTRACT_ID"
echo "  NEXT_PUBLIC_RPC_URL=$RPC_URL"
echo "  CONTRACT_ID=$CONTRACT_ID"
echo "  RPC_URL=$RPC_URL"
