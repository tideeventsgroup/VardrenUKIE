import { templates } from "@/config/forms/templates";
import type { FormTemplate } from "@/config/forms/schema";
import type { WorkspacePreferences } from "@/domain/admin";
import { incidentCategories } from "@/services/mock/data/ops";
const originalTemplates=structuredClone(templates);

export function applyRuntimePreferences(preferences:WorkspacePreferences){
  for(const key of Object.keys(incidentCategories))delete (incidentCategories as Record<string,string[]>)[key];
  Object.assign(incidentCategories,preferences.categories);
  const library=originalTemplates.map((template)=>({
    ...structuredClone(template),approval:preferences.forms[template.id]?.approval??template.approval,
  }));
  templates.splice(0,templates.length,...library,...preferences.customForms.map((form)=>({...structuredClone(form),approval:preferences.forms[form.id]?.approval??form.approval}) as FormTemplate));
}
