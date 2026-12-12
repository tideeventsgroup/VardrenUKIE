type Who = { from?: unknown; fromId?: unknown };

/** Chat identity is the account id. Display names are not unique, so they are only a fallback for old messages. */
export const isSender = (message: Who, me: { id: string; name: string }) => (typeof message.fromId === "string" ? message.fromId === me.id : message.from === me.name);
export const sameSender = (a: Who, b: Who) => (typeof a.fromId === "string" && typeof b.fromId === "string" ? a.fromId === b.fromId : a.from === b.from);
