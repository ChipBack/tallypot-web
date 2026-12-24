"use client";

import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import {
  type CallStage,
  type ContractCall,
  sendCall,
  type Unsure,
} from "@/lib/calls/send";
import type { CallOutcome } from "@/lib/calls/settlement";
import { formatDate } from "@/lib/time";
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

const STAGE_TEXT: Record<Exclude<CallStage, "unsure">, string> = {
  connecting:
    "Connecting to the payment service. This can take up to a minute.",
  confirming: "Confirm with your fingerprint, face or screen lock.",
  sending: "Sending…",
  checking:
    "Checking that it went through. This is usually quick. It cannot happen twice.",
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
  const [{ stage, unsure }, setProgress] = useState<{
    stage: CallStage;
    unsure?: Unsure;
  }>({ stage: "connecting" });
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

  // A call that takes long stays on record, so it is safe to leave.
  const busy = pending && stage !== "unsure";
  const waiting = busy ? "Please wait…" : "Still checking…";

  useEffect(() => {
    if (!busy) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy]);

  async function send() {
    const signal = leaving.current?.signal;
    if (!signal) return;
    setResult(undefined);
    const outcome = await sendCall(action.call, {
      onStage: (stage, unsure) => setProgress({ stage, unsure }),
      signal,
    });
    const done =
      outcome.status === "succeeded" && !outcome.earlier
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
        if (!busy) onClose();
      }}
      className="glass mx-auto mt-auto mb-0 w-full max-w-lg rounded-t-card p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-text outline-none backdrop:bg-scrim motion-safe:animate-rise sm:mb-auto sm:rounded-card sm:p-7"
    >
      <div className="space-y-5">
        <h2 id={titleId} className="text-2xl font-semibold tracking-tight">
          {action.title}
        </h2>
        {!finished && action.review}

        {pending && stage !== "unsure" && (
          <Notice tone="info">{STAGE_TEXT[stage]}</Notice>
        )}
        {pending && unsure && <UnsureNotice {...unsure} />}
        {!pending && error && <Notice tone="error">{error}</Notice>}
        {result?.done?.picture && (
          <div className="flex justify-center">{result.done.picture}</div>
        )}
        {result?.done && (
          <Notice tone={result.done.tone}>{result.done.message}</Notice>
        )}
        {result && !result.done && <EndNotice {...result.outcome} />}
        {result?.outcome.hash && <ExplorerLink hash={result.outcome.hash} />}

        {finished ? (
          <Button autoFocus className="w-full" onClick={onClose}>
            Done
          </Button>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            <Button disabled={pending} onClick={() => run(send)}>
              {pending ? waiting : action.confirm}
            </Button>
            <Button variant="secondary" disabled={busy} onClick={onClose}>
              {pending && !busy ? "Close" : "Not now"}
            </Button>
          </div>
        )}
      </div>
    </dialog>
  );
}

/** Says that we do not know yet, what they can do, and when we will know. */
function UnsureNotice({ knownBy, earlier }: Unsure) {
  const time = formatDate(BigInt(Math.ceil(knownBy / 60_000) * 60), {
    timeStyle: "short",
  });
  return (
    <Notice tone="info">
      <div className="space-y-3">
        <p>
          <strong>
            We do not know yet if{" "}
            {earlier ? `your ${earlierCall(earlier)}` : "this"} went through.
          </strong>{" "}
          {earlier
            ? "So we have not sent anything now."
            : "The answer is taking longer than usual. It cannot happen twice."}
        </p>
        <p>
          You can wait here, or close this and come back. We should know for
          sure by about {time}. Until then, do not try again on another device.
        </p>
      </div>
    </Notice>
  );
}

/** How a call ended, when it has no message of its own for that. */
function EndNotice({ status, earlier }: CallOutcome) {
  if (status === "succeeded") {
    return (
      <Notice tone="success">
        Your {earlierCall(earlier)} went through, so we sent nothing now.
      </Notice>
    );
  }
  if (status === "unknown") {
    return (
      <Notice tone="warning">
        {earlier
          ? `We lost track of your ${earlierCall(earlier)}, and we sent nothing now. Check your balance and history before you try again.`
          : "We lost track of this while your device was away. Check the page before you try again."}
      </Notice>
    );
  }
  return (
    <Notice tone="error">
      {earlier
        ? `Your ${earlierCall(earlier)} did not go through, and nothing changed. You can try again now.`
        : "This did not go through, and nothing changed. You can try again."}
    </Notice>
  );
}

function earlierCall(earlier: CallOutcome["earlier"]): string {
  return earlier?.what ? `earlier payment of ${earlier.what}` : "earlier try";
}
