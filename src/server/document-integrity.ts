import {isDeepStrictEqual} from "node:util";
export function documentFileUnchanged(original:Record<string,unknown> | null, proposed:{attachment?:unknown;sourceRef?:string}):boolean{
  return isDeepStrictEqual(original?.attachment,proposed.attachment)&&isDeepStrictEqual(original?.sourceRef,proposed.sourceRef);
}
