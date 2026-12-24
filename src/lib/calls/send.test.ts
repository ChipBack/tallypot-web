import type { RelayerResponse } from "smart-account-kit";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { assertRelayReachable } from "../relay";
import { rpcServer } from "../stellar";
import { loadKit } from "../wallet/kit";
import { type CallStage, type ContractCall, sendCall } from "./send";
import { isSignatureUsed } from "./signature";

vi.mock("../wallet/kit");
vi.mock("./signature");
vi.mock("../relay", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  assertRelayReachable: vi.fn(),
}));

const encoded = (text: string) => ({ toXdr: () => text });

/** A simulated call with this many people who still have to sign it. */
function transaction(signatures: number, error?: string) {
  return {
    simulation: error ? { error } : {},
    built: {
      operations: [
        {
          type: "invokeHostFunction",
          func: encoded("call"),
          auth: Array.from({ length: signatures }, () => encoded("signature")),
        },
      ],
    },
  } as unknown as Awaited<ReturnType<ContractCall["prepare"]>>;
}

const sign = vi.fn(() => Promise.resolve(transaction(1)));
const send = vi.fn<(...args: unknown[]) => Promise<RelayerResponse>>();
const stages: CallStage[] = [];
const progress = {
  onStage: (stage: CallStage) => void stages.push(stage),
  signal: new AbortController().signal,
};

beforeEach(() => {
  vi.clearAllMocks();
  stages.length = 0;
  send.mockResolvedValue({ success: true, hash: "ab" });
  vi.mocked(loadKit).mockResolvedValue({
    kit: { relayer: { send }, sign },
  } as never);
  vi.spyOn(rpcServer, "getLatestLedger").mockResolvedValue({
    sequence: 100,
  } as never);
  vi.spyOn(rpcServer, "getTransaction").mockResolvedValue({
    status: "SUCCESS",
  } as never);
});

const signed = { prepare: () => Promise.resolve(transaction(1)) };

function unsigned(changes: Partial<ContractCall> = {}): ContractCall {
  return {
    prepare: () => Promise.resolve(transaction(0)),
    hasHappened: () => Promise.resolve(true),
    ...changes,
  };
}

describe("sendCall", () => {
  it("signs once and sends once", async () => {
    const outcome = await sendCall(signed, progress);
    expect(outcome).toEqual({ status: "succeeded", hash: "ab" });
    expect(sign).toHaveBeenCalledOnce();
    expect(sign).toHaveBeenCalledWith(expect.anything(), { expiration: 160 });
    expect(send.mock.calls).toEqual([["call", ["signature"], expect.anything()]]);
    expect(stages).toEqual(["connecting", "confirming", "sending", "checking"]);
  });

  it("sends a call that needs no signature without asking for one", async () => {
    const outcome = await sendCall(unsigned(), progress);
    expect(outcome).toEqual({ status: "succeeded", hash: "ab" });
    expect(sign).not.toHaveBeenCalled();
    expect(send.mock.calls).toEqual([["call", [], expect.anything()]]);
    expect(stages).toEqual(["connecting", "sending", "checking"]);
  });

  it("looks for the used signature when the relay's reply was lost", async () => {
    send.mockResolvedValue({ success: false, error: "Failed to fetch" });
    vi.mocked(isSignatureUsed).mockResolvedValue(true);
    expect(await sendCall(signed, progress)).toEqual({ status: "succeeded" });
    expect(send).toHaveBeenCalledOnce();
  });

  it("asks the contract when the reply to an unsigned call was lost", async () => {
    send.mockResolvedValue({ success: false, error: "Failed to fetch" });
    const hasHappened = vi.fn(() => Promise.resolve(true));
    const outcome = await sendCall(unsigned({ hasHappened }), progress);
    expect(outcome).toEqual({ status: "succeeded" });
    expect(hasHappened).toHaveBeenCalledOnce();
    expect(send).toHaveBeenCalledOnce();
  });

  it("sends nothing that the contract would refuse", async () => {
    const refused = {
      prepare: () =>
        Promise.resolve(transaction(1, "HostError: Error(Contract, #28)")),
    };
    await expect(sendCall(refused, progress)).rejects.toThrow("already been taken");
    expect(sign).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });

  it("tries again when the connection drops before anything is sent", async () => {
    vi.useFakeTimers();
    const prepare = vi
      .fn(signed.prepare)
      .mockRejectedValueOnce(new TypeError("Failed to fetch"));
    const sending = sendCall({ prepare }, progress);
    await vi.runAllTimersAsync();
    vi.useRealTimers();
    expect((await sending).status).toBe("succeeded");
    expect(prepare).toHaveBeenCalledTimes(2);
    expect(send).toHaveBeenCalledOnce();
  });

  it("asks for no signature when the relay is down", async () => {
    vi.mocked(assertRelayReachable).mockRejectedValueOnce(new Error("down"));
    await expect(sendCall(signed, progress)).rejects.toThrow("down");
    expect(sign).not.toHaveBeenCalled();
  });

  it("does not send an unsigned call that turns out to need someone", async () => {
    const call = unsigned({ prepare: () => Promise.resolve(transaction(1)) });
    await expect(sendCall(call, progress)).rejects.toThrow("1 signatures");
    expect(send).not.toHaveBeenCalled();
  });

  it("explains a refusal by the relay", async () => {
    send.mockResolvedValue({ success: false, errorCode: "RATE_LIMITED" });
    await expect(sendCall(signed, progress)).rejects.toThrow("Nothing was sent");
  });
});
