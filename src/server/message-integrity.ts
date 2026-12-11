import {isDeepStrictEqual} from "node:util";
/** Once sent, a message may only gain the current user's own acknowledgement, with the time they gave it. */
export function messageUpdateAllowed(original:Record<string,unknown>,next:Record<string,unknown>,name:string,now:number=Date.now()):boolean{
  const {ack:oldAck,...oldMessage}=original,{ack:newAck,...newMessage}=next;
  if(!isDeepStrictEqual(oldMessage,newMessage))return false;
  if(isDeepStrictEqual(oldAck,newAck))return true;
  if(!oldAck||typeof oldAck!=="object"||!newAck||typeof newAck!=="object")return false;
  const old=oldAck as Record<string,unknown>,updated=newAck as Record<string,unknown>;
  if(old.required!==true||updated.required!==true||!Array.isArray(old.by)||!Array.isArray(updated.by)||old.by.some((entry)=>typeof entry!=="string")||old.by.includes(name))return false;
  const by=[...old.by,name];
  if(isDeepStrictEqual(updated,{...old,by}))return true;
  // Acknowledgement times feed response-time reporting, so they must be this person's, recent, and add to the record without changing others.
  const times=updated.at,previous=old.at===undefined?{}:old.at;
  if(!times||typeof times!=="object"||Array.isArray(times)||typeof previous!=="object"||previous===null||Array.isArray(previous))return false;
  const stamp=(times as Record<string,unknown>)[name];
  if(typeof stamp!=="string"||!Number.isFinite(Date.parse(stamp))||Math.abs(Date.parse(stamp)-now)>10*60_000)return false;
  return isDeepStrictEqual(updated,{...old,by,at:{...previous,[name]:stamp}});
}
