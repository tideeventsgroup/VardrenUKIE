import test from "node:test";
import assert from "node:assert/strict";
import {directChannelReference} from "../src/server/direct-channel.ts";
test("a pair has a stable direct channel irrespective of participant order",()=>assert.equal(directChannelReference("org","alice","bob"),directChannelReference("org","bob","alice")));
test("different organisations and participant pairs do not share a reference",()=>{const first=directChannelReference("org-a","alice","bob");assert.notEqual(first,directChannelReference("org-b","alice","bob"));assert.notEqual(first,directChannelReference("org-a","alice","charlie"));});
