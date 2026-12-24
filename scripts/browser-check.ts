// Runs the whole ChipBack story on testnet through the web app, in a headless
// Chrome where every person has their own virtual passkey. See "Check the whole
// app" in the README. It spends test money, so CI does not run it.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { Person } from "./browser/person.ts";
import {
  balanceOf,
  callContract,
  officer,
  xlmContractId,
} from "./browser/testnet.ts";

const XLM = 10_000_000n;
const SHARE = 5n * XLM;
/** Long enough for one person to pay before the deadline. */
const SHORT_DEADLINE_SECONDS = 120;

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
  const openCollection = (
    title: string,
    seconds: number,
    target = 3n * SHARE,
  ) =>
    callContract<number>("open_collection", {
      officer,
      group_id: groupId,
      title,
      amount: String(SHARE),
      target: String(target),
      deadline: String(Math.floor(Date.now() / 1000) + seconds),
      notice: "60",
    });

  const missed = openCollection("New goal nets", SHORT_DEADLINE_SECONDS);
  await mia.openCollection(missed);
  await mia.sees("No network fee");
  await mia.screenshot("01-open-before-paying");
  await payInto(mia, missed);

  /** Everyone pays, so the collection reaches its target. */
  async function openFunded(title: string, target?: bigint): Promise<number> {
    const id = openCollection(title, 86_400, target);
    await payInto(mia!, id);
    await payInto(max!, id);
    callContract("pay", { member: officer, collection_id: id });
    return id;
  }

  console.log("\nAn honest payout");
  const honest = await openFunded("Bus hire for the final");
  await requestPayout(honest, ben.address, "6", "Bus deposit");
  await ben.openCollection(honest);
  // Ben would be paid, so he cannot approve.
  await ben.sees("You would be paid");
  await ben.screenshot("02-request-payee-cannot-approve");
  await ana.sees("You asked for this");
  await ana.screenshot("03-request-by-me");
  await ana.click("Cancel this request");
  await ana.confirm("Cancel the payout", "The payout is cancelled.");
  await ana.closeDialog();

  await requestPayout(honest, max.address, "6", "Bus deposit");
  await approvePayout(honest);
  await max.openCollection(honest);
  await max.sees("The wait is over");
  await max.screenshot("04-ready");
  await max.expectChange(6n * XLM, async () => {
    await max.click("Send payment");
    await max.confirm("Send payment", "was sent");
  });
  await max.closeDialog();
  await max.sees("Payout sent");
  await max.screenshot("05-paid");

  console.log("\nTwo officers try to take everything");
  // One of them can leave without taking it below this target.
  const theft = await openFunded("Bus hire, second try", 2n * SHARE);
  await requestPayout(theft, ana.address, "all", "Costs");
  await approvePayout(theft);
  await mia.openCollection(theft);
  await mia.sees("All the money in this collection");
  await mia.screenshot("06-waiting-payer");
  await mia.expectChange(SHARE, async () => {
    await mia.click("Chip back 5 XLM");
    await mia.screenshot("07-chip-back-confirm");
    await mia.confirm("Chip back 5 XLM", "is back in your wallet");
    await mia.screenshot("08-chip-back-done");
  });
  await mia.closeDialog();
  await mia.sees("This payout will fail");
  await mia.screenshot("09-after-chip-back");
  await max.openCollection(theft);
  await max.page.getByRole("button", { name: "Send payment" }).waitFor();
  await max.screenshot("10-ready-will-fail");
  await ana.expectChange(0n, async () => {
    await max.click("Send payment");
    await max.confirm("Send payment", "The payout failed");
  });
  await max.closeDialog();
  await max.sees("Payout failed");
  await max.screenshot("11-failed");
  const { collection } = callContract<{ collection: { balance: string } }>(
    "get_collection",
    { collection_id: theft },
  );
  assert.equal(BigInt(collection.balance), 2n * SHARE);

  console.log("\nA refund after a missed target");
  await mia.openCollection(missed);
  // The backend sends it, usually before anybody could press the button.
  await mia.sees("You were refunded 5 XLM");
  await mia.screenshot("13-refunded");

  console.log("\nSending money out");
  const before = await balanceOf(max.address);
  await mia.openWallet();
  await mia.screenshot("14-wallet");
  await mia.openMenu();
  await mia.screenshot("15-menu");
  await mia.page.getByRole("link", { name: "Send money" }).click();
  await mia.page.getByLabel("Send to").fill(max.address);
  await mia.page.getByLabel("Amount in XLM").fill("7.25");
  await mia.screenshot("16-send-money");
  await mia.expectChange(-(725n * XLM) / 100n, async () => {
    await mia.click("Continue");
    await mia.page.getByRole("dialog").waitFor();
    await mia.screenshot("17-send-money-confirm");
    await mia.confirm("Send 7.25 XLM", "was sent");
  });
  await mia.closeDialog();
  assert.equal((await balanceOf(max.address)) - before, (725n * XLM) / 100n);

  console.log("\nBoth wallets see it in their history");
  await seesInHistory(mia, `To ${short(max)}`, "−7.25 XLM");
  await seesInHistory(mia, "Bus hire for the final", "−5 XLM");
  await mia.screenshot("18-history-sent");
  await seesInHistory(max, `From ${short(mia)}`, "+7.25 XLM");
  await max.screenshot("19-history-received");

  await mia.openMenu();
  await mia.click("Sign out");
  await mia.click("Sign in");
  assert.equal(await mia.readAddress(), mia.address);
  console.log("Mia signed out and back in to the same wallet");

  /** How the app shortens an address in a list. */
  function short({ address }: Person): string {
    return `${address.slice(0, 5)}…${address.slice(-5)}`;
  }

  async function seesInHistory(who: Person, what: string, amount: string) {
    await who.open("/history");
    const row = who.page.getByRole("listitem").filter({ hasText: what });
    await row.getByText(amount, { exact: true }).waitFor();
    await row.getByRole("link", { name: /Receipt/ }).waitFor();
  }

  async function payInto(member: Person, id: number) {
    await member.openCollection(id);
    await member.expectChange(-SHARE, async () => {
      await member.click("Pay 5 XLM");
      await member.confirm("Pay 5 XLM", "You have paid");
    });
    await member.closeDialog();
  }

  /** Ana asks. An amount of "all" uses the button for the whole pot. */
  async function requestPayout(
    id: number,
    payee: string,
    amount: string,
    note: string,
  ) {
    const { page } = ana!;
    await ana!.openCollection(id);
    await ana!.click("Ask for a payout");
    await page.getByLabel("Who gets the money").fill(payee);
    if (amount === "all") await ana!.click(/^Use all/);
    else await page.getByLabel("Amount in XLM").fill(amount);
    await page.getByLabel("What it is for").fill(note);
    await ana!.screenshot("20-request-form");
    await ana!.click("Continue");
    await page.getByRole("dialog").waitFor();
    await ana!.screenshot("21-request-confirm");
    await ana!.confirm("Ask for this payout", "Your request is in");
    await ana!.closeDialog();
  }

  async function approvePayout(id: number) {
    await ben!.openCollection(id);
    await ben!.click("Review and approve");
    await ben!.screenshot("22-approve-confirm");
    await ben!.confirm(/^Approve/, "Approved.");
    await ben!.closeDialog();
    await ben!.sees("This payout can leave in");
    await ben!.screenshot("23-waiting-officer");
  }
} finally {
  await browser.close();
}
