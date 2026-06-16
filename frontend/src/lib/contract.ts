import {
  Contract,
  SorobanRpc,
  TransactionBuilder,
  Networks,
  BASE_FEE,
  nativeToScVal,
  scValToNative,
} from "@stellar/stellar-sdk";
import type { Launch, BondingCurve } from "./types";

const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL ?? "https://soroban-testnet.stellar.org";
const CONTRACT_ID = process.env.NEXT_PUBLIC_CONTRACT_ID ?? "";
const NETWORK_PASSPHRASE = process.env.NEXT_PUBLIC_NETWORK === "mainnet"
  ? Networks.PUBLIC
  : Networks.TESTNET;

const server = new SorobanRpc.Server(RPC_URL);
const contract = new Contract(CONTRACT_ID);

export async function getLaunchCount(): Promise<number> {
  const result = await server.simulateTransaction(
    buildTx(contract.call("launch_count"))
  );
  return scValToNative((result as SorobanRpc.Api.SimulateTransactionSuccessResponse).result!.retval);
}

export async function getLaunch(id: number): Promise<Launch> {
  const result = await server.simulateTransaction(
    buildTx(contract.call("get_launch", nativeToScVal(id, { type: "u32" })))
  );
  return scValToNative((result as SorobanRpc.Api.SimulateTransactionSuccessResponse).result!.retval);
}

export async function getCurrentPrice(launchId: number): Promise<bigint> {
  const result = await server.simulateTransaction(
    buildTx(contract.call("current_price", nativeToScVal(launchId, { type: "u32" })))
  );
  return scValToNative((result as SorobanRpc.Api.SimulateTransactionSuccessResponse).result!.retval);
}

export async function getAllLaunches(): Promise<Launch[]> {
  const count = await getLaunchCount();
  return Promise.all(Array.from({ length: count }, (_, i) => getLaunch(i)));
}

function buildTx(operation: any) {
  return new TransactionBuilder(
    { accountId: () => "GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN", sequence: () => "0", incrementSequenceNumber: () => {} } as any,
    { fee: BASE_FEE, networkPassphrase: NETWORK_PASSPHRASE }
  )
    .addOperation(operation)
    .setTimeout(30)
    .build();
}
