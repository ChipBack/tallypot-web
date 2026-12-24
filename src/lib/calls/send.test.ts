import type { RelayerResponse } from "smart-account-kit";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { assertRelayReachable } from "../relay";
import { rpcServer } from "../stellar";
import { loadKit } from "../wallet/kit";
import {
  type CallStage,
  type ContractCall,
  sendCall,
  type Unsure,
} from "./send";
import { isSignatureUsed, signatureRecord } from "./signature";
import { findUnsettled } from "./unsettled";

vi.mock("../wallet/kit");
vi.mock("./signature");
vi.mock("../relay", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  assertRelayReachable: vi.fn(),
}));

const encoded = (text: string) => ({ toXdr: () => text });

/** A simulated call with this many people who still have to sign it. */
function transaction(signatures: number, error?: string, func = "call") {
  return {
    simulation: error ? { error } : {},
    built: {
      operations: [
        {
          type: "invokeHostFunction",
          func: encoded(func),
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
  vi.mocked(isSignatureUsed).mockResolvedValue(false);
  vi.mocked(signatureRecord).mockReturnValue("record");
  vi.spyOn(rpcServer, "getLatestLedger").mockResolvedValue({
    sequence: 100,
  } as never);
  const saved = new Map<string, string>();
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => void saved.set(key, value),
    },
  });
  vi.spyOn(rpcServer, "getTransaction").mockResolvedValue({
    status: "SUCCESS",
  } as never);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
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
    expect(sign).toHaveBeenCalledWith(expect.anything(), { expiration: 130 });
    expect(send.mock.calls).toEqual([["call", ["signature"], expect.anything()]]);
    expect(stages).toEqual(["connecting", "confirming", "sending", "checking"]);
    expect(findUnsettled("call")).toBeUndefined();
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

describe("a call that takes long", () => {
  const START = Date.parse("2026-12-24T12:00:00Z");
  const elapsed = () => Date.now() - START;
  const unavailable = { success: false, errorCode: "RELAY_UNAVAILABLE" };
  const transfer = (what: string): ContractCall => ({
    prepare: () => Promise.resolve(transaction(1, undefined, what)),
    once: { key: "send CANA", what },
  });

  /** Starts a call and notes when it says what, and how it ends. */
  function start(call: ContractCall) {
    const controller = new AbortController();
    const said: { stage: CallStage; at: number; unsure?: Unsure }[] = [];
    const ended = sendCall(call, {
      onStage: (stage, unsure) => said.push({ stage, at: elapsed(), unsure }),
      signal: controller.signal,
    }).then(
      (outcome) => ({ ...outcome, at: elapsed() }),
      (error: Error) => ({ error: error.message, at: elapsed() }),
    );
    return { said, ended, close: () => controller.abort() };
  }

  const usedAfter = (ms: number) =>
    vi.mocked(isSignatureUsed).mockImplementation(async () => elapsed() >= ms);
  const replyAfter = (ms: number, response: RelayerResponse) =>
    send.mockImplementation(
      () => new Promise((resolve) => setTimeout(resolve, ms, response)),
    );

  beforeEach(() => {
    vi.useFakeTimers({ now: START });
    vi.spyOn(rpcServer, "getLatestLedger").mockImplementation(
      async () => ({ sequence: 100 + Math.floor(elapsed() / 5_000) }) as never,
    );
  });

  it("says after 25 seconds that it does not know, and knows in 3 minutes", async () => {
    send.mockResolvedValue(unavailable);
    const { said, ended } = start(signed);
    await vi.advanceTimersByTimeAsync(24_000);
    expect(said.at(-1)?.stage).toBe("checking");
    await vi.advanceTimersByTimeAsync(2_000);
    const { at, unsure } = said.at(-1)!;
    expect(at).toBe(25_000);

    await vi.runAllTimersAsync();
    const outcome = await ended;
    expect(outcome).toMatchObject({ status: "failed" });
    // Never while the network can still accept it, and no later than promised.
    expect(outcome.at).toBeGreaterThan(30 * 5_000);
    expect(START + outcome.at).toBeLessThanOrEqual(unsure!.knownBy);
    expect(unsure!.knownBy - START).toBeLessThan(200_000);
    expect(send).toHaveBeenCalledOnce();
  });

  it("finds a call that went through while the relay does not reply", async () => {
    send.mockReturnValue(new Promise(() => {}));
    usedAfter(18_000);
    const { said, ended } = start(signed);
    await vi.runAllTimersAsync();
    expect(await ended).toMatchObject({ status: "succeeded" });
    expect((await ended).at).toBeLessThan(21_000);
    expect(said.map(({ stage }) => stage)).not.toContain("unsure");
  });

  it("waits for a normal reply, because it has the receipt", async () => {
    replyAfter(12_000, { success: true, hash: "ab" });
    usedAfter(5_000);
    const { ended } = start(signed);
    await vi.runAllTimersAsync();
    expect(await ended).toEqual({ status: "succeeded", hash: "ab", at: 12_000 });
  });

  it("still takes a refusal that comes late", async () => {
    replyAfter(40_000, { success: false, errorCode: "SIMULATION_FAILED" });
    const { said, ended } = start(signed);
    await vi.runAllTimersAsync();
    expect(said.at(-1)?.stage).toBe("unsure");
    expect(await ended).toMatchObject({
      error: expect.stringContaining("Nothing was sent"),
      at: 40_000,
    });
  });

  it("does not believe a refusal of a call that went through", async () => {
    send.mockResolvedValue({ success: false, errorCode: "SIMULATION_FAILED" });
    usedAfter(0);
    expect(await start(signed).ended).toMatchObject({ status: "succeeded" });
  });

  it("sends no other transfer until the first is settled", async () => {
    send.mockResolvedValue(unavailable);
    const first = start(transfer("5 XLM to CBEN"));
    await vi.advanceTimersByTimeAsync(30_000);
    first.close();
    await vi.advanceTimersByTimeAsync(2_000);
    expect(await first.ended).toHaveProperty("error");

    const second = start(transfer("6 XLM to CCAT"));
    await vi.runAllTimersAsync();
    expect(second.said.at(-1)).toMatchObject({
      stage: "unsure",
      unsure: { earlier: { what: "5 XLM to CBEN" } },
    });
    expect(await second.ended).toMatchObject({
      status: "failed",
      earlier: { what: "5 XLM to CBEN" },
    });
    expect((await second.ended).at).toBeGreaterThan(30 * 5_000);
    expect(sign).toHaveBeenCalledOnce();
    expect(send).toHaveBeenCalledOnce();

    // Now it is certain, so the next one goes out.
    send.mockResolvedValue({ success: true, hash: "cd" });
    const third = start(transfer("6 XLM to CCAT"));
    await vi.runAllTimersAsync();
    expect(await third.ended).toMatchObject({ status: "succeeded", hash: "cd" });
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("says that the first went through, and only then sends another", async () => {
    send.mockResolvedValue(unavailable);
    const first = start(transfer("5 XLM to CBEN"));
    await vi.advanceTimersByTimeAsync(26_000);
    first.close();
    usedAfter(30_000);
    await vi.advanceTimersByTimeAsync(3_600_000);

    const again = start(transfer("5 XLM to CBEN"));
    await vi.runAllTimersAsync();
    expect(await again.ended).toMatchObject({
      status: "succeeded",
      earlier: { what: "5 XLM to CBEN" },
    });
    expect(send).toHaveBeenCalledOnce();
    expect(findUnsettled("send CANA")).toBeUndefined();
  });

  it("does not send the same contract call twice either", async () => {
    send.mockResolvedValue(unavailable);
    const first = start(signed);
    await vi.advanceTimersByTimeAsync(26_000);
    first.close();
    // By now the contract may refuse a second one, but that is not the answer.
    const refused = {
      prepare: () =>
        Promise.resolve(transaction(1, "HostError: Error(Contract, #28)")),
    };
    usedAfter(0);
    const again = start(refused);
    await vi.runAllTimersAsync();
    expect(await again.ended).toMatchObject({ status: "succeeded", earlier: {} });
    expect(send).toHaveBeenCalledOnce();
  });

  it("stops when another tab sent one during the passkey prompt", async () => {
    send.mockResolvedValue(unavailable);
    sign.mockImplementationOnce(async () => {
      start(transfer("5 XLM to CBEN"));
      await vi.advanceTimersByTimeAsync(1_000);
      return transaction(1);
    });
    const slow = start(transfer("6 XLM to CCAT"));
    await vi.runAllTimersAsync();
    expect(await slow.ended).toMatchObject({ earlier: { what: "5 XLM to CBEN" } });
    expect(send).toHaveBeenCalledOnce();
  });

  it("lets people send again after a refusal that came once they had left", async () => {
    replyAfter(40_000, { success: false, errorCode: "RATE_LIMITED" });
    const first = start(transfer("5 XLM to CBEN"));
    await vi.advanceTimersByTimeAsync(26_000);
    first.close();
    expect(findUnsettled("send CANA")).toBeDefined();
    await vi.runAllTimersAsync();
    expect(findUnsettled("send CANA")).toBeUndefined();
  });

  it("looks longer for a call that nobody signs, and never blocks it", async () => {
    send.mockResolvedValue(unavailable);
    const call = unsigned({ hasHappened: () => Promise.resolve(false) });
    const { ended } = start(call);
    await vi.runAllTimersAsync();
    expect(await ended).toMatchObject({ status: "failed" });
    expect((await ended).at).toBeGreaterThan(60 * 5_000);
    const again = start(call);
    await vi.runAllTimersAsync();
    expect(await again.ended).not.toHaveProperty("earlier");
    expect(send).toHaveBeenCalledTimes(2);
  });
});
