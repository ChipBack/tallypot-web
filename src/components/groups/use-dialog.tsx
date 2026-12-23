"use client";

import { type ReactNode, useRef, useState } from "react";
import { type Action, ActionDialog } from "../action-dialog";

/**
 * Shows one action at a time. `onChanged` refreshes the page once the call has
 * ended. `onFinished` runs when the person closes a call that went through, or
 * may have, so its form cannot be sent again by mistake.
 */
export function useDialog(
  onChanged: () => void | Promise<void>,
  onFinished?: () => void,
): { open: (action: Action) => void; dialog: ReactNode } {
  const [action, setAction] = useState<Action>();
  const finished = useRef(false);

  function open(next: Action) {
    finished.current = false;
    setAction(next);
  }

  const dialog = action && (
    <ActionDialog
      action={action}
      onSettled={({ status }) => {
        finished.current = status !== "failed";
        return onChanged();
      }}
      onClose={() => {
        setAction(undefined);
        if (finished.current) onFinished?.();
      }}
    />
  );
  return { open, dialog };
}
