import type { ReactNode } from "react";
import type { Group } from "@/lib/contract/types";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Notice } from "../ui/notice";
import type { useAction } from "../use-action";

/** What every officer form gets. */
export interface OfficerFormProps {
  groupId: number;
  group: Group;
  officer: string;
  /** Refreshes the page after the call has ended. */
  onChanged: () => Promise<void>;
  onClose: () => void;
}

/** The frame around an officer's form. `onSubmit` checks it and asks to confirm. */
export function OfficerForm({
  title,
  checking,
  onSubmit,
  onClose,
  dialog,
  children,
}: {
  title: string;
  checking: ReturnType<typeof useAction>;
  onSubmit: (form: FormData) => Promise<void>;
  onClose: () => void;
  dialog: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card aria-label={title}>
      <form
        noValidate
        className="space-y-6"
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          void checking.run(() => onSubmit(form));
        }}
      >
        <h2 className="text-xl font-bold tracking-tight">{title}</h2>
        {children}
        {checking.error && <Notice tone="error">{checking.error}</Notice>}
        <div className="grid gap-3 sm:grid-cols-2">
          <Button type="submit" disabled={checking.pending}>
            {checking.pending ? "Checking…" : "Review"}
          </Button>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </form>
      {dialog}
    </Card>
  );
}
