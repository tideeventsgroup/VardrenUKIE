import type { Capability } from "../roles";

export type FieldType =
  | "text" | "textarea" | "select" | "multiselect" | "radio" | "datetime" | "date" | "time" | "number" | "toggle"
  | "signature" | "attachment" | "record-link" | "repeat" | "body-diagram" | "site-diagram" | "calculated" | "info" | "checklist" | "location";

export type Condition = { field: string; equals?: string | boolean; in?: string[]; truthy?: boolean };

export type FormField = {
  id: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: string[];
  hint?: string;
  placeholder?: string;
  unit?: string;
  showIf?: Condition;
  /** Pre-populated from context so officers enter information once. */
  prefill?: "now" | "site" | "officer" | "location" | "incident";
  /** Repeatable section children. */
  fields?: FormField[];
  /** Calculated: sum of numeric fields (e.g. GCS total). */
  sumOf?: string[];
  /** Field only shown to users holding this capability. */
  requires?: Capability;
  min?: number;
  max?: number;
};

export type FormSection = { id: string; title: string; description?: string; fields: FormField[]; confidential?: boolean; requires?: Capability; showIf?: Condition };

export type FormTemplate = {
  id: string;
  name: string;
  version: string;
  category: string;
  description?: string;
  approval?: "supervisor" | "clinical" | "none";
  confidential?: boolean;
  sections: FormSection[];
};
