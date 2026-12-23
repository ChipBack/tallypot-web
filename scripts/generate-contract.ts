// Rewrites src/lib/contract from the contract set in .env.local.
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const contractId = process.env.NEXT_PUBLIC_CONTRACT_ID;
if (!contractId) throw new Error("Set NEXT_PUBLIC_CONTRACT_ID in .env.local");

const output = mkdtempSync(join(tmpdir(), "chipback-contract-"));
try {
  execFileSync(
    "pnpm",
    [
      ...["exec", "stellar-js", "generate", "--network", "testnet"],
      ...["--contract-id", contractId, "--output-dir", output, "--overwrite"],
    ],
    { stdio: "inherit" },
  );
  for (const file of ["client.ts", "types.ts"]) {
    cpSync(join(output, "src", file), join("src/lib/contract", file));
  }
} finally {
  rmSync(output, { recursive: true });
}
