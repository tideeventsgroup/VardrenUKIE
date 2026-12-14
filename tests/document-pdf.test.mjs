import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {PDFDocument,PDFName,PDFDict} from "pdf-lib";
import {createDocumentPdf,appendPdfNote} from "../src/prototype/documents/pdf.ts";
const font=await readFile(new URL("../public/fonts/vardren-poppins.woff",import.meta.url));
const sample={title:"Operational procedure",reference:"DOC-001",status:"published",updatedAt:"2026-12-10",updatedBy:"Officer",content:"Safety – check the doors.\n"+"A long operational line ".repeat(900)};
test("PDF contains multiple valid pages and the document metadata",async()=>{const bytes=await createDocumentPdf(sample,font);const pdf=await PDFDocument.load(bytes);assert.ok(pdf.getPageCount()>1);assert.equal(pdf.getTitle(),sample.title);assert.equal(pdf.getSubject(),sample.reference);});
test("PDF reports unsupported characters instead of silently corrupting them",async()=>{await assert.rejects(createDocumentPdf({...sample,content:"Example 🐘"},font),/cannot display/);});

test("organisation logo is embedded on every page of a long PDF",async()=>{const logo=await readFile(new URL("../public/brand/vardren-wordmark.png",import.meta.url));const pdf=await PDFDocument.load(await createDocumentPdf({...sample,organizationName:"Example organisation",logoPng:logo},font));assert.ok(pdf.getPageCount()>1);for(const page of pdf.getPages()){const resources=page.node.Resources();const images=resources.lookup(PDFName.of("XObject"),PDFDict);assert.ok(images.keys().length>0);}});

test("appending a note creates a new PDF without changing the source",async()=>{const source=await createDocumentPdf({...sample,content:"Original"},font);const initial=await PDFDocument.load(source);const before=source.slice();const updated=await appendPdfNote(source,{...sample,title:"Review note",content:"Approved with a note."},font);const copy=await PDFDocument.load(updated);assert.equal(copy.getPageCount(),initial.getPageCount()+1);assert.deepEqual(source,before);});
