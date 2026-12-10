# Import aliases

`tsconfig.paths.json` is the single source of truth for internal import aliases. TypeScript and editors inherit it through `tsconfig.json`. Rollup uses the same configuration for JavaScript and declaration builds. Vitest converts its mappings through `config/import-aliases.mjs`; it has no separate alias table.

| Alias | Destination |
| --- | --- |
| `@quokka` | Package source entry point (`src/main.ts`) |
| `@modules`, `@modules/*` | Module barrel and module paths |
| `@utils`, `@utils/*` | Utility barrel (animation helpers) and utility paths |
| `@type`, `@type/*` | Root types barrel and category/definition paths |
| `@test-helpers/*` | Runtime test helper files |

Use aliases for source imports and re-exports, including same-directory references. Prefer category or module barrels from other modules; barrels re-export their definition files by alias. Type-only dependencies use `import type` and `export type`.

```ts
import { $ } from "@modules/core";
import { css } from "@utils";
import type { WebStorageEntry } from "@type/storage";
```

The type alias is singular: `@type`. TypeScript rejects `@types/core` with TS6137 because `@types/*` is reserved for declaration-package imports.

## Adding or changing an alias

1. Edit `compilerOptions.paths` in `tsconfig.paths.json`. Paths are relative to its `baseUrl`, the repository root. Each alias has exactly one target.
2. Add an exact mapping for a bare import to an existing barrel or file. Add a matching `/*` mapping when subpaths are needed; a wildcard alone does not provide the bare import.
3. Run `npx tsc --noEmit`, `npm test -- --run`, and `npm run test:types`. Restart the editor TypeScript service if it retains an old mapping.

The Vitest adapter derives exact-match regular expressions and wildcard replacements from these entries. Do not copy destinations into another tool configuration.

## Published output

Aliases are internal source conveniences; package consumers use the published package API. Rollup resolves them into bundled JavaScript and declarations. The package-consumer check in `tsconfig.package-tests.json` deliberately has no aliases and checks the built declarations independently. Keep its imports pointing at built output, rather than changing them to source aliases.

Alias-based type organization checks still run separately through `tsconfig.type-tests.json`. Published module entries and loading checks are described in [package imports](package-imports.md).
