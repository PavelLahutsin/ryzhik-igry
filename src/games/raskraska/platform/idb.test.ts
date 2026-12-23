/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * A hand-rolled IndexedDB where the test fires request.onsuccess,
 * tx.oncomplete and tx.onabort by hand: a write is only durable once the
 * transaction commits, and the commit can still abort (quota) afterwards.
 */
type Handler = (() => void) | null;
type FakeRequest = { onsuccess: Handler; onerror: Handler; result: unknown; error: unknown };
type FakeTx = { oncomplete: Handler; onabort: Handler };

function harness() {
  const requests: FakeRequest[] = [];
  const transactions: FakeTx[] = [];
  const values = new Map<string, unknown>();
  const makeRequest = (result: unknown): FakeRequest => {
    const request: FakeRequest = { onsuccess: null, onerror: null, result, error: null };
    requests.push(request);
    return request;
  };
  const objectStore = {
    get: vi.fn((key: string) => makeRequest(values.get(key))),
    put: vi.fn((value: unknown, key: string) => {
      values.set(key, value);
      return makeRequest(key);
    }),
    delete: vi.fn((key: string) => {
      values.delete(key);
      return makeRequest(undefined);
    }),
  };
  const db = {
    transaction: vi.fn(() => {
      const tx: FakeTx & { objectStore: () => typeof objectStore } = {
        oncomplete: null,
        onabort: null,
        objectStore: () => objectStore,
      };
      transactions.push(tx);
      return tx;
    }),
  };
  const openRequest = {
    onupgradeneeded: null as Handler,
    onsuccess: null as Handler,
    onerror: null as Handler,
    onblocked: null as Handler,
    result: db,
  };
  const indexedDB = { open: vi.fn(() => openRequest) };
  return { requests, transactions, values, objectStore, db, openRequest, indexedDB };
}

let h: ReturnType<typeof harness>;
let idb: (typeof import("./idb"))["idb"];

const flush = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

/** Runs the pending open request and lets run() attach its handlers. */
async function openDb(): Promise<void> {
  h.openRequest.onsuccess!();
  await flush();
}

function track(promise: Promise<unknown>): () => boolean {
  let settled = false;
  void promise.then(
    () => {
      settled = true;
    },
    () => {
      settled = true;
    },
  );
  return () => settled;
}

beforeEach(async () => {
  vi.resetModules();
  h = harness();
  vi.stubGlobal("indexedDB", h.indexedDB);
  ({ idb } = await import("./idb"));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("idb waits for the transaction commit", () => {
  it("put resolves only on tx.oncomplete, not on request.onsuccess", async () => {
    const promise = idb.set("k", { a: 1 });
    const settled = track(promise);
    await openDb();
    expect(h.objectStore.put).toHaveBeenCalledWith({ a: 1 }, "k");
    h.requests[0].onsuccess!();
    await flush();
    expect(settled()).toBe(false);
    h.transactions[0].oncomplete!();
    await expect(promise).resolves.toBe(true);
  });

  it("get resolves only on tx.oncomplete, not on request.onsuccess", async () => {
    h.values.set("k", "значение");
    const promise = idb.get<string>("k");
    const settled = track(promise);
    await openDb();
    h.requests[0].onsuccess!();
    await flush();
    expect(settled()).toBe(false);
    h.transactions[0].oncomplete!();
    await expect(promise).resolves.toBe("значение");
  });

  it("del resolves only on tx.oncomplete, not on request.onsuccess", async () => {
    h.values.set("k", "v");
    const promise = idb.remove("k");
    const settled = track(promise);
    await openDb();
    expect(h.objectStore.delete).toHaveBeenCalledWith("k");
    h.requests[0].onsuccess!();
    await flush();
    expect(settled()).toBe(false);
    h.transactions[0].oncomplete!();
    await expect(promise).resolves.toBeUndefined();
  });
});

describe("idb transaction abort", () => {
  it("a commit abort after request.onsuccess does not report the put as saved", async () => {
    const promise = idb.set("k", "v");
    await openDb();
    h.requests[0].onsuccess!();
    await flush();
    // Quota abort at commit time: the request already looked successful.
    h.transactions[0].onabort!();
    await expect(promise).resolves.toBe(false);
  });

  it("an abort without any request error settles the put instead of hanging", async () => {
    const promise = idb.set("k", "v");
    await openDb();
    expect(h.requests[0].error).toBeNull();
    h.transactions[0].onabort!();
    const result = await Promise.race([
      promise,
      new Promise((resolve) => setTimeout(() => resolve("hung"), 200)),
    ]);
    expect(result).toBe(false);
  });

  it("an abort without any request error settles the get instead of hanging", async () => {
    const promise = idb.get("k");
    await openDb();
    h.transactions[0].onabort!();
    const result = await Promise.race([
      promise,
      new Promise((resolve) => setTimeout(() => resolve("hung"), 200)),
    ]);
    expect(result).toBeNull();
  });
});
