import { CopyButton } from "./copy-button";

export function CopyAddress({ address }: { address: string }) {
  return (
    <div className="space-y-3">
      <p className="text-sm break-all text-muted">{address}</p>
      <CopyButton text={address} label="Copy address" />
    </div>
  );
}
