// Runs invite links and names through the web app on testnet: save a name without a link,
// make one, join with it, add the person, show names, replace the link and remove a name. See "Check names and
// invite links" in the README. CI does not run it, because it needs the backend.
import assert from "node:assert/strict";
import { Keypair } from "@stellar/stellar-sdk";
import { chromium, type Request } from "playwright-core";
import { Person } from "./browser/person.ts";
import { callContract, officer } from "./browser/testnet.ts";

const SHARE = 50_000_000n;
const LONG_NAME = "W".repeat(40);
const { NEXT_PUBLIC_BACKEND_URL: backendUrl } = process.env;
assert(backendUrl, "Set NEXT_PUBLIC_BACKEND_URL");

const browser = await chromium.launch({ channel: "chrome" });
try {
  const [ada, ben] = await Promise.all(
    ["Officer Ada", "Officer Ben"].map((name) => Person.signUp(browser, name)),
  );
  assert(ada && ben);

  console.log("\nAda creates a group and is asked for a name");
  await ada.open("/groups/new");
  await ada.page.getByLabel("Group name").fill("Hilltop garden club");
  await ada.page.getByLabel("Officer 2").fill(ben.address);
  await ada.page.getByLabel("Officer 3").fill(officer);
  await ada.click("Continue");
  await ada.confirm("Create the group", "Your group is ready");
  await ada.closeDialog();
  await ada.page.waitForURL(/\/groups\/\d+$/);
  const path = new URL(ada.page.url()).pathname;
  const groupId = Number(path.split("/").at(-1));
  await ada.sees("Copy your address from the group page");
  const sent = recordRequests(ada);
  const proofs = () =>
    sent.filter((request) => request.url().endsWith(`${path}/invite`)).length;
  await saveName(ada, " ");
  await ada.sees("Type your name.");
  assert.equal(proofs(), 0);
  await ada.page.getByRole("textbox", { name: "Your name" }).fill("Ada");
  await ada.screenshot("01-your-name");
  await ada.page.route(`**${path}/join`, (route) => route.abort(), { times: 1 });
  await ada.click("Save my name");
  await ada.sees("We cannot reach our names service right now");
  await ada.click("Save my name");
  await ada.page.getByRole("heading", { name: "Your name is saved" }).waitFor();
  // The proof is a signed transfer, so it must only go where nobody sends it on. And
  // the second try did not need another one.
  assert.equal(proofs(), 1);
  assert(!sent.some((request) => request.url().endsWith("/relay")));
  const link = await readLink(ada);
  await ada.screenshot("02-link");

  console.log("\nBen saves a name too, and gets the same link");
  await ben.open(path);
  await saveName(ben, "Ben");
  await ben.sees("Your name is saved");
  assert.deepEqual(await readLink(ben), link);
  const officers = ben.page.getByRole("region", { name: "Officers" });
  for (const name of ["Ada", "Ben"]) {
    await officers.getByText(name, { exact: true }).waitFor({ timeout: 10_000 });
  }

  console.log("\nMia opens the link on a new device");
  const mia = await Person.arrive(browser, "Member Mia", path);
  await mia.sees("Create a wallet, then send its address");
  const seen = recordRequests(mia);
  await mia.page.goto(link.href);
  await mia.sees("Create a wallet or sign in, then type your name");
  assert.equal(new URL(mia.page.url()).hash, "");
  await mia.screenshot("03-invited");
  await mia.click("Create a wallet");
  await saveName(mia, "M".repeat(41));
  await mia.sees("That is too long");
  await mia.screenshot("04-name-problem");
  await saveName(mia, "Mia");
  await mia.sees("An officer still has to add you");
  const saved = mia.page.getByRole("region", { name: "Your name is saved" });
  mia.address = (await saved.getByText(/^C[A-Z2-7]{55}$/).textContent()) ?? "";
  await mia.screenshot("05-waiting");
  checkCodeStaysPrivate(seen, link.code);

  console.log("\nSomebody else also calls themselves Mia, and others try worse");
  const impostor = Keypair.random().publicKey();
  assert.equal(await join(impostor, "Mia"), "Mia");
  assert.equal(await join(impostor, "Ada"), "Mia"); // The first name stays.
  await join(Keypair.random().publicKey(), "<img src=x onerror=alert(1)>");
  await join(Keypair.random().publicKey(), "أمينة (you)");
  await join(Keypair.random().publicKey(), `Z${"\u0353\u0321\u030a".repeat(13)}`);
  await join(officer, LONG_NAME);

  console.log("\nAda makes one officer a member, and leaves the others out");
  await ada.open(path);
  await ada.click("Add officers as members");
  assert(
    await ada.page.getByRole("button", { name: "Pick who to add" }).last().isDisabled(),
  );
  await ada.page
    .getByRole("group", { name: "Who also wants to pay" })
    .getByLabel(officer)
    .check();
  await ada.screenshot("06-add-officers");
  await ada.click("Add 1 officer as a member");
  await ada.confirm("Add 1 member", "You added 1 member");
  await ada.closeDialog();
  await ada.sees("1 in total");

  console.log("\nAda adds the real Mia");
  await ada.open(path);
  await ada.sees("5 people want to join");
  await ada.sees("Someone else here uses this name too");
  await ada.sees("<img src=x onerror=alert(1)>");
  await ada.page.getByLabel(mia.address).check();
  await ada.screenshot("06-wants-to-join");
  await ada.click("Add the 1 you picked");
  const dialog = ada.page.getByRole("dialog");
  await dialog.getByText(mia.address).waitFor();
  await dialog.getByText("Mia", { exact: true }).waitFor();
  await dialog.getByText("Unchecked name").waitFor();
  await ada.screenshot("07-add-confirm");
  await ada.confirm("Add 1 member", "You added 1 member");
  await ada.closeDialog();
  await ada.sees("4 people want to join");
  const { member_count } = callContract<{ member_count: number }>("get_group", {
    group_id: groupId,
  });
  assert.equal(member_count, 2);

  console.log("\nMia pays, and the officers ask for a payout and approve it");
  const collectionId = callContract<number>("open_collection", {
    officer,
    group_id: groupId,
    title: "Seeds for spring",
    amount: String(SHARE),
    target: String(SHARE),
    deadline: Math.floor(Date.now() / 1000) + 3_600,
    notice: 60,
  });
  await mia.getTestMoney();
  await mia.openCollection(collectionId);
  await mia.expectChange(-SHARE, async () => {
    await mia.click("Pay 5 XLM");
    await mia.confirm("Pay 5 XLM", "You have paid");
  });
  await mia.closeDialog();
  await ada.openCollection(collectionId);
  await ada.click("Ask for a payout");
  await ada.page.getByLabel("Who gets the money").fill(mia.address);
  await ada.click(/^Use all/);
  await ada.page.getByLabel("What it is for").fill("Seeds");
  await ada.click("Continue");
  await ada.confirm("Ask for this payout", "Your request is in");
  await ada.closeDialog();
  await ben.openCollection(collectionId);
  await ben.click("Review and approve");
  const approval = ben.page.getByRole("dialog");
  await approval.getByText(mia.address).waitFor();
  await approval.getByText("Mia", { exact: true }).waitFor();
  await approval.getByText("Someone else here uses this name too").waitFor();
  await ben.screenshot("08-approve");
  await ben.confirm(/^Approve/, "Approved.");
  await ben.closeDialog();

  console.log("\nNames and officers show for people with the link only");
  await mia.openCollection(collectionId);
  await mia.sees("Nobody checks the names here");
  await mia.click("Show activity");
  await mia.sees(/^Ada \(C.{4}….{5}\) asked for a payout to Mia \(C.{4}….{5}\)/);
  await mia.sees(/^Ben \(C.{4}….{5}\) approved a payout to Mia \(C.{4}….{5}\)/);
  await mia.screenshot("09-names-on-collection");
  await fitsNarrowPhone(mia);
  await mia.open(path);
  await mia.sees(LONG_NAME);
  await fitsNarrowPhone(mia);
  const visitor = await Person.arrive(
    browser,
    "Visitor",
    `/collections/${collectionId}`,
  );
  await visitor.click("Show activity");
  await visitor.sees(/^C.{4}….{5} asked for a payout to C.{4}….{5}/);
  await seesNoNames(visitor);
  await visitor.screenshot("10-no-code");

  console.log("\nMia opens the collection on a new phone without the link");
  const phone = await mia.onNewDevice(browser);
  await phone.click("Sign in");
  await phone.page.getByRole("link", { name: "Menu" }).waitFor();
  await phone.openCollection(collectionId);
  await phone.page.getByRole("link", { name: "Show names on the group page" }).click();
  await phone.sees("Did you save a name before?");
  await phone.screenshot("10-member-without-code");
  await phone.click("Just show names");
  await phone.sees("Nobody checks the names here");
  assert.equal(await phone.page.getByText("Did you save a name").count(), 0);
  assert.equal(await phone.page.getByRole("button", { name: "Replace the link" }).count(), 0);

  console.log("\nMia sends Ben money and sees the name in the history");
  await mia.open("/history");
  const asked = recordRequests(mia);
  const namesAsked = () =>
    asked.filter((request) => request.url().endsWith("/names")).length;
  await mia.sees("Seeds for spring");
  assert.equal(namesAsked(), 0); // Only wallets have names, not collections.
  await mia.open("/send");
  await mia.page.getByLabel("Send to").fill(ben.address);
  await mia.page.getByLabel("Amount in XLM").fill("7.25");
  await mia.click("Continue");
  await mia.confirm("Send 7.25 XLM", /was sent/);
  await mia.page.goto("about:blank");
  await mia.open("/history");
  await mia.sees(/^To Ben C.{4}….{5}$/);
  assert(namesAsked() > 0);
  await mia.screenshot("10-my-money");
  await mia.page.route("**/names", (route) => route.abort());
  await mia.open("/history");
  await mia.sees(/^To C.{4}….{5}$/);
  await mia.page.unroute("**/names");

  console.log("\nAda replaces the link");
  await ada.open(path);
  await ada.click("Replace the link");
  await ada.screenshot("11-replace");
  await ada.click("Replace it now");
  await ada.sees("The old ones have stopped working");
  const newLink = await readLink(ada);
  assert.notEqual(newLink.code, link.code);
  await ada.screenshot("12-replaced");
  await ben.open(path);
  await ben.sees("Your invite link for this group has stopped working");
  await ben.click("Make an invite link");
  assert.deepEqual(await readLink(ben), newLink);
  await mia.open(path);
  await mia.sees("Your invite link for this group has stopped working");
  await seesNoNames(mia);
  await mia.screenshot("13-old-code");
  await visitor.page.goto(link.href);
  await visitor.sees("Your invite link for this group does not work");
  await seesNoNames(visitor);
  // The app on an iPhone's Home Screen never sees links, so people can paste them.
  await mia.open("/groups");
  await mia.page
    .getByLabel("Group number or invite link")
    .fill(`Join us on ChipBack. 1. Open ${newLink.href} 2. Create a wallet.`);
  await mia.page.getByRole("button", { name: "Open", exact: true }).click();
  await mia.sees("Nobody checks the names here");

  console.log("\nAda removes a name");
  await ada.click("Remove a name");
  await ada.page
    .getByRole("group", { name: "Whose name to remove" })
    .getByLabel(impostor)
    .check();
  await ada.screenshot("14-remove-name");
  await ada.click("Remove this name");
  await ada.sees("The name is gone");
  await ada.sees("3 people want to join");
  assert.equal(await ada.page.getByText(impostor).count(), 0);
  // Nobody shares Mia's name any more.
  assert.equal(await ada.page.getByText(/^Someone else here/).count(), 0);
  await ada.screenshot("15-removed");

  /** Joins without a browser. Returns the name that was kept. */
  async function join(address: string, name: string): Promise<string> {
    const response = await fetch(`${backendUrl}${path}/join`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: link.code, address, name }),
    });
    assert(response.ok, `Joining answered ${response.status}`);
    return ((await response.json()) as { name: string }).name;
  }
} finally {
  await browser.close();
}

