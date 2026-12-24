import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import type { Browser, BrowserContext, Page } from "playwright-core";
import { balanceOf, confirmTransaction } from "./testnet.ts";

const { SCREENSHOTS, WEB_URL = "http://localhost:3000" } = process.env;
const PHONE = { width: 390, height: 844 };
const DESKTOP = { width: 1280, height: 900 };

/** Someone using the app on their own device, with their own passkey. */
export class Person {
  readonly name: string;
  readonly page: Page;
  address = "";

  private constructor(name: string, page: Page) {
    this.name = name;
    this.page = page;
  }

  /** Opens the app on a new device, or a given one, and creates a wallet. */
  static async signUp(
    device: Browser | BrowserContext,
    name: string,
  ): Promise<Person> {
    const context =
      "newContext" in device
        ? await device.newContext({ viewport: PHONE })
        : device;
    const page = await context.newPage();
    page.setDefaultTimeout(90_000);
    await addPasskeyDevice(page);
    const person = new Person(name, page);
    await page.goto(WEB_URL);
    await page.getByRole("button", { name: "Create a wallet" }).click();
    person.address = await person.readAddress();
    console.log(`${name} created wallet ${person.address}`);
    return person;
  }

  async readAddress(): Promise<string> {
    // The menu appears once the wallet is open.
    await this.page.getByRole("button", { name: "Menu" }).waitFor();
    await this.page.goto(`${WEB_URL}/address`);
    const text = await this.page.getByText(/^C[A-Z2-7]{55}$/).textContent();
    assert(text);
    return text;
  }

  async getTestMoney(): Promise<void> {
    await this.openWallet();
    await this.page.getByRole("button", { name: "Get test money" }).click();
    await this.page.getByText(/^9,\d{3}/).first().waitFor();
  }

  async open(path: string): Promise<void> {
    await this.page.goto(WEB_URL + path);
    await this.page.getByRole("heading", { level: 1 }).waitFor();
  }

  openCollection(id: number): Promise<void> {
    return this.open(`/collections/${id}`);
  }

  async openWallet(): Promise<void> {
    await this.page.goto(WEB_URL);
    await this.page.getByRole("heading", { name: "My wallet" }).waitFor();
  }

  /** Confirms the open dialog and waits for `result`. Returns the hash. */
  async confirm(
    button: string | RegExp,
    result: string | RegExp,
  ): Promise<string> {
    const dialog = this.page.getByRole("dialog");
    await dialog.getByRole("button", { name: button }).click();
    await dialog.getByText(result).waitFor();
    const receipt = await dialog
      .getByRole("link", { name: /receipt/ })
      .getAttribute("href");
    const hash = receipt?.split("/").at(-1);
    assert(hash);
    const feePayer = await confirmTransaction(hash);
    assert.notEqual(feePayer, this.address);
    const text = await dialog.getByText(result).first().textContent();
    console.log(`${this.name}: ${text?.trim()} ${hash}`);
    return hash;
  }

  async closeDialog(): Promise<void> {
    await this.page.getByRole("button", { name: "Done" }).click();
  }

  click(button: string | RegExp): Promise<void> {
    return this.page.getByRole("button", { name: button }).click();
  }

  async sees(text: string | RegExp): Promise<void> {
    await this.page.getByText(text).first().waitFor();
  }

  /** Runs `action` and checks how much the wallet's balance changed. */
  async expectChange(
    stroops: bigint,
    action: () => Promise<unknown>,
  ): Promise<void> {
    const before = await balanceOf(this.address);
    await action();
    assert.equal((await balanceOf(this.address)) - before, stroops);
  }

  /** Saves the page at phone and desktop size if SCREENSHOTS is set. */
  async screenshot(name: string): Promise<void> {
    if (!SCREENSHOTS) return;
    mkdirSync(SCREENSHOTS, { recursive: true });
    const hasDialog = await this.page.getByRole("dialog").isVisible();
    for (const [size, viewport] of Object.entries({ DESKTOP, PHONE })) {
      await this.page.setViewportSize(viewport);
      await this.page.waitForTimeout(500); // Let the page draw at its new size.
      await this.page.screenshot({
        path: join(SCREENSHOTS, `${name}-${size.toLowerCase()}.png`),
        fullPage: !hasDialog,
      });
    }
  }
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
