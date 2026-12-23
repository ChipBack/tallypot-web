// Next.js inlines NEXT_PUBLIC_ values at build time, so each one must be read
// by its full name. They are visible to everyone: never put a secret here.
export const config = {
  networkPassphrase:
    process.env.NEXT_PUBLIC_NETWORK_PASSPHRASE ||
    "Test SDF Network ; September 2015",
  rpcUrl:
    process.env.NEXT_PUBLIC_RPC_URL || "https://soroban-testnet.stellar.org",
  // Empty when not set.
  contractId: process.env.NEXT_PUBLIC_CONTRACT_ID ?? "",
  relayUrl: process.env.NEXT_PUBLIC_RELAY_URL ?? "",
  backendUrl: process.env.NEXT_PUBLIC_BACKEND_URL ?? "",
  // Smart Account Kit's testnet deployment, from its demo/.env.example. The
  // relay only pays to create wallets that use this same code.
  accountWasmHash:
    "c514d35ea67eaea9bfc1fb3327854c0c06111bc1ddebd4fe217c504c1004b9e1",
  passkeyVerifierId: "CC7EKIHQP3TN4CARQDND6CEOY2UXLWWC2X5GHTD5NLAT7BG5GPZIOM3F",
  explorerUrl: "https://stellar.expert/explorer/testnet",
} as const;
