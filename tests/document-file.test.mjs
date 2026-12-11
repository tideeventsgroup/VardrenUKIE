import test from "node:test";
import assert from "node:assert/strict";
import {validDocumentFile} from "../src/domain/document-file.ts";
const bytes=(text)=>new TextEncoder().encode(text);
test("validates PDF signature, UTF-8 text and supported image signatures",()=>{assert.equal(validDocumentFile(bytes("%PDF-1.7"),"application/pdf"),true);assert.equal(validDocumentFile(bytes("normal text"),"text/plain"),true);assert.equal(validDocumentFile(Uint8Array.from([137,80,78,71,13,10,26,10]),"image/png"),true);});
test("rejects empty, mismatched, malformed and oversized content",()=>{assert.equal(validDocumentFile(bytes("not a pdf"),"application/pdf"),false);assert.equal(validDocumentFile(Uint8Array.from([255,254]),"text/plain"),false);assert.equal(validDocumentFile(new Uint8Array(),"text/plain"),false);assert.equal(validDocumentFile(new Uint8Array(10*1024*1024+1),"text/plain"),false);assert.equal(validDocumentFile(bytes("text"),"text/html"),false);});
