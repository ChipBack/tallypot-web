import type { ReactNode } from "react";
import { Icon } from "./icon";

/** What is wrong with a field. Give its ID to the field's `aria-describedby`. */
export function FieldProblem({
  id,
  children,
}: {
  id: string;
  children: ReactNode;
}) {
  return (
    <p id={id} role="alert" className="flex gap-2 text-danger">
      <Icon name="error" className="mt-0.5 size-5" />
      <span className="min-w-0">{children}</span>
    </p>
  );
}
