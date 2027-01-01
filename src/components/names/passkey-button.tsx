import type { ComponentProps, ReactNode } from "react";
import { Button } from "../ui/button";
import { Notice } from "../ui/notice";
import { useAction } from "../use-action";

/** For what officers can do with names. It asks for their passkey when pressed. */
export function PasskeyButton({
  onPress,
  children,
  ...props
}: Pick<ComponentProps<typeof Button>, "variant" | "disabled"> & {
  onPress: () => Promise<void>;
  children: ReactNode;
}) {
  const { pending, error, run } = useAction();

  return (
    <div className="space-y-3">
      <Button
        {...props}
        className="w-full"
        disabled={props.disabled || pending}
        onClick={() => run(onPress)}
      >
        {pending ? "Please wait…" : children}
      </Button>
      {pending && <PasskeyNotice />}
      {error && <Notice tone="error">{error}</Notice>}
    </div>
  );
}

export function PasskeyNotice() {
  return (
    <Notice tone="info">
      Confirm with your fingerprint, face or screen lock when your device asks.
      This can take up to a minute.
    </Notice>
  );
}
