import { type ComponentProps, type ReactNode, useId } from "react";

type TextFieldProps = ComponentProps<"input"> & {
  label: string;
  hint?: ReactNode;
  error?: string;
  /** Makes the field this many lines high, for longer text. */
  rows?: number;
};

export function TextField({
  label,
  hint,
  error,
  className = "",
  ...props
}: TextFieldProps) {
  const id = useId();
  // Both take every prop we use here.
  const Field = (props.rows ? "textarea" : "input") as "input";
  const described = [hint && `${id}-hint`, error && `${id}-error`]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block font-semibold">
        {label}
      </label>
      <Field
        id={id}
        autoComplete="off"
        aria-invalid={error !== undefined}
        aria-describedby={described || undefined}
        className={`min-h-12 w-full min-w-0 rounded-control border bg-surface px-4 py-2 text-lg ${error ? "border-danger" : "border-control"} ${className}`}
        {...props}
      />
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
