# Type organization

Reusable types and interfaces live under `src/utils/types/`, grouped by the module or domain that owns them. Keep related types and interfaces together; declaration syntax does not determine ownership.

| Category | Contracts |
| --- | --- |
| `core` | Selector inputs, creation attributes, and data read/write records |
| `dom` | DOM method signatures, child inputs, and CSS property maps |
| `animations` | Glow colors and directional fade kinds |
| `geometry` | Geometry method signatures and element coordinates |
| `observers` | Native observation targets, callback payloads, options, and cleanup |
| `forms` | Form field inputs/results, serialization objects, and validation snapshots |
| `events` | Event handler records and event method signatures |
| `storage` | Storage entries, operations, key selectors, and parsed values |
| `chrono` | Date inputs, time units, expiry options, and expiry results |
| `utilities` | URL parsing, query parameters, debounce, measurements, and device/location contracts |
| `shared` | Contracts used across domains, such as plain objects |

## Cascading exports

Each category contains definition files and an `index.ts` that explicitly re-exports its reusable contracts. The root `src/utils/types/index.ts` re-exports those category barrels:

```text
storage/storage.ts -> storage/index.ts -> types/index.ts
utilities/url.ts   -> utilities/index.ts -> types/index.ts
```

Source modules import from the relevant category entry point using `import type`:

```ts
import type { WebStorageEntry } from "@type/storage";
import type { PlainObject } from "@type/shared";
```

Use `@type` for the root types barrel and `@type/<category>` for category imports. Alias destinations live in `tsconfig.paths.json`; see [import conventions](imports.md).

## Adding a contract

1. Choose the owning category and add the definition to an appropriately named file. Create a new definition file when it represents a distinct concern, such as another utilities domain alongside URL parsing.
2. Add an explicit `export type` to the category barrel and the root types barrel.
3. Import through category entry points and use type-only imports between domains so these dependencies do not initialize runtime modules.
4. Extend `tests/types/type-exports.ts` to check the category and root exports, then run `npm run test:types` and `npx tsc --noEmit`.

Keep implementation-private helpers, such as `CoreLike` and one-use insertion-position unions, beside their implementations. Core declaration merging stays with the class. Put a contract in `shared` only when multiple domains use it; avoid another miscellaneous catch-all.

Name duplicated shapes and meaningful method inputs/results in their owning category. For example, DOM glow signatures reuse `GlowColors`, and both geometry methods return `ElementCoordinates`. Reuse existing contracts instead of restating them inline. Simple nullable primitives and one-use private signatures can stay inline.

## Compatibility and package exports

The old `types/interfaces.ts` and `types/types.ts` files remain as type-only compatibility re-exports. They contain no definitions and are not entry points for new imports. Existing selector and creation-attribute exports through Core and the package root are preserved.

These source barrels do not add package subpath exports. Public root and module entries are configured separately in package.json; see [package imports](package-imports.md). Rollup bundles the declarations so consumers do not need source paths or private aliases.
