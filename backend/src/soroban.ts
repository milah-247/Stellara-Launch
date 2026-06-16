import {
  Contract,
  SorobanRpc,
  Networks,
  TransactionBuilder,
  BASE_FEE,
  nativeToScVal,
  scValToNative,
  Keypair,
} from "@stellar/stellar-sdk";

const RPC_URL = process.env.RPC_URL ?? "https://soroban-testnet.stellar.org";
const CONTRACT_ID = process.env.CONTRACT_ID ?? "";
const NETWORK = process.env.NETWORK === "mainnet" ? Networks.PUBLIC : Networks.TESTNET;
const SOURCE_SECRET = process.env.SOURCE_SECRET ?? "";

const server = new SorobanRpc.Server(RPC_URL);
const contract = new Contract(CONTRACT_ID);

async function readView(method: string, ...args: any[]) {
  const keypair = SOURCE_SECRET ? Keypair.fromSecret(SOURCE_SECRET) : Keypair.random();
  const account = await server.getAccount(keypair.publicKey());
  const tx = new TransactionBuilder(account, { fee: BASE_FEE, networkPassphrase: NETWORK })
    .addOperation(contract.call(method, ...args))
    .setTimeout(30)
    .build();
  const result = await server.simulateTransaction(tx) as SorobanRpc.Api.SimulateTransactionSuccessResponse;
  return scValToNative(result.result!.retval);
}

export async function getLaunchCount(): Promise<number> {
  return readView("launch_count");
}

export async function getLaunch(id: number) {
  return readView("get_launch", nativeToScVal(id, { type: "u32" }));
}

export async function getCurrentPrice(id: number): Promise<bigint> {
  return readView("current_price", nativeToScVal(id, { type: "u32" }));
}

export async function getAllLaunches() {
  const count: number = await getLaunchCount();
  return Promise.all(Array.from({ length: count }, (_, i) => getLaunch(i)));
}
