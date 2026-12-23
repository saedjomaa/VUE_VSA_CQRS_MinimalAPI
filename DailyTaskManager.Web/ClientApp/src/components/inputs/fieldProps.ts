/** The props every input component has (BaseInput, BaseTextarea, BaseSelect). They pass them on to BaseField. */
export interface FieldProps {
  label: string
  /** A help text under the field, always visible (e.g. the password rules). */
  hint?: string
  /** The message under the field (e.g. from the server's validation errors). */
  error?: string
}
