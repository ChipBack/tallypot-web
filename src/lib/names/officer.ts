import { readOperation } from "../calls/send";
import { retry } from "../reads";
import { rpcServer } from "../stellar";
import { transferXlm } from "../transfers";
import { loadKit } from "../wallet/kit";
import { NotKnownError, post, wakeBackend } from "./backend";

/** The backend hears of new groups, officers and members a few seconds later. */
const TRIES = 8;
const INTERVAL_MS = 4_000;
/** About 5 minutes, enough for the passkey and every try. It moves no money. */
const PROOF_LEDGERS = 60;

// Every call here asks for the person's passkey once. Only the first is for members too.

/** The group's code. All its officers and members get the same one. */
export async function getInvite(
  groupId: number,
  address: string,
): Promise<string> {
  return readCode(await askWithPasskey(groupId, address, "invite"));
}

/** A new code. The old one stops working, and the names stay. */
export async function replaceInvite(
  groupId: number,
  officer: string,
): Promise<string> {
  return readCode(await askWithPasskey(groupId, officer, "invite/replace"));
}

export async function removeName(
  groupId: number,
  officer: string,
  address: string,
): Promise<void> {
  await askWithPasskey(groupId, officer, "names/remove", { address });
}

function readCode(answer: unknown): string {
  const { code } = answer as { code?: unknown };
  if (typeof code !== "string") throw new Error("The backend sent no code");
  return code;
}

async function askWithPasskey(
  groupId: number,
  signer: string,
  path: string,
  details?: { address: string },
): Promise<unknown> {
  // First, so nobody confirms with their passkey for nothing.
  await wakeBackend();
  const proof = await signProof(signer);
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await post(groupId, path, { ...proof, ...details });
    } catch (error) {
      if (!(error instanceof NotKnownError) || attempt === TRIES) throw error;
      await new Promise((resolve) => setTimeout(resolve, INTERVAL_MS));
    }
  }
}

/**
 * Shows who is asking: a signed transfer of 0 XLM from their wallet to itself. It goes
 * to the backend, which only checks the signature, and never to the relay.
 */
async function signProof(
  signer: string,
): Promise<{ func: string; auth: string[] }> {
  const transaction = await retry(transferXlm(signer, signer, 0n).prepare);
  const { sequence } = await retry(() => rpcServer.getLatestLedger());
  const { kit } = await loadKit();
  const { func, auth } = readOperation(
    await kit.sign(transaction, { expiration: sequence + PROOF_LEDGERS }),
  );
  return {
    func: func.toXdr("base64"),
    auth: auth.map((entry) => entry.toXdr("base64")),
  };
}
