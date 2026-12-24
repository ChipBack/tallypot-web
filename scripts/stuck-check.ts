// What people see when the fee service does not answer, and that nobody can send money
// twice because of it. See "Check a stuck payment" in the README. CI does not run it.
import assert from "node:assert/strict";
import { chromium, type Route } from "playwright-core";
import { Person } from "./browser/person.ts";
import { balanceOf } from "./browser/testnet.ts";

const XLM = 10_000_000n;
const RELAY = process.env.NEXT_PUBLIC_RELAY_URL!;
/** A signature lasts about 2.5 minutes, and we look a little longer. */
const SETTLED_MS = 240_000;

const browser = await chromium.launch({ channel: "chrome" });
try {
  const friend = await Person.signUp(browser, "Friend");
  await Promise.all([noAnswer(), refused(), lostReply(), lateArrival(), newWallet()]);

  /** The service is down: it says so, but that does not prove that nothing was sent. */
  async function refused() {
    const mia = await sender("Mia");
    const before = await balanceOf(mia.address);
    await mia.page.route(RELAY, fail);
    await send(mia, "5");
    await mia.sees("We do not know yet if this went through.");
    await mia.screenshot("stuck-1-unsure");

    // Even another amount has to wait, also after opening the app again.
    await mia.click("Close");
    await send(mia, "6");
    await mia.sees("We do not know yet if your earlier payment of 5 XLM");
    await mia.screenshot("stuck-2-earlier-unsure");
    await seesLate(mia, "did not go through, and nothing changed");
    await mia.screenshot("stuck-3-earlier-failed");
    assert.equal(await balanceOf(mia.address), before);

    await mia.page.unroute(RELAY);
    await mia.expectChange(-6n * XLM, () => mia.confirm("Send 6 XLM", "was sent"));
  }

  /** The service takes the call and never says anything. */
  async function noAnswer() {
    const max = await sender("Max");
    const before = await balanceOf(max.address);
    await max.page.route(RELAY, () => {});
    await send(max, "5");
    await max.sees("We do not know yet if this went through.");
    await seesLate(max, "This did not go through, and nothing changed.");
    await max.screenshot("stuck-4-failed");
    assert.equal(await balanceOf(max.address), before);
  }

  /** The call goes through, but the phone never gets the reply. */
  async function lostReply() {
    const ana = await sender("Ana");
    await ana.page.route(RELAY, async (route) => {
      await forward(route);
      await route.abort();
    });
    await ana.expectChange(-5n * XLM, async () => {
      await send(ana, "5");
      await ana.sees("5 XLM was sent.");
    });
    await ana.screenshot("stuck-5-lost-reply");
  }

  /** The call only goes through after the person has given up and closed the page. */
  async function lateArrival() {
    const ben = await sender("Ben");
    const before = await balanceOf(ben.address);
    const held = new Promise<Route>((resolve) => ben.page.route(RELAY, resolve));
    await send(ben, "5");
    const route = await held;
    await ben.sees("We do not know yet if this went through.");
    await ben.page.unroute(RELAY);
    await ben.open("/history");
    await forward(route);

    await send(ben, "5");
    await ben.sees("went through, so we sent nothing now");
    await ben.screenshot("stuck-6-earlier-sent");
    assert.equal(before - (await balanceOf(ben.address)), 5n * XLM);
  }

  /** No money is at stake, and trying again finishes the same wallet. */
  async function newWallet() {
    const zoe = await Person.arrive(browser, "Zoe");
    await zoe.page.route(RELAY, fail);
    await zoe.click("Create a wallet");
    await zoe.sees("your wallet is not ready yet");
    await zoe.screenshot("stuck-7-wallet");
    await zoe.page.unroute(RELAY);
    await zoe.click("Create a wallet");
    console.log(`Zoe finished wallet ${await zoe.readAddress()}`);
  }

  async function sender(name: string): Promise<Person> {
    const person = await Person.signUp(browser, name);
    await person.getTestMoney();
    return person;
  }

  async function send(from: Person, amount: string) {
    await from.open("/send");
    await from.page.getByLabel("Send to").fill(friend.address);
    await from.page.getByLabel("Amount in XLM").fill(amount);
    await from.click("Continue");
    const dialog = from.page.getByRole("dialog");
    await dialog.getByRole("button", { name: `Send ${amount} XLM` }).click();
  }
} finally {
  await browser.close();
}

function fail(route: Route): Promise<void> {
  return route.fulfill({
    status: 502,
    headers: { "access-control-allow-origin": "*" },
    json: { success: false, error: "x", data: { code: "RELAY_UNAVAILABLE" } },
  });
}

/** Sends the call to the real relay from here, so the page never hears about it. */
async function forward(route: Route): Promise<void> {
  const response = await fetch(RELAY, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: route.request().postData(),
  });
  const answer = (await response.json()) as { data?: { hash?: string } };
  assert(response.ok, JSON.stringify(answer));
  console.log(`Went through without the page knowing: ${answer.data?.hash}`);
}

async function seesLate({ name, page }: Person, text: string): Promise<void> {
  const start = Date.now();
  await page.getByText(text).waitFor({ timeout: SETTLED_MS });
  console.log(`${name}: "${text}" after ${Math.round((Date.now() - start) / 1000)} s more`);
}
