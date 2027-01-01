import { parseId } from "../collections";
import { config } from "../config";

// The code is in the part of the link after the #, which browsers never send to a
// server. It stays on this device, by group. A new contract starts without any.
const KEY = `chipback:invites:${config.contractId}`;
const PREFIX = "#invite=";
/** An old link must not cost somebody the code that works, so we keep a few. */
const CODES_PER_GROUP = 3;

/** Used once the browser refuses to save. It lasts until the page is closed. */
let unsaved: Record<string, unknown> | undefined;

export function inviteLink(
  origin: string,
  groupId: number,
  code: string | undefined,
): string {
  return `${origin}/groups/${groupId}${code ? PREFIX + code : ""}`;
}

/** What the end of a link says. The code is missing if the link is damaged. */
export function readInvite(hash: string): { code?: string } | undefined {
  if (!hash.startsWith(PREFIX)) return undefined;
  // Chat apps can add a full stop or a bracket to a link.
  const code = /^[\w-]{1,64}/.exec(hash.slice(PREFIX.length))?.[0];
  return { code };
}

/**
 * The group in a number, an invite link or a whole invite message. On iPhones the app
 * on the Home Screen cannot see links opened in Safari, so people paste them there.
 */
export function readGroupText(
  text: string,
): { id: number; code?: string } | undefined {
  const link = /\/groups\/(\d+)(#\S*)?/.exec(text);
  const id = parseId(link?.[1] ?? text);
  if (id === undefined) return undefined;
  return { id, code: readInvite(link?.[2] ?? "")?.code };
}

/** The codes this device has for a group, newest first. */
export function savedCodes(groupId: number): string[] {
  const codes = readAll()[groupId];
  return Array.isArray(codes)
    ? codes.filter((code) => typeof code === "string")
    : [];
}

/** The groups this device has a code for, lowest number first. */
export function savedGroups(): number[] {
  return Object.keys(readAll())
    .map(Number)
    .filter((id) => Number.isInteger(id) && savedCodes(id).length > 0)
    .sort((a, b) => a - b);
}

export function rememberCode(groupId: number, code: string): void {
  save(groupId, [code, ...without(groupId, code)].slice(0, CODES_PER_GROUP));
}

export function forgetCode(groupId: number, code: string): void {
  save(groupId, without(groupId, code));
}

const without = (groupId: number, code: string) =>
  savedCodes(groupId).filter((other) => other !== code);

function readAll(): Record<string, unknown> {
  if (unsaved) return unsaved;
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "null") ?? {};
  } catch {
    return {}; // Damaged, or the browser blocks storage.
  }
}

function save(groupId: number, codes: string[]): void {
  const all = { ...readAll(), [groupId]: codes };
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    unsaved = all;
  }
}
