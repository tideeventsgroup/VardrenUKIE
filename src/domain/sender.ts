type Who = { from: string; fromId?: string };

/** Chat identity is the account id. Display names are not unique, so they are only a fallback for old messages. */
export const isSender = (message: Who, me: { id: string; name: string }) => (message.fromId ? message.fromId === me.id : message.from === me.name);
export const sameSender = (a: Who, b: Who) => (a.fromId && b.fromId ? a.fromId === b.fromId : a.from === b.from);
