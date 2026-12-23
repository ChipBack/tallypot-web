// Creates a wallet and pays into a real testnet collection through the web app,
// in a headless Chrome with a virtual passkey. See "Check a real payment" in
// the README. It spends test money, so CI does not run it.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  Asset,
  FeeBumpTransaction,
  rpc,
  TransactionBuilder,
} from "@stellar/stellar-sdk";
import { chromium, type Page } from "playwright-core";

const { COLLECTION_ID, OFFICER, WEB_URL = "http://localhost:3000" } =
  process.env;
const contractId = process.env.NEXT_PUBLIC_CONTRACT_ID;
const rpcUrl = process.env.NEXT_PUBLIC_RPC_URL;
const networkPassphrase = process.env.NEXT_PUBLIC_NETWORK_PASSPHRASE;
if (
  !COLLECTION_ID ||
  !OFFICER ||
  !contractId ||
  !rpcUrl ||
  !networkPassphrase
) {
  throw new Error("Set COLLECTION_ID, OFFICER and the values in .env.example");
}

const server = new rpc.Server(rpcUrl);

function stellar(...args: string[]): string {
  return execFileSync("stellar", args, {
    encoding: "utf8",
    stdio: "pipe", // Puts the CLI's own messages in the error if it fails.
  }).trim();
}

function callContract(...args: string[]): string {
  return stellar(
    ...["contract", "invoke", "--network", "testnet"],
    ...["--source", OFFICER!, "--id", contractId!, "--", ...args],
  );
}

async function balanceOf(address: string): Promise<bigint> {
  const { balanceEntry } = await server.getAssetBalance(
    address,
    Asset.native(),
    networkPassphrase,
  );
  return BigInt(balanceEntry?.amount ?? 0);
}

async function feePayer(hash: string): Promise<string> {
  const { status, ...details } = await server.getTransaction(hash);
  assert.equal(status, "SUCCESS");
  assert("envelopeXdr" in details);
  const transaction = TransactionBuilder.fromXdr(
    details.envelopeXdr,
    networkPassphrase!,
  );
  return transaction instanceof FeeBumpTransaction
    ? transaction.feeSource
    : transaction.source;
}

async function addPasskeyDevice(page: Page): Promise<void> {
  const devtools = await page.context().newCDPSession(page);
  await devtools.send("WebAuthn.enable");
  await devtools.send("WebAuthn.addVirtualAuthenticator", {
    options: {
      protocol: "ctap2",
      transport: "internal",
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
      automaticPresenceSimulation: true,
    },
  });
}

async function readAddress(page: Page): Promise<string> {
  const text = await page.getByText(/^C[A-Z2-7]{55}$/).textContent();
  assert(text);
  return text;
}

const { collection } = JSON.parse(
  callContract("get_collection", "--collection_id", COLLECTION_ID),
) as { collection: { group_id: number; amount: string } };

const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(90_000);
  await addPasskeyDevice(page);

  await page.goto(WEB_URL);
  await page.getByRole("button", { name: "Create a wallet" }).click();
  const address = await readAddress(page);
  console.log("Created wallet", address);

  await page.getByRole("button", { name: "Get test money" }).click();
  await page.getByText(/^9,\d{3}/).waitFor();
  console.log("Added test money");

  callContract(
    ...["add_members", "--officer", stellar("keys", "address", OFFICER)],
    ...["--group_id", String(collection.group_id)],
    ...["--addresses", JSON.stringify([address])],
  );
  console.log("Added to the group");

  const before = await balanceOf(address);
  await page.goto(`${WEB_URL}/collections/${COLLECTION_ID}`);
  await page.getByRole("button", { name: /^Pay/ }).click();
  await page.getByText("You have paid").waitFor();
  const receipt = await page
    .getByRole("link", { name: /receipt/ })
    .getAttribute("href");
  const hash = receipt?.split("/").at(-1);
  assert(hash);
  console.log("Paid", hash);

  assert.equal(
    before - (await balanceOf(address)),
    BigInt(collection.amount),
    "The balance must fall by exactly the payment",
  );
  console.log("Network fee paid by", await feePayer(hash));

  await page.getByRole("link", { name: /My wallet/ }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.getByRole("button", { name: "Sign in" }).click();
  assert.equal(await readAddress(page), address);
  console.log("Signed out and back in to the same wallet");
} finally {
  await browser.close();
}
