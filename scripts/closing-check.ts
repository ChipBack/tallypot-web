// On testnet, through the web app: one member chips back, which closes the
// collection, and the others get their money back. See "Check closing a
// collection" in the README.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { Person } from "./browser/person.ts";
import {
  callContract,
  officer,
  refusalCode,
  xlmContractId,
} from "./browser/testnet.ts";

const XLM = 10_000_000n;
const SHARE = 10n * XLM;
const COLLECTION_CLOSED = 13;

const browser = await chromium.launch({ channel: "chrome" });
try {
  const [ana, ben, mia, max] = await Promise.all(
    ["Officer Ana", "Officer Ben", "Member Mia", "Member Max"].map((name) =>
      Person.signUp(browser, name),
    ),
  );
  assert(ana && ben && mia && max);
  await Promise.all([mia, max].map((member) => member.getTestMoney()));
  const groupId = callContract<number>("create_group", {
    creator: officer,
    name: "Community football club",
    token: xlmContractId,
    officers: [officer, ana.address, ben.address],
  });
  callContract("add_members", {
    officer,
    group_id: groupId,
    addresses: [mia.address, max.address, officer],
  });

  console.log("\nThree members reach the target");
  const id = await openFunded("Bus hire for the final");
  await approvePayout(id, "all");

  console.log("\nMia chips back, which closes the collection");
  await mia.openCollection(id);
  await mia.sees("This payout can leave in");
  await mia.screenshot("02-waiting");
  await mia.expectChange(SHARE, async () => {
    await mia.click("Chip back 10 XLM");
    await mia.sees("This will close the collection.");
    await mia.screenshot("03-chip-back-warning");
    await mia.confirm("Chip back 10 XLM", "is back in your wallet");
  });
  await mia.closeDialog();
  await seesClosed(mia);
  await mia.screenshot("04-closed-for-who-left");

  console.log("\nThe officers cannot ask again");
  await ana.openCollection(id);
  await seesClosed(ana);
  await ana.screenshot("05-closed-for-officer");
  const request = { officer, collection_id: id, payee: ana.address, note: "Again" };
  assert.equal(
    await refusalCode("request_payout", { ...request, amount: 2n * SHARE }),
    COLLECTION_CLOSED,
  );
  await ana.open(`/groups/${groupId}`);
  await ana.page.getByRole("link", { name: /Closed$/ }).waitFor();
  await ana.screenshot("06-group");

  console.log("\nThe others get their money back");
  await max.openCollection(id);
  await max.sees("and can get all of it back");
  await max.screenshot("07-closed-for-member");
  await max.expectChange(SHARE, async () => {
    await max.click("Get my refund");
    await max.confirm("Refund 10 XLM", "is back in your wallet");
  });
  await max.closeDialog();
  await max.sees("You were refunded 10 XLM");
  await max.click("Refund 10 XLM");
  await max.confirm("Refund 10 XLM", "went back to the person who paid");
  await max.closeDialog();
  await max.sees("so everyone got their share back");
  // Now only the history knows how much it was.
  await max.sees("You were refunded 10 XLM");
  await max.click("Show activity");
  await max.sees("got a refund");
  await max.screenshot("08-everyone-refunded");

  console.log("\nSome of the money is spent before a collection closes");
  const spent = await openFunded("Bus hire, second try");
  await approvePayout(spent, "6");
  await max.openCollection(spent);
  await max.click("Send payment");
  await max.confirm("Send payment", "was sent");
  await max.closeDialog();
  await approvePayout(spent, "all");
  await mia.openCollection(spent);
  await mia.expectChange(8n * XLM, async () => {
    await mia.click("Chip back 8 XLM");
    await mia.sees("This will close the collection.");
    await mia.confirm("Chip back 8 XLM", "is back in your wallet");
  });
  await mia.closeDialog();
  await seesClosed(mia);
  await max.openCollection(spent);
  await max.sees("some of the money was already spent");
  await max.screenshot("09-spent-before-closing");
  await max.expectChange(8n * XLM, async () => {
    await max.click("Get my refund");
    await max.confirm("Refund 8 XLM", "is back in your wallet");
  });
  await max.closeDialog();
  await max.sees("You were refunded 8 XLM");
  await max.screenshot("10-spent-refunded");

  async function openFunded(title: string): Promise<number> {
    const collection = callContract<number>("open_collection", {
      officer,
      group_id: groupId,
      title,
      amount: String(SHARE),
      target: String(3n * SHARE),
      deadline: String(Math.floor(Date.now() / 1000) + 86_400),
      notice: "60",
    });
    console.log(`Collection ${collection}`);
    for (const member of [mia!, max!]) {
      await member.openCollection(collection);
      await member.click("Pay 10 XLM");
      await member.sees("the collection closes");
      await member.screenshot("01-pay");
      await member.confirm("Pay 10 XLM", "You have paid");
      await member.closeDialog();
    }
    callContract("pay", { member: officer, collection_id: collection });
    return collection;
  }

  /** Ana asks for the money and Ben approves it. */
  async function approvePayout(collection: number, amount: string) {
    const { page } = ana!;
    await ana!.openCollection(collection);
    await ana!.click("Ask for a payout");
    await page.getByLabel("Who gets the money").fill(ana!.address);
    if (amount === "all") await ana!.click(/^Use all/);
    else await page.getByLabel("Amount in XLM").fill(amount);
    await page.getByLabel("What it is for").fill("Costs");
    await ana!.click("Continue");
    await ana!.confirm("Ask for this payout", "Your request is in");
    await ana!.closeDialog();
    await ben!.openCollection(collection);
    await ben!.click("Review and approve");
    await ben!.confirm(/^Approve/, "Approved.");
    await ben!.closeDialog();
  }
} finally {
  await browser.close();
}

/** The page says why it closed, and offers no payment or payout. */
async function seesClosed({ page }: Person): Promise<void> {
  await page.getByText("This collection is closed.").waitFor();
  await page.getByText("can never be sent").waitFor();
  // The buttons depend on who is looking.
  await page.getByText("Looking up your payment").waitFor({ state: "hidden" });
  assert.equal(await page.getByRole("timer").count(), 0);
  const names = /^Pay|Ask for a payout|approve|Send payment|^Chip back/;
  assert.equal(await page.getByRole("button", { name: names }).count(), 0);
}
