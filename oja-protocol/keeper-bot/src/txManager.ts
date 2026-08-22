import { Contract, Wallet } from "ethers";

export async function sendAndWait(
  wallet: Wallet,
  contract: Contract,
  method: string,
  args: unknown[],
): Promise<string> {
  const tx = await contract.getFunction(method).apply(wallet, args);
  const receipt = await tx.wait();
  if (!receipt || receipt.status !== 1) {
    throw new Error(`Tx failed: ${tx.hash}`);
  }
  return tx.hash;
}
