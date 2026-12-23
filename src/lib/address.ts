import { StrKey } from "@stellar/stellar-sdk";
import { config } from "./config";
import { xlmContractId } from "./stellar";

/** Enough of an address to tell people in a list apart. */
export function shortAddress(address: string): string {
  return `${address.slice(0, 5)}…${address.slice(-5)}`;
}

/** What is wrong with an address that someone typed, or undefined if nothing. */
export function addressProblem(address: string): string | undefined {
  if (!address) return "Enter an address.";
  if (StrKey.isValidEd25519SecretSeed(address)) {
    return "That is a secret key, not an address. Never share it with anyone.";
  }
  if (StrKey.isValidMed25519PublicKey(address)) {
    return "Addresses that start with M are not supported. Ask for one that starts with G or C.";
  }
  if (
    !StrKey.isValidEd25519PublicKey(address) &&
    !StrKey.isValidContract(address)
  ) {
    return "That is not a full Stellar address. It has 56 characters and starts with G or C.";
  }
  if (address === config.contractId || address === xlmContractId) {
    return "That address belongs to the system, not to a person. Money sent there would be lost.";
  }
  return undefined;
}
