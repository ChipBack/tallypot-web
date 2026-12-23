import { useRef } from "react";
import { formatXlm } from "@/lib/money";
import type { TransferProblems } from "@/lib/transfers";
import { TextField } from "./ui/text-field";

/** Who gets money and how much. Read the form with `readTransfer`. */
export function TransferFields({
  addressLabel,
  available,
  problems,
}: {
  addressLabel: string;
  available: bigint;
  problems: TransferProblems;
}) {
  const amount = useRef<HTMLInputElement>(null);

  return (
    <>
      <TextField
        name="address"
        label={addressLabel}
        hint="A Stellar address that starts with G or C."
        error={problems.address}
        autoCapitalize="characters"
        spellCheck={false}
        className="text-base!"
      />
      <TextField
        ref={amount}
        name="amount"
        label="Amount in XLM"
        inputMode="decimal"
        error={problems.amount}
        hint={
          <button
            type="button"
            className="min-h-11 cursor-pointer text-base text-primary underline underline-offset-4"
            onClick={() => {
              if (amount.current) {
                amount.current.value = formatXlm(available).replaceAll(",", "");
              }
            }}
          >
            Use all {formatXlm(available)} XLM
          </button>
        }
      />
    </>
  );
}
