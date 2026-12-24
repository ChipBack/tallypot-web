// Turns on payout alerts in the web app, approves a payout on testnet, and waits
// for the real alert to arrive through Google's push service. See "Check the
// alerts" in the README. CI does not run it.
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright-core";
import { Person } from "./browser/person.ts";
import {
  balanceOf,
  callContract,
  officer,
  xlmContractId,
} from "./browser/testnet.ts";

const { WEB_URL = "http://localhost:3000" } = process.env;
const SHARE = 50_000_000n;
const WAIT_SECONDS = 90;

const browser = await chromium.launch({ channel: "chrome" });
// Private windows cannot get alerts, so Mia uses a normal profile. Playwright also
// turns off Chrome's connection to the push service, unless told not to.
const profile = mkdtempSync(join(tmpdir(), "chipback-alerts-"));
const phone = await chromium.launchPersistentContext(profile, {
  channel: "chrome",
  ignoreDefaultArgs: ["--disable-background-networking"],
});
try {
  await phone.grantPermissions(["notifications"], { origin: WEB_URL });
  const [ana, mia] = await Promise.all([
    Person.signUp(browser, "Officer Ana"),
    Person.signUp(phone, "Member Mia"),
  ]);
  await mia.getTestMoney();

  const groupId = callContract<number>("create_group", {
    creator: officer,
    name: "Community football club",
    token: xlmContractId,
    officers: [officer, ana.address, mia.address],
  });
  callContract("add_members", {
    officer,
    group_id: groupId,
    addresses: [mia.address, officer],
  });
  const collection = callContract<number>("open_collection", {
    officer,
    group_id: groupId,
    title: "Bus hire for the final",
    amount: String(SHARE),
    target: String(2n * SHARE),
    deadline: String(Math.floor(Date.now() / 1000) + 86_400),
    notice: String(WAIT_SECONDS),
  });

  console.log("\nMia pays and turns on alerts");
  await mia.openCollection(collection);
  await mia.click("Pay 5 XLM");
  await mia.confirm("Pay 5 XLM", "You have paid");
  await mia.closeDialog();
  await mia.sees("Know before the money leaves");
  await mia.screenshot("01-offer");
  await mia.click("Turn on alerts");
  await mia.sees("We will alert this device");
  await mia.screenshot("02-on");
  await mia.open("/alerts");
  await mia.sees("Alerts are on for this device");
  await mia.screenshot("03-alerts-page");
  callContract("pay", { member: officer, collection_id: collection });

  console.log("\nTwo officers approve a payout");
  const payout = callContract<number>("request_payout", {
    officer,
    collection_id: collection,
    payee: officer, // Ana could not approve a payout to herself.
    amount: String(SHARE),
    note: "Bus deposit",
  });
  await ana.openCollection(collection);
  await ana.click("Review and approve");
  await ana.confirm(/^Approve/, "Approved.");
  await ana.closeDialog();
  const link = `/collections/${collection}?payout=${payout}`;
  assert.deepEqual(await alert(`payout-${payout}-approved`), {
    title: "Payout approved",
    url: link,
  });
  assert.deepEqual(await alert(`payout-${payout}-reminder`), {
    title: "Last chance to chip back",
    url: link,
  });

  console.log("\nMia chips back from the page the alert opens");
  await mia.open(link);
  const before = await balanceOf(mia.address);
  await mia.click("Chip back 5 XLM");
  await mia.confirm("Chip back 5 XLM", "is back in your wallet");
  assert.equal((await balanceOf(mia.address)) - before, SHARE);
  await mia.closeDialog();

  console.log("\nSigning out turns off alerts");
  await mia.click("Menu");
  await mia.sees("This also turns off alerts on this device.");
  await mia.screenshot("04-sign-out");
  await mia.click("Sign out");
  await mia.page.getByRole("button", { name: "Sign in" }).waitFor();
  assert.equal(await subscribed(), false);
  await mia.click("Sign in");
  await mia.click("Menu"); // It appears once the wallet is open.
  await mia.open("/alerts");
  await mia.page.getByRole("button", { name: "Turn on alerts" }).waitFor();

  /** Waits until the alert is showing, and returns what a tap would open. */
  async function alert(tag: string) {
    const deadline = Date.now() + (WAIT_SECONDS + 30) * 1000;
    for (;;) {
      const shown = await mia.page.evaluate(async (wanted) => {
        const worker = await navigator.serviceWorker.ready;
        const [found] = await worker.getNotifications({ tag: wanted });
        return found && { title: found.title, body: found.body, data: found.data };
      }, tag);
      if (shown) {
        console.log(`${shown.title}: ${shown.body}`);
        return { title: shown.title, url: shown.data.url };
      }
      assert(Date.now() < deadline, `No alert ${tag}`);
      await mia.page.waitForTimeout(1_000);
    }
  }

  function subscribed(): Promise<boolean> {
    return mia.page.evaluate(async () => {
      const worker = await navigator.serviceWorker.ready;
      return (await worker.pushManager.getSubscription()) !== null;
    });
  }
} finally {
  await Promise.all([browser.close(), phone.close()]);
  rmSync(profile, { recursive: true, force: true });
}
