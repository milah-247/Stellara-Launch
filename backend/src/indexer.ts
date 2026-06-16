import { SorobanRpc, scValToNative } from "@stellar/stellar-sdk";

const server = new SorobanRpc.Server(process.env.RPC_URL ?? "https://soroban-testnet.stellar.org");

export interface IndexedEvent {
  type: string;
  launchId: number;
  data: Record<string, unknown>;
  ledger: number;
}

const CONTRACT_ID = process.env.CONTRACT_ID ?? "";
const events: IndexedEvent[] = [];
let lastLedger = 0;

export async function pollEvents(): Promise<void> {
  try {
    const resp = await server.getEvents({
      startLedger: lastLedger || undefined,
      filters: [{ type: "contract", contractIds: [CONTRACT_ID] }],
      limit: 100,
    });

    for (const e of resp.events) {
      const topic = e.topic.map(scValToNative);
      const val = scValToNative(e.value);
      events.push({ type: `${topic[0]}.${topic[1]}`, launchId: val[0], data: val, ledger: e.ledger });
    }

    if (resp.events.length > 0) {
      lastLedger = resp.events[resp.events.length - 1].ledger + 1;
    }
  } catch (err) {
    // RPC may not have events in test environment — silently skip
  }
}

export function getEvents(launchId?: number): IndexedEvent[] {
  return launchId != null ? events.filter((e) => e.launchId === launchId) : events;
}
