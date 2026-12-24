import { expect, it } from "vitest";
import { inviteMessage } from "./invite";

it("asks for a name or an address, depending on the link", () => {
  const withCode = inviteMessage("Choir", "https://x/groups/5#invite=abc", true);
  expect(withCode).toContain("1. Open https://x/groups/5#invite=abc\n");
  expect(withCode).toContain("Type your name.");
  const without = inviteMessage("Choir", "https://x/groups/5", false);
  expect(without).toContain("Copy your address");
  expect(without).not.toContain("Type your name.");
});
