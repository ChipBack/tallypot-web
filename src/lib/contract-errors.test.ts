import { describe, expect, it } from "vitest";
import {
  contractErrorCode,
  contractErrorMessage,
  contractErrorName,
} from "./contract-errors";
import { Error as ContractErrors } from "./contract/types";

describe("contract errors", () => {
  it.each(Object.entries(ContractErrors))(
    "explains error %s (%o)",
    (code, { message: name }) => {
      expect(contractErrorName(Number(code))).toBe(name);
      expect(contractErrorMessage(Number(code))).not.toContain(
        "The contract refused this",
      );
    },
  );

  it.each(["CollectionClosed", "NotRefundable"])(
    "%s fits both a missed target and a closed collection",
    (name) => {
      const [code] = Object.entries(ContractErrors).find(
        ([, { message }]) => message === name,
      )!;
      expect(contractErrorMessage(Number(code))).not.toContain("deadline");
    },
  );

  it("has a fallback for a code it does not know", () => {
    expect(contractErrorMessage(9999)).toBe(
      "The contract refused this (error 9999).",
    );
  });

  it("finds the code in a failed simulation", () => {
    expect(contractErrorCode("HostError: Error(Contract, #12)")).toBe(12);
    expect(contractErrorCode("HostError: Error(Budget, ExceededLimit)")).toBe(
      undefined,
    );
  });
});
