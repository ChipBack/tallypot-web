/** A wallet's name in one group, by address. Anyone with the link can type any name. */
export type Names = ReadonlyMap<string, string>;

const MAX_LENGTH = 40;
/** Invisible characters, and those that reverse text, can disguise a name. */
const HIDDEN = /[\p{Cc}\p{Cf}\p{Cs}]/u;

/** Tidies a name the way the backend does. */
export function tidyName(text: string): string {
  return text.normalize("NFC").trim().replace(/\s+/g, " ");
}

/** Why the backend would refuse a tidy name, or undefined if it would not. */
export function nameProblem(name: string): string | undefined {
  if (!name) return "Type your name.";
  if ([...name].length > MAX_LENGTH) {
    return `That is too long. Use up to ${MAX_LENGTH} characters.`;
  }
  if (HIDDEN.test(name)) {
    return "That has a hidden character in it. Use only letters, numbers and simple emoji.";
  }
  return undefined;
}
