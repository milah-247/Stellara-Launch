import "dotenv/config";
import express from "express";
import cors from "cors";
import { getAllLaunches, getLaunch, getCurrentPrice, getLaunchCount } from "./soroban";
import { pollEvents, getEvents } from "./indexer";

const app = express();
app.use(cors());
app.use(express.json());

// Poll events every 6 seconds (1 Stellar ledger)
setInterval(pollEvents, 6_000);

// ── Routes ──────────────────────────────────────────────────────────────────

app.get("/health", (_req, res) => res.json({ ok: true }));

app.get("/launches", async (_req, res) => {
  try {
    const launches = await getAllLaunches();
    res.json(launches);
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

app.get("/launches/:id", async (req, res) => {
  try {
    const launch = await getLaunch(parseInt(req.params.id));
    const price = await getCurrentPrice(parseInt(req.params.id));
    res.json({ ...launch, price: price.toString() });
  } catch (e) {
    res.status(404).json({ error: "Launch not found" });
  }
});

app.get("/launches/:id/events", (req, res) => {
  res.json(getEvents(parseInt(req.params.id)));
});

app.get("/stats", async (_req, res) => {
  try {
    const launches = await getAllLaunches();
    const total = launches.length;
    const migrated = launches.filter((l: any) => l.migrated).length;
    const xlmRaised = launches.reduce((acc: bigint, l: any) => acc + BigInt(l.xlmRaised ?? 0), 0n);
    res.json({ total, migrated, xlmRaised: xlmRaised.toString() });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

const PORT = process.env.PORT ?? 3001;
app.listen(PORT, () => console.log(`Backend running on :${PORT}`));
