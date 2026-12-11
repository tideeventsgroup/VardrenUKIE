import {createHash} from "node:crypto";
export function directChannelReference(organizationId:string,first:string,second:string){
  const participants=[first,second].sort();
  return "dm-"+createHash("sha256").update(JSON.stringify([organizationId,...participants])).digest("hex").slice(0,40);
}
