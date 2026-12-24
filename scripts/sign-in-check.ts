// Opens a wallet in a browser that has its passkey but has never seen it, as on a new
// phone or an iPhone's Home Screen. See "Check signing in on another device" in the
// README. CI does not run it.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { Person } from "./browser/person.ts";

const XLM = 10_000_000n;

const browser = await chromium.launch({ channel: "chrome" });
try {
  const mia = await Person.signUp(browser, "Mia");
  await mia.getTestMoney();

  const elsewhere = await mia.onNewDevice(browser);
  await elsewhere.click("Sign in");
  elsewhere.address = await elsewhere.readAddress();
  assert.equal(elsewhere.address, mia.address);
  await elsewhere.openWallet();
  await elsewhere.sees(/^9,\d{3}/);
  await elsewhere.screenshot("wallet-elsewhere");
  console.log("The same wallet opened in the other browser");

  console.log("Sending money from there");
  const friend = await Person.signUp(browser, "Friend");
  await elsewhere.open("/send");
  await elsewhere.page.getByLabel("Send to").fill(friend.address);
  await elsewhere.page.getByLabel("Amount in XLM").fill("5");
  await elsewhere.expectChange(-5n * XLM, async () => {
    await elsewhere.click("Continue");
    await elsewhere.confirm("Send 5 XLM", "was sent");
  });
} finally {
  await browser.close();
}
