import test from "node:test";
import assert from "node:assert/strict";
import {csvCell,toCsv} from "../src/lib/csv.ts";
test("quotes commas and quotes without corrupting fields",()=>{assert.equal(csvCell('A,"B"'),'"A,""B"""');assert.match(toCsv([["a","b"]]),/^\ufeff"a","b"$/);});
test("neutralises formulas, including leading whitespace",()=>{for(const value of ["=1+1"," +SUM(A1)","\t@cmd","-1+1"])assert.ok(csvCell(value).startsWith('"\''));});
