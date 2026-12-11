import test from "node:test";
import assert from "node:assert/strict";
import { documentSchema, documentVisible } from "../src/domain/document.ts";
import { documentTemplates, templateContent } from "../src/prototype/documents/templates.ts";
const draft={id:"DOC-1",ref:"DOC-1",title:"Instructions",kind:"Procedure",content:"",status:"draft",templateId:"blank",updatedAt:"2026-12-10T00:00:00.000Z",updatedBy:"Officer"};
test("draft documents remain visible only to document managers",()=>{assert.equal(documentVisible("draft",false),false);assert.equal(documentVisible("draft",true),true);assert.equal(documentVisible("published",false),true);});
test("publishing requires content and matching references",()=>{assert.equal(documentSchema.safeParse(draft).success,true);assert.equal(documentSchema.safeParse({...draft,status:"published"}).success,false);assert.equal(documentSchema.safeParse({...draft,ref:"another"}).success,false);assert.equal(documentSchema.safeParse({...draft,status:"published",content:"Approved instructions"}).success,true);});
test("templates have unique IDs and provide editable outlines",()=>{assert.equal(new Set(documentTemplates.map((item)=>item.id)).size,documentTemplates.length);const item=documentTemplates.find((item)=>item.id==="assignment-instructions");assert.ok(item);assert.match(templateContent(item),/Responsibilities|Duties/);});
