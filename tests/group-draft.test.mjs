import test from "node:test";
import assert from "node:assert/strict";
import {groupDraftErrors,GROUP_PARTICIPANTS_MAX} from "../src/domain/group-draft.ts";
test("a named group with at least one colleague is valid",()=>assert.deepEqual(groupDraftErrors("  Night team ",["b"],"a"),{}));
test("group names are trimmed and must be 2 to 120 characters",()=>{assert.ok(groupDraftErrors(" x ",["b"]).name);assert.ok(groupDraftErrors("x".repeat(121),["b"]).name);assert.equal(groupDraftErrors("x".repeat(120),["b"]).name,undefined);});
test("participants must be chosen, distinct, exclude the creator and stay within the limit",()=>{assert.ok(groupDraftErrors("Team",[]).participants);assert.ok(groupDraftErrors("Team",["b","b"]).participants);assert.ok(groupDraftErrors("Team",["a","b"],"a").participants);const many=Array.from({length:GROUP_PARTICIPANTS_MAX+1},(_,index)=>`p${index}`);assert.ok(groupDraftErrors("Team",many).participants);assert.equal(groupDraftErrors("Team",many.slice(1)).participants,undefined);});
