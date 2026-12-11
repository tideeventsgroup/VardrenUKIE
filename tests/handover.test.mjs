import test from "node:test";
import assert from "node:assert/strict";
import { handoverEligibility } from "../src/domain/handover.ts";
const valid={templateId:"shift-handover",state:"submitted",siteId:"site-a",assignedSites:["site-a"],outgoingUserId:"officer-a",incomingUserId:"officer-b",accepted:false,canRead:true};
test("another authorised officer at the site may accept",()=>assert.equal(handoverEligibility(valid),null));
test("officers cannot accept their own handovers",()=>assert.equal(handoverEligibility({...valid,incomingUserId:"officer-a"}),"own"));
test("other sites and inaccessible handovers are denied",()=>{assert.equal(handoverEligibility({...valid,assignedSites:["site-b"]}),"unavailable");assert.equal(handoverEligibility({...valid,canRead:false}),"unavailable");});
test("accepted and unsubmitted handovers cannot be accepted",()=>{assert.equal(handoverEligibility({...valid,accepted:true}),"accepted");assert.equal(handoverEligibility({...valid,state:"draft"}),"unavailable");});
