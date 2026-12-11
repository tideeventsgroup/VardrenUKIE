import test from "node:test";
import assert from "node:assert/strict";
import {canApplySnapshot} from "../src/lib/refresh-guard.ts";
test("a clean collection may refresh",()=>{const data=[];assert.equal(canApplySnapshot(data,data,data,false,false),true);});
test("a remote refresh cannot overwrite new, pending, or conflicted writes",()=>{const before=[],after=[{id:"new"}];assert.equal(canApplySnapshot(after,before,before,false,false),false);assert.equal(canApplySnapshot(after,after,before,false,false),false);assert.equal(canApplySnapshot(before,before,before,true,false),false);assert.equal(canApplySnapshot(before,before,before,false,true),false);});
