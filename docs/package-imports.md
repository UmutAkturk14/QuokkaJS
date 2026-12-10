# Package module imports

Use the root API or import a specific module to keep unrelated modules out of your application bundle:

```ts
import { $, Core, Storage, Chrono, Utilities, Forms, Observers } from "quokka-toolkit";
```

For individual modules:

```ts
import { Chrono } from "quokka-toolkit/chrono";
import { Storage } from "quokka-toolkit/storage";
```

| Package entry | Exports |
| --- | --- |
| `quokka-toolkit` | `$`, `Core`, `Storage`, `Chrono`, `Utilities`, `Forms`, `Observers`; types `SelectorInput`, `CreationAttributes` |
| `quokka-toolkit/core` | `$`, `Core`; types `SelectorInput`, `CreationAttributes` |
| `quokka-toolkit/dom` | `DOM` |
| `quokka-toolkit/events` | `eventManager` and event callback/option types |
| `quokka-toolkit/geometry` | `geometry` |
| `quokka-toolkit/animations` | Animation functions and `css` |
| `quokka-toolkit/utilities` | `Utilities` singleton |
| `quokka-toolkit/storage` | `Storage` singleton |
| `quokka-toolkit/chrono` | `Chrono` class |
| `quokka-toolkit/observers` | `Observers` and callback/option/cleanup types |
| `quokka-toolkit/forms` | `Forms` and form input/result types |

JavaScript output targets ES2020; older engines require consumer-side transpilation. Runtime APIs still depend on the selected operations. See [syntax conventions](TypeScript%20Style%20Guide.md).

Every entry supports ESM `import` and CommonJS `require`, with declarations for each format. TypeScript consumers can use NodeNext, Node16, or Bundler resolution to follow package export conditions.

```js
const { Chrono } = require("quokka-toolkit/chrono");
console.log(Chrono.addMinutes(5, 0));
```

CommonJS output uses `.cjs`; ESM output uses `.js` within this ESM package. Use package entry names rather than internal `dist` paths. Root ESM and browser IIFE filenames remain `dist/quokka.es.js` and `dist/quokka.iife.js`; the IIFE exposes `Q`. ESM/CommonJS outputs may reference shared chunks, so distribute the whole `dist` directory.

## Browser requirements and storage timing

All entries can be imported without DOM or storage globals. Active observer subscriptions require the corresponding browser observer APIs; see [observer helpers](modules/observers.md). Form operations require a browser DOM; see [form utilities](modules/forms.md). Chrono calculations and non-browser utility methods work in a non-browser process. Core construction and DOM, event, geometry, and animation operations need browser APIs. Utility methods involving location, devices, orientation, or geolocation need their corresponding browser APIs when called; for example, `getQueryParam` needs `window` only when its default URL is used.

Importing `Storage` or reading `Storage.local`/`Storage.session` does not access browser storage. The first operation on a backend, such as `Storage.local.get(...)`, obtains that browser storage object and removes stale/expired records from that backend. Session storage is untouched until a session operation runs. Subsequent reads still remove expired requested entries as before. This replaces the previous import-time cleanup.

`Storage.cleanExpired()` explicitly scans both browser backends. `Storage.createWebStorage(store)` wraps a supplied Storage-compatible object and can be used without browser storage globals. Unavailable or denied browser storage errors propagate at the operation boundary; no in-memory fallback is implied.

## Build and verification

`npm run build` cleans generated `dist` output, then builds all entries, shared chunks, declarations, and the standalone IIFE. `npm run test:package` builds and packs the actual npm artifact, extracts it into a temporary consumer directory outside the repository, and verifies:

- All root/module ESM imports and CommonJS requires, with browser globals guarded against import-time access.
- Root/module implementation identity within each format and representative operations.
- Lazy backend access, automatic cleanup, and local/session isolation.
- Strict TypeScript consumers for ESM and CommonJS without source aliases, using Node16, NodeNext, and Bundler resolution.
- Bundles of individual module entries exclude unrelated modules and contain no private source aliases.

Imports allocate method tables, weak collections, and singleton wrappers but do not register listeners, inject styles, or access browser resources. Those actions occur through called methods. The package deliberately leaves `sideEffects` metadata unset; no blanket purity promise is made. Core intentionally includes its DOM/event/geometry delegation dependencies, while Chrono, Utilities, Storage, and Forms are independent of Core delegation.
