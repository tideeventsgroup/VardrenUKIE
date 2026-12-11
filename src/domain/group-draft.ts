/** Limits shared with the communications.startGroup endpoint and the database participant check (2–30 members including the creator). */
export const GROUP_NAME_MIN=2;
export const GROUP_NAME_MAX=120;
export const GROUP_PARTICIPANTS_MAX=29;

export type GroupDraftErrors={name?:string;participants?:string};

export function groupDraftErrors(name:string,participants:string[],selfId?:string):GroupDraftErrors{
  const errors:GroupDraftErrors={};
  const trimmed=name.trim();
  if(trimmed.length<GROUP_NAME_MIN)errors.name=`Enter a group name of at least ${GROUP_NAME_MIN} characters.`;
  else if(trimmed.length>GROUP_NAME_MAX)errors.name=`Keep the group name to ${GROUP_NAME_MAX} characters or fewer.`;
  if(!participants.length)errors.participants="Choose at least one colleague.";
  else if(participants.length>GROUP_PARTICIPANTS_MAX)errors.participants=`A group can include up to ${GROUP_PARTICIPANTS_MAX} colleagues as well as you.`;
  else if(new Set(participants).size!==participants.length||(selfId!==undefined&&participants.includes(selfId)))errors.participants="Choose different colleagues and do not select your own account.";
  return errors;
}
