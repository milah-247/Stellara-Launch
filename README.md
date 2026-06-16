# 🚀 Stellara Launch

Permissionless token launchpad on the Stellar network — create tokens, bootstrap liquidity through a bonding curve, and automatically migrate to the Stellar DEX when your funding target is reached.

---

## Architecture

```
stellara-launch/
├── contracts/stellara-launch/   # Soroban smart contract (Rust)
├── frontend/                    # Next.js 14 app
├── backend/                     # Node.js indexer + REST API
├── bot/                         # Python Aiogram Telegram bot
└── scripts/                     # Deployment scripts
```

---

## Smart Contract

### Key Features

- **Bonding curve AMM** — constant-product `k = virtual_xlm × virtual_tokens`
- **Slippage protection** — `min_tokens_out` / `min_xlm_out` guards on every trade
- **Auto migration** — when `xlm_raised >= target_xlm`, anyone can call `migrate()` to seed the Stellar DEX
- **Unsold token burn** — tokens never sold are burned at migration
- **Overflow-safe** — all arithmetic uses `checked_mul` / `checked_div`

### Functions

| Function | Description |
|---|---|
| `initialize` | Set admin, fees, XLM SAC address, token WASM hash |
| `create_launch` | Deploy token contract, init bonding curve, collect creation fee |
| `buy` | Buy tokens via bonding curve with slippage check |
| `sell` | Sell tokens back with slippage check |
| `current_price` | Read current price (scaled ×1e7) |
| `migrate` | Migrate to DEX, burn unsold tokens, deduct migration fee |
| `set_fees` | Admin: update creation fee and migration fee BPS |

### Bonding Curve

```
k = virtual_xlm × virtual_tokens
tokens_out = virtual_tokens − k / (virtual_xlm + xlm_in)
xlm_out    = virtual_xlm   − k / (virtual_tokens + tokens_in)
price      = virtual_xlm / virtual_tokens
```

Default initial state: `virtual_xlm = 1,000 XLM`, `virtual_tokens = total_supply`

---

## Frontend

- `/` — Landing page with platform stats
- `/launches` — Browse all active launches
- `/launches/[id]` — Detail page: bonding curve chart, buy/sell panel, funding progress
- `/create` — 3-step wizard: token info → launch config → review & deploy

---

## Backend API

Base URL: `http://localhost:3001`

| Method | Path | Description |
|---|---|---|
| GET | `/health` | Health check |
| GET | `/launches` | All launches |
| GET | `/launches/:id` | Single launch + price |
| GET | `/launches/:id/events` | Trade events for a launch |
| GET | `/stats` | Aggregate platform stats |

---

## Telegram Bot

Commands: `/start`, `/help`, `/launches`

**Push notifications** (set `NOTIFY_CHAT_ID`):
- 🚀 New launch created
- 🎉 Launch migrated to DEX

---

## Quickstart

### 1. Deploy Contract

```bash
cd /path/to/stellara-launch
export ADMIN_SECRET=S...
export NETWORK=testnet
bash scripts/deploy.sh
```

Copy the output `CONTRACT_ID` into your `.env` files.

### 2. Backend

```bash
cd backend
cp .env.example .env   # fill in CONTRACT_ID
npm install
npm run dev
```

### 3. Frontend

```bash
cd frontend
cp .env.example .env   # fill in NEXT_PUBLIC_CONTRACT_ID
npm install
npm run dev            # http://localhost:3000
```

### 4. Telegram Bot

```bash
cd bot
cp .env.example .env   # fill in BOT_TOKEN, optionally NOTIFY_CHAT_ID
pip install -r requirements.txt
python main.py
```

---

## Testing

```bash
cd contracts/stellara-launch
cargo test
```

Tests cover: bonding curve math, buy/sell round-trip, price direction, slippage guards, initialization guards, overflow protection.

---

## Security

- Reentrancy: Soroban host prevents reentrancy at the VM level
- Auth: all state-changing calls use `require_auth()`
- Overflow: all arithmetic uses `checked_*` operations
- Slippage: `min_tokens_out` / `min_xlm_out` on every trade
- Migration: idempotent guard (`assert!(!launch.migrated)`)
- Admin functions: protected by `get_admin().require_auth()`

---

## License

MIT
