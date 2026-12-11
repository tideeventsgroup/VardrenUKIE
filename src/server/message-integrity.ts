import {isDeepStrictEqual} from "node:util";
/** Once sent, a message may only gain the current user's own acknowledgement. */
export function messageUpdateAllowed(original:Record<string,unknown>,next:Record<string,unknown>,name:string):boolean{
  const {ack:oldAck,...oldMessage}=original,{ack:newAck,...newMessage}=next;
  if(!isDeepStrictEqual(oldMessage,newMessage))return false;
  if(isDeepStrictEqual(oldAck,newAck))return true;
  if(!oldAck||typeof oldAck!=="object"||!newAck||typeof newAck!=="object")return false;
  const old=oldAck as Record<string,unknown>,updated=newAck as Record<string,unknown>;
  if(old.required!==true||updated.required!==true||!Array.isArray(old.by)||!Array.isArray(updated.by)||old.by.some((entry)=>typeof entry!=="string")||old.by.includes(name))return false;
  return isDeepStrictEqual(updated,{...old,by:[...old.by,name]});
}
