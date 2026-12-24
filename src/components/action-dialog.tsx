"use client";

import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { type CallStage, type ContractCall, sendCall } from "@/lib/calls/send";
import type { CallOutcome } from "@/lib/calls/settlement";
import { Button } from "./ui/button";
import { ExplorerLink } from "./ui/explorer-link";
import { Notice } from "./ui/notice";
import { useAction } from "./use-action";

/** How a call ended, in words. */
export interface ActionResult {
  tone: "success" | "warning";
  message: ReactNode;
  /** Something to show above the message, for the moments that matter most. */
  picture?: ReactNode;
}

/** Something the person can do that sends a contract call. */
export interface Action {
  title: string;
  /** What they should know before they confirm. */
  review: ReactNode;
  confirm: string;
  call: ContractCall;
  /**
   * What to say once it has certainly happened. The transaction hash is missing
   * if the relay's reply was lost.
   */
  done: (hash?: string) => ActionResult | Promise<ActionResult>;
}

const STAGE_TEXT: Record<CallStage, string> = {
  connecting:
    "Connecting to the payment service. This can take up to a minute.",
  confirming: "Confirm with your fingerprint, face or screen lock.",
  sending: "Sending…",
  checking:
    "Checking that it went through. This is usually quick but can take up to 6 minutes. It cannot happen twice.",
};

/** Asks for confirmation, sends the call once, and shows how it ended. */
export function ActionDialog({
  action,
  onSettled,
  onClose,
}: {
  action: Action;
  /** Runs when the call has ended, so the page can show what changed. */
  onSettled: (outcome: CallOutcome) => void | Promise<void>;
  onClose: () => void;
}) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const leaving = useRef<AbortController>(undefined);
  const { pending, error, run } = useAction();
  const [stage, setStage] = useState<CallStage>("connecting");
  const [result, setResult] = useState<{
    outcome: CallOutcome;
    done?: ActionResult;
  }>();

  useEffect(() => {
    const controller = new AbortController();
    leaving.current = controller;
    dialog.current?.showModal();
    dialog.current?.focus();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!pending) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [pending]);

  async function send() {
    const signal = leaving.current?.signal;
    if (!signal) return;
    setResult(undefined);
    const outcome = await sendCall(action.call, { onStage: setStage, signal });
    const done =
      outcome.status === "succeeded"
        ? await action.done(outcome.hash)
        : undefined;
    setResult({ outcome, done });
    void onSettled(outcome);
  }

  const status = result?.outcome.status;
  const finished = status === "succeeded" || status === "unknown";

  return (
    <dialog
      ref={dialog}
      tabIndex={-1}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!pending) onClose();
      }}
      className="glass mx-auto mt-auto mb-0 w-full max-w-lg rounded-t-card p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-text outline-none backdrop:bg-scrim motion-safe:animate-rise sm:mb-auto sm:rounded-card sm:p-7"
    >
      <div className="space-y-5">
        <h2 id={titleId} className="text-2xl font-semibold tracking-tight">
          {action.title}
        </h2>
        {!finished && action.review}

        {pending && <Notice tone="info">{STAGE_TEXT[stage]}</Notice>}
        {!pending && error && <Notice tone="error">{error}</Notice>}
        {result?.done?.picture && (
          <div className="flex justify-center">{result.done.picture}</div>
        )}
        {result?.done && (
          <Notice tone={result.done.tone}>{result.done.message}</Notice>
        )}
        {status === "failed" && (
          <Notice tone="error">
            This did not go through, and nothing changed. You can try again.
          </Notice>
        )}
        {status === "unknown" && (
          <Notice tone="warning">
            We lost track of this while your device was away. Check the page
            before you try again.
          </Notice>
        )}
        {result?.outcome.hash && <ExplorerLink hash={result.outcome.hash} />}

        {finished ? (
          <Button autoFocus className="w-full" onClick={onClose}>
            Done
          </Button>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            <Button disabled={pending} onClick={() => run(send)}>
              {pending ? "Please wait…" : action.confirm}
            </Button>
            <Button variant="secondary" disabled={pending} onClick={onClose}>
              Not now
            </Button>
          </div>
        )}
      </div>
    </dialog>
  );
}
