"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { BadCodeError, fetchNames } from "@/lib/names/backend";
import {
  forgetCode,
  readInvite,
  rememberCode,
  savedCodes,
} from "@/lib/names/invite";
import { loadKnownNames } from "@/lib/names/known";
import { findSharedNames, type Names } from "@/lib/names/name";
import { useLoad } from "../use-load";
import { useRefresh } from "../use-refresh";

const REFRESH_MS = 30_000;

interface NamesContextValue {
  /** Missing without a code, and until they have loaded once. */
  names?: Names;
  /** The addresses whose name somebody else has too. */
  sharedNames: ReadonlySet<string>;
  /** The group's invite code, if this device has one. */
  code?: string;
  /** Whether the last code we had was refused. */
  codeFailed: boolean;
  /** Whether the last try to load the names failed. */
  failed: boolean;
  reload: () => Promise<void>;
  changeCode: (code: string) => void;
}

const NO_NAMES: NamesContextValue = {
  sharedNames: new Set(),
  codeFailed: false,
  failed: false,
  reload: async () => {},
  changeCode: () => {},
};
const NamesContext = createContext(NO_NAMES);

/**
 * The names people typed in one group. They come from the backend, unlike the rest of
 * the page, so nothing waits for them. Give it the group as its `key`.
 */
export function NamesProvider({
  groupId,
  children,
}: {
  groupId: number;
  children: ReactNode;
}) {
  const [code, setCode] = useState(() => savedCodes(groupId)[0]);
  const [codeFailed, setCodeFailed] = useState(false);
  const { data, error, reload } = useLoad(
    useCallback(async () => {
      if (!code) return undefined;
      try {
        return await fetchNames(groupId, code);
      } catch (cause) {
        if (!(cause instanceof BadCodeError)) throw cause;
        forgetCode(groupId, code);
        const [next] = savedCodes(groupId);
        setCode(next);
        setCodeFailed(next === undefined);
        return undefined;
      }
    }, [groupId, code]),
  );
  useRefresh(reload, REFRESH_MS);
  const sharedNames = useSharedNames(data);

  const changeCode = useCallback(
    (next: string) => {
      rememberCode(groupId, next);
      setCode(next);
      setCodeFailed(false);
    },
    [groupId],
  );

  useEffect(() => {
    function openLink() {
      const { hash, pathname, search } = window.location;
      const invite = readInvite(hash);
      if (!invite) return;
      // Keeps the code out of addresses that people copy, and out of the Back button.
      window.history.replaceState(null, "", pathname + search);
      if (invite.code) changeCode(invite.code);
      else setCodeFailed(true);
    }
    openLink();
    window.addEventListener("hashchange", openLink);
    return () => window.removeEventListener("hashchange", openLink);
  }, [changeCode]);

  return (
    <NamesContext
      value={{
        names: data,
        sharedNames,
        code,
        codeFailed,
        failed: error !== undefined,
        reload,
        changeCode,
      }}
    >
      {children}
    </NamesContext>
  );
}

/**
 * The names from all the groups this device has a code for, for a list that is not about
 * one group. Nothing waits for them, and nothing is asked for unless they are `needed`.
 */
export function KnownNamesProvider({
  needed,
  children,
}: {
  needed: boolean;
  children: ReactNode;
}) {
  const { data: names } = useLoad(
    useCallback(async () => (needed ? loadKnownNames() : undefined), [needed]),
  );
  const sharedNames = useSharedNames(names);

  return (
    <NamesContext value={{ ...NO_NAMES, names, sharedNames }}>
      {children}
    </NamesContext>
  );
}

const useSharedNames = (names: Names | undefined) =>
  useMemo(() => findSharedNames(names ?? new Map()), [names]);

/** Empty on pages that are not about one group. */
export const useNames = () => useContext(NamesContext);
