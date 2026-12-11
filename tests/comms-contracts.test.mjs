import test from "node:test";
import assert from "node:assert/strict";
import {escalationState,escalationKind} from "../src/domain/escalation.ts";
import {responseRows,summarise} from "../src/domain/response-stats.ts";
import {buildTranscript,canonical,pdfSafe,sha256Hex} from "../src/domain/transcript.ts";
import {buildThread} from "../src/domain/message-thread.ts";
import {messageUpdateAllowed} from "../src/server/message-integrity.ts";
const t0=Date.parse("2026-12-10T10:00:00.000Z");
const iso=(sec)=>new Date(t0+sec*1000).toISOString();
const alert={id:"a",channel:"c",from:"Ann",at:iso(0),text:"Fight at Gate B",kind:"alert",ack:{required:true,by:[]}};
test("alerts escalate by elapsed time until someone else acknowledges",()=>{
  assert.equal(escalationState(alert,t0+30_000).level,0);
  assert.equal(escalationState(alert,t0+61_000).level,1);
  assert.equal(escalationState(alert,t0+200_000).level,2);
  assert.equal(escalationState(alert,t0+400_000).level,3);
  assert.equal(escalationState({...alert,ack:{required:true,by:["Ann"]}},t0+400_000).level,3,"the sender acknowledging their own alert does not count");
  assert.equal(escalationState({...alert,ack:{required:true,by:["Bob"]}},t0+400_000),null);
});
test("check-ins stay open until every expected person confirms",()=>{
  const checkin={...alert,kind:"checkin",ack:{required:true,by:["Bob"]}};
  const state=escalationState(checkin,t0+700_000,["Ann","Bob","Cat"]);
  assert.deepEqual(state.missing,["Cat"]);assert.equal(state.level,2);
  assert.equal(escalationState({...checkin,ack:{required:true,by:["Bob","Cat"]}},t0+700_000,["Ann","Bob","Cat"]),null);
});
test("only messages that ask for a response escalate",()=>{
  assert.equal(escalationKind({kind:"message"}),null);
  assert.equal(escalationKind({kind:"message",priority:"critical",ack:{required:true}}),"critical");
  assert.equal(escalationKind({kind:"client",ack:{required:true}}),"client");
  assert.equal(escalationState({...alert,withdrawn:{at:iso(5)}},t0+400_000),null);
});
test("response statistics use acknowledgement timestamps",()=>{
  const msgs=[
    {...alert,id:"1",ack:{required:true,by:["Bob"],at:{Bob:iso(40)}}},
    {...alert,id:"2",at:iso(100),ack:{required:true,by:["Bob","Cat"],at:{Bob:iso(400),Cat:iso(130)}}},
    {...alert,id:"3",at:iso(200)},
    {...alert,id:"4",at:iso(300),ack:{required:true,by:["Bob"]}},
    {id:"5",channel:"c",from:"Ann",at:iso(0),text:"hi"},
  ];
  const rows=responseRows(msgs);
  assert.equal(rows.length,4);
  assert.equal(rows.find((r)=>r.id==="2").firstResponseSec,30,"the fastest responder counts");
  const s=summarise(rows);
  assert.deepEqual({total:s.total,answered:s.answered,unanswered:s.unanswered,timed:s.timed,withinTarget:s.withinTarget,median:s.medianSec},{total:4,answered:3,unanswered:1,timed:2,withinTarget:2,median:30});
  assert.equal(responseRows(msgs,t0+150_000).length,2,"date range filters by send time");
});
test("acknowledgement times are validated on the server",()=>{
  const now=t0;const original={id:"m",channel:"c",from:"A",at:iso(0),text:"x",ack:{required:true,by:["Z"],at:{Z:iso(-60)}}};
  const good={...original,ack:{required:true,by:["Z","B"],at:{Z:iso(-60),B:iso(5)}}};
  assert.equal(messageUpdateAllowed(original,good,"B",now),true);
  const legacy={...original,ack:{required:true,by:["Z"]}};
  assert.equal(messageUpdateAllowed(legacy,{...legacy,ack:{required:true,by:["Z","B"]}},"B",now),true,"older clients without a time still work");
  assert.equal(messageUpdateAllowed(original,{...original,ack:{required:true,by:["Z","B"]}},"B",now),false,"existing times cannot be dropped");
  assert.equal(messageUpdateAllowed(original,{...good,ack:{...good.ack,at:{Z:iso(-60),B:iso(3600)}}},"B",now),false,"a time far from now is rejected");
  assert.equal(messageUpdateAllowed(original,{...good,ack:{...good.ack,at:{Z:iso(1),B:iso(5)}}},"B",now),false,"other people's times cannot change");
  assert.equal(messageUpdateAllowed(original,{...good,ack:{...good.ack,at:{Z:iso(-60),B:iso(5),C:iso(5)}}},"B",now),false,"no times for other people");
});
test("share events are supervisor only and appear on the thread",()=>{
  const base=[{id:"a",channel:"c",from:"Ann",at:iso(1),text:"Site secure"}];
  const t=buildThread([...base,{id:"s",channel:"c",from:"Sup",at:iso(2),text:"Shared",kind:"share",targetId:"a",op:"add"}],"c");
  assert.equal(t.byId.get("a").shared.by,"Sup");
  const t2=buildThread([...base,{id:"s",channel:"c",from:"Sup",at:iso(2),text:"Shared",kind:"share",targetId:"a",op:"add"},{id:"u",channel:"c",from:"Sup",at:iso(3),text:"Unshared",kind:"share",targetId:"a",op:"remove"}],"c");
  assert.equal(t2.byId.get("a").shared,undefined);
});
test("transcripts keep originals, edits, withdrawals and acknowledgement times",async()=>{
  const msgs=[{id:"a",channel:"c",from:"Ann",at:iso(1),text:"Gate B clear 👍"},{id:"b",channel:"c",from:"Bob",at:iso(10),text:"Wrong gate",kind:"alert",ack:{required:true,by:["Ann"],at:{Ann:iso(25)}}},
    {id:"e",channel:"c",from:"Ann",at:iso(20),text:"Gate A clear",kind:"edit",targetId:"a"},{id:"w",channel:"c",from:"Bob",at:iso(30),text:"Withdrawn",kind:"withdraw",targetId:"b"}];
  const thread=buildThread(msgs,"c");
  const hash=await sha256Hex(canonical(msgs));
  const text=buildTranscript({organisation:"Org",channel:"Site",scope:"Site",exportedBy:"Sup",exportedAt:iso(100),items:thread.items,rawRecords:msgs,hash});
  assert.match(text,/Gate B clear \[emoji\]/);assert.match(text,/Edited .* to: Gate A clear/);assert.match(text,/Acknowledged by: Ann at .*\(\+15s\)/);assert.match(text,new RegExp(hash));
  assert.equal(await sha256Hex(canonical(msgs)),hash,"hash is stable");
  assert.notEqual(await sha256Hex(canonical([...msgs].reverse().map((m)=>({...m,text:m.text+"!"})))),hash);
  assert.equal(canonical({b:1,a:[2,{d:1,c:2}]}),'{"a":[2,{"c":2,"d":1}],"b":1}');
  assert.equal(pdfSafe("Café – “ok” 🚨🚨"),"Café – “ok” [emoji]");
});
