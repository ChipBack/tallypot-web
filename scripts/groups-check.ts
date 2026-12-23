// Runs a group through the web app on testnet: create it, add members, open a
// collection and replace an officer. See "Check the group screens" in the
// README. CI does not run it, because it needs a relay and testnet.
import assert from "node:assert/strict";
import { Keypair } from "@stellar/stellar-sdk";
import { chromium } from "playwright-core";
import { Person } from "./browser/person.ts";
import { callContract, refusalCode } from "./browser/testnet.ts";

/** What the contract answers to someone who is not an officer. */
const NOT_OFFICER = 5;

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
  await ana.sees("We could not load the full list");
  await ana.screenshot("01-my-groups-backend-down");
  await ana.page.getByRole("link", { name: "Create a group" }).click();
  await ana.page.getByLabel("Group name").fill("é".repeat(33));
  await ana.page.getByLabel("Officer 2").fill(ana.address);
  await ana.page.getByLabel("Officer 3").fill("GABC");
  await ana.click("Continue");
  await ana.sees("That is too long");
  await ana.sees("That is your own address");
  await ana.sees("That is not a full Stellar address");
  await ana.screenshot("02-create-problems");
  const name = "Riverside street party";
  await ana.page.getByLabel("Group name").fill(name);
  await ana.page.getByLabel("Officer 2").fill(ben.address);
  await ana.page.getByLabel("Officer 3").fill(max.address);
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
  await addresses.fill(
    `${mia.address} ${ana.address} ${ben.address}, ${ben.address}`,
  );
  await ana.click("Check addresses");
  await ana.sees("Already a member");
  await ana.screenshot("09-members-checked");
  await ana.click("Continue with 2");
  await ana.screenshot("10-members-confirm");
  await ana.confirm("Add 2 members", "You added 2 members");
  await ana.closeDialog();
  assert.equal(readGroup().member_count, 22);
  await ana.sees("22 in total");
  await ana.click(/^Next$/);
  await ana.sees("21 to 22 of 22");
  await ana.screenshot("11-members-second-page");

  console.log("\nBen opens a collection");
  await ben.open(`/groups/${groupId}`);
  await ben.click("Open a collection");
  await ben.sees("60 seconds, for demos only");
  assert(await ben.page.getByLabel("3 days").isChecked());
  await ben.page.getByLabel("What the money is for").fill("Tents and lights");
  await ben.page.getByLabel("Each member pays").fill("5");
  await ben.page.getByLabel("Target").fill("120");
  await ben.sees("With 22 members, this can raise 110 XLM at most");
  await ben.screenshot("12-collection-warning");
  await ben.page.getByLabel("Target").fill("100");
  await ben.click("Continue");
  await ben.page.getByRole("dialog").waitFor();
  await ben.screenshot("13-collection-confirm");
  await ben.confirm("Open the collection", "The collection is open");
  await ben.closeDialog();
  await ben.page.getByRole("link", { name: /Tents and lights/ }).waitFor();
  await ben.screenshot("14-group-with-collection");
  await ben.page.getByRole("link", { name: /Tents and lights/ }).click();
  await ben.page.waitForURL(/\/collections\/\d+$/);
  await ben.page.getByRole("heading", { name: "Tents and lights" }).waitFor();
  const { collection } = callContract<{
    collection: Record<string, string | number>;
  }>("get_collection", { collection_id: Number(ben.page.url().split("/").at(-1)) });
  assert.equal(collection.group_id, groupId);
  assert.equal(String(collection.amount), "50000000");
  assert.equal(String(collection.target), "1000000000");
  assert.equal(String(collection.notice), String(3 * 86_400));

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
  await max.sees("You are not in this group");
  await seesNoOfficerButtons(max);
  await max.screenshot("20-removed-officer");
  await zoe.open(`/groups/${groupId}`);
  await zoe.page.getByRole("button", { name: "Add members" }).waitFor();

  await ana.open("/groups");
  await ana.page.getByRole("link", { name }).waitFor();
  await ana.screenshot("21-my-groups");
  await max.open("/groups");
  await max.sees("Opened in this browser");
  await max.screenshot("22-my-groups-removed-officer");
} finally {
  await browser.close();
}

async function seesNoOfficerButtons({ page }: Person): Promise<void> {
  const names = /Add members|Open a collection|Replace an officer|approve/;
  assert.equal(await page.getByRole("button", { name: names }).count(), 0);
}
