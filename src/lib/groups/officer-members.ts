/** What the button says that makes officers members too. */
export function addOfficersLabel(count: number): string {
  if (count === 0) return "Pick who to add";
  return count === 1
    ? "Add 1 officer as a member"
    : `Add ${count} officers as members`;
}
