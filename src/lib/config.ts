// Next.js inlines NEXT_PUBLIC_ values at build time, so each one must be read
// by its full name. They are visible to everyone: never put a secret here.
export const config = {
  networkPassphrase:
    process.env.NEXT_PUBLIC_NETWORK_PASSPHRASE ||
    "Test SDF Network ; September 2015",
  rpcUrl:
    process.env.NEXT_PUBLIC_RPC_URL || "https://soroban-testnet.stellar.org",
  // Empty until the contract and backend are deployed.
  contractId: process.env.NEXT_PUBLIC_CONTRACT_ID ?? "",
  relayUrl: process.env.NEXT_PUBLIC_RELAY_URL ?? "",
  backendUrl: process.env.NEXT_PUBLIC_BACKEND_URL ?? "",
} as const;
