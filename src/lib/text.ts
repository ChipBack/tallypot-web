/** The contract counts bytes, so an accent or emoji takes more than one. */
const MAX_BYTES = 64;

/** Why the contract would refuse a name, title or note, if it would. */
export function textProblem(text: string, missing: string): string | undefined {
  if (!text) return missing;
  if (new TextEncoder().encode(text).length > MAX_BYTES) {
    return "That is too long. Use about 60 letters or fewer. Accents and emoji take more room.";
  }
  return undefined;
}
