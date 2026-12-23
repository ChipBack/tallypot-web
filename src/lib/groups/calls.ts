import type { ContractCall } from "../calls/send";
import { waitFor } from "../calls/reads";
import { chipback, xlmContractId } from "../stellar";
import {
  areMembers,
  getGroup,
  getPendingChanges,
  listCollections,
  nextId,
  type PendingChange,
} from "./read";

/** A call that makes something new, and a way to find its number afterwards. */
export interface CreateCall {
  call: ContractCall;
  findId: () => Promise<number | undefined>;
}

export function createGroup(
  creator: string,
  name: string,
  officers: string[],
): CreateCall {
  // Anything numbered from here on was made after we asked.
  let firstId = 0;
  return {
    call: {
      prepare: async () => {
        firstId = await nextId("NextGroupId");
        return chipback.create_group({
          creator,
          name,
          token: xlmContractId,
          officers,
        });
      },
    },
    findId: () =>
      waitFor(async () => {
        const end = await nextId("NextGroupId");
        for (let id = firstId; id < end; id += 1) {
          const group = await getGroup(id).catch(() => undefined);
          if (group?.name === name && sameList(group.officers, officers)) {
            return id;
          }
        }
        return undefined;
      }),
  };
}

export function addMembers(
  officer: string,
  groupId: number,
  addresses: string[],
): ContractCall {
  return {
    prepare: () =>
      chipback.add_members({ officer, group_id: groupId, addresses }),
  };
}

/** Waits until the members we added can be read. */
export function waitForMembers(groupId: number, addresses: string[]) {
  return waitFor(async () =>
    (await areMembers(groupId, addresses)).every(Boolean) ? true : undefined,
  );
}

export interface NewCollection {
  title: string;
  amount: bigint;
  target: bigint;
  /** In seconds, like every time in the contract. */
  deadline: bigint;
  notice: bigint;
}

export function openCollection(
  officer: string,
  groupId: number,
  collection: NewCollection,
): CreateCall {
  let firstId = 0;
  return {
    call: {
      prepare: async () => {
        firstId = await nextId("NextCollectionId");
        return chipback.open_collection({
          officer,
          group_id: groupId,
          ...collection,
        });
      },
    },
    findId: () =>
      waitFor(async () => {
        const found = (await listCollections(groupId)).find(
          (other) =>
            other.id >= firstId &&
            other.title === collection.title &&
            other.amount === collection.amount &&
            other.target === collection.target &&
            other.deadline === collection.deadline,
        );
        return found?.id;
      }),
  };
}

export function proposeOfficerChange(
  officer: string,
  groupId: number,
  old: string,
  replacement: string,
): ContractCall {
  return {
    prepare: () =>
      chipback.propose_officer_change({
        officer,
        group_id: groupId,
        old,
        new: replacement,
      }),
  };
}

/** Waits until the change we proposed can be read. */
export function waitForProposal(
  groupId: number,
  proposer: string,
  replacement: string,
) {
  return waitFor(async () => {
    const { officers } = await getGroup(groupId);
    return (await getPendingChanges(groupId, officers)).find(
      (change) =>
        change.proposer === proposer && change.new === replacement,
    );
  });
}

export function approveOfficerChange(
  officer: string,
  groupId: number,
  change: PendingChange,
): ContractCall {
  return {
    prepare: () =>
      chipback.approve_officer_change({
        officer,
        group_id: groupId,
        proposer: change.proposer,
        // The contract refuses if these are not what was proposed.
        old: change.old,
        new: change.new,
      }),
  };
}

/** Waits until a new officer can be read. */
export function waitForOfficer(groupId: number, officer: string) {
  return waitFor(async () =>
    (await getGroup(groupId)).officers.includes(officer) ? true : undefined,
  );
}

function sameList(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((value, index) => value === b[index]);
}