async function saveName({ page }: Person, name: string): Promise<void> {
  await page.getByRole("textbox", { name: "Your name" }).fill(name);
  await page.getByRole("button", { name: "Save my name" }).click();
}

async function readLink({ page }: Person): Promise<{ href: string; code: string }> {
  const message = await page.getByText("#invite=").textContent();
  const [href, code] = /https?:\S+#invite=([\w-]+)/.exec(message ?? "") ?? [];
  assert(href && code);
  return { href, code };
}

async function seesNoNames({ page }: Person): Promise<void> {
  assert.equal(await page.getByText(/Unchecked name|Nobody checks/).count(), 0);
  assert.equal(await page.getByText("Mia", { exact: true }).count(), 0);
}

/** Nothing may make the page wider than a small phone. */
async function fitsNarrowPhone({ page }: Person): Promise<void> {
  const size = page.viewportSize();
  await page.setViewportSize({ width: 360, height: 740 });
  await page.waitForTimeout(500);
  const width = await page.evaluate("document.documentElement.scrollWidth");
  assert.equal(width, 360);
  if (size) await page.setViewportSize(size);
}

function recordRequests({ page }: Person): Request[] {
  const requests: Request[] = [];
  page.on("request", (request) => requests.push(request));
  return requests;
}

/** Only the backend may get the code, and never in an address that could be logged. */
function checkCodeStaysPrivate(requests: Request[], code: string): void {
  const having = requests.filter((request) =>
    JSON.stringify([request.headers(), request.postData()]).includes(code),
  );
  assert(having.length > 0);
  for (const request of having) assert(request.url().startsWith(backendUrl!));
  for (const request of requests) {
    // The link itself has it after the #, which browsers do not send.
    assert(!request.url().split("#")[0]!.includes(code));
  }
}
