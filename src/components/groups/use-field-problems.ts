import { useState } from "react";

type Problems = Record<string, string | undefined>;

/** Problems by field name. One goes away as soon as its field changes. */
export function useFieldProblems() {
  const [problems, setProblems] = useState<Problems>({});

  function clearProblem({ target }: { target: EventTarget }) {
    const { name } = target as HTMLInputElement;
    setProblems((current) => ({ ...current, [name]: undefined }));
  }

  return { problems, setProblems, clearProblem };
}
