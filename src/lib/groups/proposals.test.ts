import { describe, expect, it } from "vitest";
import {
  type Proposal,
  proposalProblem,
  proposalState,
  replaceableOfficers,
} from "./proposals";

const NOW = 1_000;
const group = { officers: ["ana", "ben", "max"] };
const proposal: Proposal = {
  proposer: "ana",
  old: "max",
  new: "zoe",
  expires_at: 1_000n,
};

describe("proposalState", () => {
  it("stays open up to and including its last second", () => {
    expect(proposalState(proposal, group, NOW)).toBe("open");
    expect(proposalState(proposal, group, NOW + 1)).toBe("expired");
  });

  it("is outdated once the officers have changed", () => {
    const after = { officers: ["ana", "ben", "zoe"] };
    expect(proposalState(proposal, after, NOW)).toBe("outdated");
    const joined = { officers: ["ana", "ben", "max", "zoe"] };
    expect(proposalState(proposal, joined, NOW)).toBe("outdated");
  });
});

describe("proposalProblem", () => {
  it("lets only an officer who is not part of it approve", () => {
    expect(proposalProblem(proposal, "ana")).toMatch(/You asked/);
    expect(proposalProblem(proposal, "max")).toMatch(/replace you/);
    expect(proposalProblem(proposal, "ben")).toBeUndefined();
  });
});

describe("replaceableOfficers", () => {
  it("leaves out the officer who asks", () => {
    expect(replaceableOfficers(group, "ana")).toEqual(["ben", "max"]);
  });
});
