/** Encrypted, account-scoped pending writes. Keys are non-extractable browser CryptoKeys. */
export type PendingCollection<T = unknown> = { previous: T[]; next: T[] };
type Sealed = { id: string; version: string; iv: Uint8Array<ArrayBuffer>; ciphertext: ArrayBuffer };
const DATABASE = "vardren-outbox-v1";
let database: Promise<IDBDatabase> | undefined;
const keys = new Map<string, Promise<CryptoKey>>();

function openDatabase() {
  database ??= new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === "undefined") { reject(new Error("Offline storage is unavailable in this browser.")); return; }
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore("keys");
      request.result.createObjectStore("pending", { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => { database = undefined; reject(request.error); };
    request.onblocked = () => { database = undefined; reject(new Error("Close older Vardren tabs to enable offline storage.")); };
  });
  return database;
}

async function transact<T>(store: string, mode: IDBTransactionMode, operation: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await openDatabase();
  return new Promise<T>((resolve, reject) => {
    const transaction = db.transaction(store, mode);
    const request = operation(transaction.objectStore(store));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onerror = () => reject(transaction.error ?? request.error);
    transaction.onabort = () => reject(transaction.error ?? new Error("Offline storage transaction was interrupted."));
  });
}

function encryptionKey(scope: string) {
  let pending = keys.get(scope);
  if (!pending) {
    pending = (async () => {
      const existing = await transact<CryptoKey | undefined>("keys", "readonly", (store) => store.get(scope));
      if (existing) return existing;
      const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
      // add() arbitrates concurrent tabs: never replace a key that encrypted existing writes.
      try { await transact("keys", "readwrite", (store) => store.add(key, scope)); return key; }
      catch {
        const winner = await transact<CryptoKey | undefined>("keys", "readonly", (store) => store.get(scope));
        if (!winner) throw new Error("Could not create the offline encryption key.");
        return winner;
      }
    })().catch((error) => { keys.delete(scope); throw error; });
    keys.set(scope, pending);
  }
  return pending;
}

const identity = (scope: string, collection: string) => `${scope}:${collection}`;

export async function savePending(scope: string, collection: string, pending: PendingCollection, expectedVersion?: string) {
  const id = identity(scope, collection);
  const key = await encryptionKey(scope);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: new TextEncoder().encode(id) }, key,
    new TextEncoder().encode(JSON.stringify(pending)),
  );
  const version = crypto.randomUUID();
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction("pending", "readwrite");
    const store = transaction.objectStore("pending");
    const request = store.get(id);
    let conflict = false;
    request.onsuccess = () => {
      const existing = request.result as Sealed | undefined;
      if (existing && existing.version !== expectedVersion) { conflict = true; transaction.abort(); return; }
      store.put({ id, iv, ciphertext, version } satisfies Sealed);
    };
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(new Error(conflict ? "Another Vardren tab changed this queue. Reload this workspace before editing further." : "Could not save the offline queue."));
    transaction.onerror = () => reject(transaction.error);
  });
  return version;
}

export async function readPending<T>(scope: string, collection: string): Promise<(PendingCollection<T> & { version: string }) | null> {
  const id = identity(scope, collection);
  const sealed = await transact<Sealed | undefined>("pending", "readonly", (store) => store.get(id));
  if (!sealed) return null;
  const key = await encryptionKey(scope);
  const plaintext = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: sealed.iv, additionalData: new TextEncoder().encode(id) }, key, sealed.ciphertext,
  );
  const pending = JSON.parse(new TextDecoder().decode(plaintext)) as PendingCollection<T>;
  if (!Array.isArray(pending.previous) || !Array.isArray(pending.next)) throw new Error("The offline queue could not be read. Its data has been retained.");
  return { ...pending, version: sealed.version };
}

export async function removePending(scope: string, collection: string, version: string) {
  const db = await openDatabase();
  return new Promise<void>((resolve, reject) => {
    const transaction = db.transaction("pending", "readwrite");
    const store = transaction.objectStore("pending");
    const request = store.get(identity(scope, collection));
    request.onsuccess = () => {
      if ((request.result as Sealed | undefined)?.version === version) store.delete(identity(scope, collection));
    };
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error ?? new Error("Could not acknowledge the offline queue."));
  });
}
