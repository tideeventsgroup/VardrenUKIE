import "fake-indexeddb/auto";
import test from "node:test";
import assert from "node:assert/strict";
import { savePending,readPending,removePending } from "../src/lib/offline-outbox.ts";
import { mergePending } from "../src/lib/collection-merge.ts";

test("pending records survive a module reload and stay scoped to the account", async () => {
  const scope=crypto.randomUUID();
  const value={previous:[],next:[{id:"case-1",text:"Sensitive test-only notebook entry"}]};
  await savePending(scope,"notebook",value);
  const reopened=await import("../src/lib/offline-outbox.ts?reopened");
  assert.deepEqual((await reopened.readPending(scope,"notebook")).next,value.next);
  assert.equal(await readPending(crypto.randomUUID(),"notebook"),null);
  const db=await new Promise((resolve,reject)=>{const request=indexedDB.open("vardren-outbox-v1",1);request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});
  const record=await new Promise((resolve,reject)=>{const request=db.transaction("pending").objectStore("pending").get(scope+":notebook");request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});
  assert.equal(JSON.stringify(record).includes("Sensitive test-only"),false);
  assert.ok(record.ciphertext instanceof ArrayBuffer);
});

test("acknowledging an older write cannot erase a newer pending version", async () => {
  const scope=crypto.randomUUID();
  const first=await savePending(scope,"tasks",{previous:[],next:[{id:"one",done:false}]});
  const second=await savePending(scope,"tasks",{previous:[],next:[{id:"one",done:true}]},first);
  await removePending(scope,"tasks",first);
  assert.equal((await readPending(scope,"tasks")).next[0].done,true);
  await assert.rejects(savePending(scope,"tasks",{previous:[],next:[]},first),/Another Vardren tab/);
  await removePending(scope,"tasks",second);
  assert.equal(await readPending(scope,"tasks"),null);
});

test("replay merges independent edits and retains conflicting server versions", () => {
  const base=[{id:"one",value:1},{id:"two",value:1}];
  const local=[{id:"one",value:2},{id:"two",value:1}];
  const remote=[{id:"one",value:1},{id:"two",value:3}];
  assert.deepEqual(mergePending(base,local,remote),{records:[{id:"one",value:2},{id:"two",value:3}],conflicts:[]});
  const conflict=mergePending(base,local,[{id:"one",value:4},{id:"two",value:1}]);
  assert.deepEqual(conflict.conflicts,["one"]);
  assert.equal(conflict.records[0].value,4);
});
