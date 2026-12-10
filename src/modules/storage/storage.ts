import type { PlainObject } from "@type/shared";
import type {
  WebStorage,
  WebStorageEntry,
  ParsedType,
  StorageManager,
} from "@type/storage";

function buildKey(name: string, namespace?: string): string {
  return namespace ? `${namespace}-${name}` : name;
}

function parseStoredValue(raw: string | null): ParsedType {
  if (raw === null) return null;
  try {
    const parsed: object = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && "value" in parsed) {
      const value: ParsedType = (parsed as { value: ParsedType }).value;
      if (
        "expiresAt" in parsed &&
        typeof parsed.expiresAt === "number" &&
        Date.now() > parsed.expiresAt
      ) {
        return null;
      }
      return value;
    }
    if (
      typeof parsed === "string" ||
      typeof parsed === "boolean" ||
      typeof parsed === "object"
    ) {
      return parsed;
    }
    return raw;
  } catch {
    return raw;
  }
}

function isExpiredStoredValue(raw: string | null): boolean {
  if (raw === null) return false;
  try {
    const record: unknown = JSON.parse(raw);
    return !!record && typeof record === "object" && "value" in record &&
      "expiresAt" in record && typeof record.expiresAt === "number" && Date.now() > record.expiresAt;
  } catch {
    return false;
  }
}

function isDate(value: unknown): value is Date {
  return Object.prototype.toString.call(value) === "[object Date]";
}

/** Namespaced local/session storage with expiring entries and cleanup. */
class QuokkaStorage {
  private initializedStores = new WeakSet<globalThis.Storage>();

  private cleanStore(store: globalThis.Storage): void {
    for (let i: number = store.length - 1; i >= 0; i--) {
      const key: string | null = store.key(i);
      if (!key) continue;
      const raw: string | null = store.getItem(key);
      if (isExpiredStoredValue(raw)) {
        store.removeItem(key);
      }
    }
  }

  private initializeStore(store: globalThis.Storage): globalThis.Storage {
    if (!this.initializedStores.has(store)) {
      this.cleanStore(store);
      this.initializedStores.add(store);
    }
    return store;
  }

  cleanExpired(): void {
    [localStorage, sessionStorage].forEach((store) => this.cleanStore(store));
  }

  createWebStorage(store: globalThis.Storage): WebStorage {
    return this.buildWebStorage(() => store);
  }

  private buildWebStorage(resolveStore: () => globalThis.Storage): WebStorage {
    // Merge nested objects recursively; replace arrays and scalar values.
    function deepUpdate(
      target: PlainObject,
      updates: PlainObject
    ): PlainObject {
      const result: PlainObject = { ...target };

      for (const key in updates) {
        const updateVal = updates[key];
        const targetVal = target[key];

        const bothAreObjects =
          updateVal &&
          typeof updateVal === "object" &&
          !Array.isArray(updateVal) &&
          targetVal &&
          typeof targetVal === "object" &&
          !Array.isArray(targetVal);

        if (bothAreObjects) {
          result[key] = deepUpdate(targetVal, updateVal);
        } else {
          result[key] = updateVal;
        }
      }

      return result;
    }

    return {
      get: (key: string): object | ParsedType => {
        const raw: string | null = resolveStore().getItem(key);
        const parsed: ParsedType = parseStoredValue(raw);
        if (parsed === null && isExpiredStoredValue(raw)) {
          resolveStore().removeItem(key);
        }
        return parsed;
      },

      set: ({ name, value, expires, namespace }: WebStorageEntry): void => {
        const fullKey: string = buildKey(name, namespace);
        const expiresAt: number | undefined = isDate(expires)
          ? expires.getTime()
          : expires;
        const record: string = JSON.stringify({
          value,
          ...(expires != null ? { expiresAt } : {}),
        });
        resolveStore().setItem(fullKey, record);
      },

      update: ({ name, value, expires, namespace }: WebStorageEntry): void => {
        const fullKey = buildKey(name, namespace);
        const raw = resolveStore().getItem(fullKey);

        function isPlainObject(value: unknown): value is PlainObject {
          return (
            value !== null && typeof value === "object" && !Array.isArray(value)
          );
        }

        let existing: PlainObject = {};
        if (raw !== null) {
          const parsed = parseStoredValue(raw);
          if (isPlainObject(parsed)) {
            existing = parsed;
          }
        }

        let updated: PlainObject | typeof value;

        if (isPlainObject(value)) {
          updated = deepUpdate(existing, value);
        } else {
          updated = value;
        }

        const expiresAt = isDate(expires) ? expires.getTime() : expires;
        const record = JSON.stringify({
          value: updated,
          ...(expires != null ? { expiresAt } : {}),
        });

        resolveStore().setItem(fullKey, record);
      },

      remove: ({ name, namespace }): void => {
        const fullKey: string = buildKey(name, namespace);
        resolveStore().removeItem(fullKey);
      },

      clear: () => resolveStore().clear(),

      has: ({ name, namespace }): boolean => {
        return (
          this.createWebStorage(resolveStore()).get(buildKey(name, namespace)) !== null
        );
      },

      keys: () => Object.keys(resolveStore()),
      values: () => Object.values(resolveStore()) as string[],
      entries: () => Object.entries(resolveStore()) as [string, string][],
      length: () => resolveStore().length,
    };
  }

  local: WebStorage = this.buildWebStorage(() => this.initializeStore(localStorage));
  session: WebStorage = this.buildWebStorage(() => this.initializeStore(sessionStorage));
}

const storage: StorageManager = new QuokkaStorage();
export default storage;
