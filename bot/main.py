"""Stellara Launch — Telegram notification bot using Aiogram 3."""
import asyncio
import os
import aiohttp
from dotenv import load_dotenv
from aiogram import Bot, Dispatcher, Router
from aiogram.filters import Command
from aiogram.types import Message

load_dotenv()

BOT_TOKEN = os.environ["BOT_TOKEN"]
BACKEND_URL = os.getenv("BACKEND_URL", "http://localhost:3001")
NOTIFY_CHAT_ID = os.getenv("NOTIFY_CHAT_ID", "")  # channel/group to push events

bot = Bot(token=BOT_TOKEN)
dp = Dispatcher()
router = Router()
dp.include_router(router)


# ── Commands ─────────────────────────────────────────────────────────────────

@router.message(Command("start"))
async def cmd_start(msg: Message):
    await msg.answer(
        "🚀 *Stellara Launch Bot*\n\n"
        "Track token launches on the Stellar network.\n\n"
        "Commands:\n"
        "/launches — List active launches\n"
        "/help — Show this message",
        parse_mode="Markdown",
    )


@router.message(Command("help"))
async def cmd_help(msg: Message):
    await cmd_start(msg)


@router.message(Command("launches"))
async def cmd_launches(msg: Message):
    async with aiohttp.ClientSession() as session:
        try:
            async with session.get(f"{BACKEND_URL}/launches") as resp:
                launches = await resp.json()
        except Exception:
            await msg.answer("⚠️ Backend unavailable. Try again later.")
            return

    if not launches:
        await msg.answer("No active launches yet.")
        return

    lines = []
    for l in launches[:10]:  # cap at 10 for readability
        migrated = "✅ Migrated" if l.get("migrated") else "🔥 Active"
        pct = int(int(l.get("xlmRaised", 0)) * 100 / max(int(l.get("targetXlm", 1)), 1))
        lines.append(
            f"*{l.get('name', '?')}* #{l.get('id')} — {migrated}\n"
            f"  Progress: {pct}% | Raised: {int(l.get('xlmRaised',0))//10_000_000} XLM"
        )

    await msg.answer("📋 *Active Launches*\n\n" + "\n\n".join(lines), parse_mode="Markdown")


# ── Event Polling ─────────────────────────────────────────────────────────────

seen_events: set[str] = set()

async def poll_and_notify():
    """Poll backend events and push notifications to the configured chat."""
    if not NOTIFY_CHAT_ID:
        return

    async with aiohttp.ClientSession() as session:
        while True:
            await asyncio.sleep(10)
            try:
                async with session.get(f"{BACKEND_URL}/launches") as resp:
                    launches = await resp.json()
            except Exception:
                continue

            for l in launches:
                lid = l.get("id")
                name = l.get("name", "?")
                target = int(l.get("targetXlm", 0)) // 10_000_000
                creator = str(l.get("creator", ""))[:8]

                created_key = f"created:{lid}"
                if created_key not in seen_events:
                    seen_events.add(created_key)
                    if lid is not None:  # skip on first run to avoid spam
                        await bot.send_message(
                            NOTIFY_CHAT_ID,
                            f"🚀 *New Launch Created*\n\nToken: {name}\nTarget: {target:,} XLM\nCreator: {creator}…",
                            parse_mode="Markdown",
                        )

                migrated_key = f"migrated:{lid}"
                if l.get("migrated") and migrated_key not in seen_events:
                    seen_events.add(migrated_key)
                    raised = int(l.get("xlmRaised", 0)) // 10_000_000
                    await bot.send_message(
                        NOTIFY_CHAT_ID,
                        f"🎉 *Launch Migrated!*\n\nToken: {name}\nRaised: {raised:,} XLM\nLiquidity added to Stellar DEX ✅",
                        parse_mode="Markdown",
                    )


async def main():
    asyncio.create_task(poll_and_notify())
    await dp.start_polling(bot)


if __name__ == "__main__":
    asyncio.run(main())
