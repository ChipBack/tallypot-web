// Runs a group through the web app on testnet: create it, add members, open a
// collection, replace an officer, then approve a payout and chip back. See
// "Check the group screens" in the README. CI does not run it, because it needs a
// relay and testnet.
import assert from "node:assert/strict";
import { Keypair, StrKey } from "@stellar/stellar-sdk";
import { chromium } from "playwright-core";
import { Person } from "./browser/person.ts";
import { callContract, refusalCode } from "./browser/testnet.ts";

/** What the contract answers to someone who is not an officer. */
const NOT_OFFICER = 5;
const SHARE = 50_000_000n;
/** A real address, but nobody has a wallet there. */
const EMPTY_ADDRESS = StrKey.encodeContract(Keypair.random().rawPublicKey());

interface Group {
  name: string;
  officers: string[];
  member_count: number;
}

const browser = await chromium.launch({ channel: "chrome" });
try {
  const [ana, ben, max, mia, zoe] = await Promise.all(
    [
      "Officer Ana",
      "Officer Ben",
      "Officer Max",
      "Member Mia",
      "New officer Zoe",
    ].map((name) => Person.signUp(browser, name)),
  );
  assert(ana && ben && max && mia && zoe);

  console.log("\nAna creates a group");
  await ana.open("/groups");
  await ana.sees("No groups yet");
  await ana.screenshot("01-no-groups");
  await ana.page.getByRole("link", { name: "Create a group" }).click();
  await ana.page.getByLabel("Group name").fill("é".repeat(33));
  await ana.page.getByLabel("Officer 2").fill(ana.address);
  await ana.page.getByLabel("Officer 3").fill("GABC");
  await ana.page.getByLabel("Officer 4").fill(EMPTY_ADDRESS);
  await ana.click("Continue");
  await ana.sees("That is too long");
  await ana.sees("That is your own address");
  await ana.sees("That is not a full Stellar address");
  await ana.sees("There is no wallet at that address yet");
  await ana.screenshot("02-create-problems");
  const name = "Riverside street party";
  await ana.page.getByLabel("Group name").fill(name);
  await ana.page.getByLabel("Officer 2").fill(ben.address);
  await ana.page.getByLabel("Officer 3").fill(max.address);
  await ana.page.getByLabel("Officer 4").fill("");
  await ana.screenshot("03-create");
  await ana.click("Continue");
  await ana.page.getByRole("dialog").waitFor();
  await ana.screenshot("04-create-confirm");
  await ana.confirm("Create the group", "Your group is ready");
  await ana.screenshot("05-created");
  await ana.closeDialog();
  await ana.page.waitForURL(/\/groups\/\d+$/);
  const groupId = Number(ana.page.url().split("/").at(-1));
  const readGroup = () =>
    callContract<Group>("get_group", { group_id: groupId });
  assert.deepEqual(readGroup(), {
    ...readGroup(),
    name,
    officers: [ana.address, ben.address, max.address],
    member_count: 0,
  });
  await ana.sees("Nobody has been added yet");
  await ana.screenshot("06-new-group");

  console.log("\nMia follows the invite");
  await mia.open(`/groups/${groupId}`);
  await mia.sees("You are not in this group");
  await mia.screenshot("07-invited");

  console.log("\nAna adds members");
  await ana.click("Add members");
  const addresses = ana.page.getByLabel("Wallet addresses");
  await addresses.fill(`${mia.address}, ${mia.address}\n${mia.address.slice(1)}`);
  await ana.click("Check addresses");
  await ana.sees("One entry is not right");
  await ana.screenshot("08-members-problems");
  const others = Array.from({ length: 19 }, () => Keypair.random().publicKey());
  await addresses.fill([mia.address, ...others].join("\n"));
  await ana.click("Check addresses");
  await ana.click("Continue with 20");
  await ana.confirm("Add 20 members", "You added 20 members");
  await ana.closeDialog();
  await ana.click("Add members");
  await addresses.fill(`${mia.address} ${ana.address}, ${ana.address}`);
  await ana.click("Add all the officers");
  await ana.click("Check addresses");
  await ana.sees("Already a member");
  await ana.screenshot("09-members-checked");
  await ana.click("Continue with 3");
  await ana.screenshot("10-members-confirm");
  await ana.confirm("Add 3 members", "You added 3 members");
  await ana.closeDialog();
  assert.equal(readGroup().member_count, 23);
  await ana.sees("23 in total");
  await ana.click(/^Next$/);
  await ana.sees("21 to 23 of 23");
  await ana.screenshot("11-members-second-page");

  console.log("\nBen opens a collection");
  await ben.open(`/groups/${groupId}`);
  await ben.click("Start a new collection");
  await ben.sees("60 seconds, for demos only");
  assert(await ben.page.getByLabel("3 days").isChecked());
  await ben.page.getByLabel("What the money is for").fill("Tents and lights");
  await ben.page.getByLabel("Each member pays").fill("5");
  await ben.page.getByLabel("Target").fill("120");
  await ben.sees("With 23 members, this can raise 115 XLM at most");
  await ben.screenshot("12-collection-warning");
  await ben.page.getByLabel("Target").fill("10");
  await ben.page.getByLabel("60 seconds").check();
  await ben.click("Continue");
  await ben.page.getByRole("dialog").waitFor();
  await ben.screenshot("13-collection-confirm");
  await ben.confirm("Start the collection", "The collection is open");
  await ben.screenshot("14-collection-opened");
  await ben.page.getByRole("link", { name: /Go to collection/ }).click();
  await ben.page.waitForURL(/\/collections\/\d+$/);
  const collectionId = Number(ben.page.url().split("/").at(-1));
  await ben.page.getByRole("heading", { name: "Tents and lights" }).waitFor();
  const { collection } = callContract<{
    collection: Record<string, string | number>;
  }>("get_collection", { collection_id: collectionId });
  assert.equal(collection.group_id, groupId);
  assert.equal(BigInt(collection.amount!), SHARE);
  assert.equal(BigInt(collection.target!), 2n * SHARE);
  assert.equal(Number(collection.notice), 60);
  await ben.page.getByText(/^Group: /).getByRole("link").click();
  await ben.page.waitForURL(`**/groups/${groupId}`);
  await ben.sees("Start a new collection"); // A group can have many.

  console.log("\nAna and Ben replace Max with Zoe");
  await ana.open(`/groups/${groupId}`);
  await ana.click("Replace an officer");
  await ana.click("Continue");
  await ana.sees("Pick the officer to replace");
  await ana.page.getByLabel(max.address).check();
  await ana.page.getByLabel("New officer's wallet address").fill(zoe.address);
  await ana.screenshot("15-replace-officer");
  await ana.click("Continue");
  await ana.confirm("Ask for this change", "Your request is in");
  await ana.closeDialog();
  await ana.sees("You asked for this");
  await ana.screenshot("16-replace-asked");
  await max.open(`/groups/${groupId}`);
  await max.sees("This would replace you");
  await max.screenshot("17-replace-you");
  await mia.open(`/groups/${groupId}`);
  await mia.sees("Needs a second officer");
  await mia.sees("Only an officer of this group can start");
  await seesNoOfficerButtons(mia);
  await mia.screenshot("18-member");
  await ben.open(`/groups/${groupId}`);
  await ben.click("Review and approve");
  await ben.sees("loses all their rights at once");
  await ben.screenshot("19-replace-confirm");
  await ben.confirm("Replace the officer", "The new officer has taken over");
  await ben.closeDialog();

  assert.deepEqual(readGroup().officers, [
    ana.address,
    ben.address,
    zoe.address,
  ]);
  const changeByMax = {
    officer: max.address,
    group_id: groupId,
    addresses: [max.address],
  };
  assert.equal(await refusalCode("add_members", changeByMax), NOT_OFFICER);
  assert.equal(
    await refusalCode("propose_officer_change", {
      officer: max.address,
      group_id: groupId,
      old: ana.address,
      new: max.address,
    }),
    NOT_OFFICER,
  );
  console.log("The contract refuses Max, who is no longer an officer");
  assert.equal(
    await refusalCode("add_members", { ...changeByMax, officer: zoe.address }),
    undefined,
  );
  await max.open(`/groups/${groupId}`);
  // He is still a member, so he sees the invite but no officer buttons.
  await max.sees("Invite people");
  await seesNoOfficerButtons(max);
  await max.screenshot("20-removed-officer");

  console.log("\nZoe finds the group she never opened, and approves a payout");
  await Promise.all([ana, mia].map((member) => member.getTestMoney()));
  for (const member of [ana, mia]) {
    await member.openCollection(collectionId);
    await member.expectChange(-SHARE, async () => {
      await member.click("Pay 5 XLM");
      await member.confirm("Pay 5 XLM", "You have paid");
    });
    await member.closeDialog();
  }
  await ana.click("Ask for a payout");
  await ana.page.getByLabel("Who gets the money").fill(ben.address);
  await ana.click(/^Use all/);
  await ana.page.getByLabel("What it is for").fill("Tent hire");
  await ana.click("Continue");
  await ana.confirm("Ask for this payout", "Your request is in");
  await ana.closeDialog();

  await zoe.open("/groups");
  await zoe.sees("You are an officer");
  await zoe.screenshot("21-my-groups");
  await zoe.page.getByRole("link", { name }).click();
  await zoe.page.getByRole("button", { name: "Add members" }).waitFor();
  await zoe.screenshot("22-new-officer");
  await zoe.page.getByRole("link", { name: /Tents and lights/ }).click();
  await zoe.click("Review and approve");
  await zoe.confirm(/^Approve/, "Approved.");
  await zoe.closeDialog();
  await mia.openCollection(collectionId);
  await mia.expectChange(SHARE, async () => {
    await mia.click("Chip back 5 XLM");
    await mia.confirm("Chip back 5 XLM", "is back in your wallet");
  });
  await mia.closeDialog();
  // It depends on whether this contract closes a collection below its target.
  await mia.sees(/This payout will fail|can never be sent/);
  await mia.screenshot("23-chipped-back");

  await max.open("/groups");
  await max.sees("You are a member");
  assert.equal(await max.page.getByText("You are an officer").count(), 0);
  await max.screenshot("24-my-groups-removed-officer");
} finally {
  await browser.close();
}

async function seesNoOfficerButtons({ page }: Person): Promise<void> {
  const names = /Add members|Start a new collection|Replace an officer|approve/;
  assert.equal(await page.getByRole("button", { name: names }).count(), 0);
}
