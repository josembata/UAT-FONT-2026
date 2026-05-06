import type { ReactNode } from "react";

export function FormField({
  label,
  req,
  error,
  children,
}: {
  label: string;
  req?: boolean;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="inv-field">
      <label className={`inv-label${req ? " inv-label-req" : ""}`}>{label}</label>
      {children}
      {error && <span className="inv-error-msg">{error}</span>}
    </div>
  );
}
