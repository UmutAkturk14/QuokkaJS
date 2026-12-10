export interface WebStorageEntry {
  name: string;
  value: string | object | boolean;
  /** Expiry as a Date or UNIX timestamp in milliseconds; stored as `expiresAt`. */
  expires?: number | Date;
  namespace?: string;
}

export interface WebStorage {
  get(params: string): object | ParsedType;

  set(entry: WebStorageEntry): void;
  update(entry: WebStorageEntry): void;

  remove(params: StorageKey): void;

  clear(): void;

  /** True if the key exists and has not expired. */
  has(params: StorageKey): boolean;

  keys(): string[];
  values(): string[];
  entries(): [string, string][];
  length(): number;
}

export type ParsedType = string | object | boolean | null;

export type StorageKey = Pick<WebStorageEntry, "name" | "namespace">;

export interface StorageManager {
  local: WebStorage;
  session: WebStorage;
  cleanExpired(): void;
  createWebStorage(store: globalThis.Storage): WebStorage;
}
