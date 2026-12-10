# TypeScript and modern JavaScript conventions

Use idiomatic ES6+ TypeScript for library code and ES modules for repository scripts. `eslint.config.mjs` is the runnable source of lint rules. It replaces the former CommonJS `.eslintrc.js`, which could not load within this ESM package.

## Runtime and output baseline

Published JavaScript targets **ES2020**. TypeScript preserves optional chaining and nullish coalescing instead of lowering them into temporary var declarations and repeated conditionals. Rollup generates ES2015-style glue for ESM, CommonJS, and the browser IIFE. CommonJS is an entry format and still contains modern JavaScript syntax.

This raises the previous ES2016 syntax baseline. Consumers whose engines cannot parse ES2020 must transpile the package themselves; no separate legacy bundle is shipped. ESNext is not an output target because the syntax baseline should not change implicitly with compiler upgrades.

Syntax support does not supply missing runtime APIs. Each operation still needs its documented capabilities: for example, structuredClone, browser storage, FormData, or the corresponding observer. Polyfills and application bundling remain consumer decisions. Importing the package stays browser-independent. See [package imports](package-imports.md) for per-module requirements.

Repository scripts use Node ESM features such as top-level await and are validated on the available Node 20 runtime; the Chrome checks use an installed compatible Chrome/Chromium. These test environments are not a complete browser-version compatibility matrix.

One generated var remains deliberately: the standalone IIFE's top-level `var Q` creates the existing global `window.Q` binding. Replacing it with a top-level const would change global-object access. The packed-package audit allows only this bridge and rejects other generated var declarations. TypeScript class fields can still emit constructor assignments at ES2020; those assignments preserve the established field behavior and are not an ES5 rewrite.

## Syntax choices

- Use const unless reassignment is needed, then let. Do not write var in source or scripts.
- Prefer object/property shorthand, destructuring, template literals, and appropriate rest/spread syntax when they make the operation clearer.
- Prefer arrow callbacks and wrappers when lexical this is intended. Keep ordinary functions for dynamic receivers, hoisting, or construction. Named constructor mocks are valid functions, not candidates for arrow conversion.
- Use optional chaining for optional property access. Preserve typeof guards for possibly absent globals; an undeclared variable still throws with optional chaining.
- Use nullish coalescing only for null/undefined defaults. Do not replace logical-OR fallbacks that intentionally also handle zero, false, or empty strings.
- Use async/await when it improves existing promise flows without changing ordering. Native callback APIs may still need a Promise wrapper.

Ordinary function declarations, Object.assign, and concat are valid modern JavaScript. Keep the form that preserves semantics. For example, animation methods intentionally receive a Core through call, and replacing concat with iterable spread can change sparse-array behavior. Avoid mechanical conversions just to remove keywords.

## Types and modules

Use source aliases and type-only imports/exports; see [imports](imports.md). Group reusable types by their owning module and cascade exports through category barrels; see [type organization](types.md).

Define public method contracts explicitly, either on declarations or through a typed interface such as FormMethods or ObserverMethods. Let contextual inference describe local callbacks and values when that is clearer. Add annotations where they communicate a contract or avoid ambiguity rather than duplicating every inferred literal type.

Prefer unknown with narrowing for new unchecked inputs. Do not widen public contracts or rewrite existing shared any types as part of unrelated syntax changes. Keep runtime checks where a type assertion alone cannot validate incoming values.

## Readability

Use descriptive names, two-space indentation, and concise comments explaining non-obvious intent. Follow the surrounding quote/formatting style when editing existing files rather than reformatting unrelated code. Keep receiver-dependent behavior and native timing visible.

## Enforcement and verification

Run `npm run lint` or `npm run lint:fix`. The flat configuration covers production TypeScript, TypeScript tests/configuration, and handwritten mjs tooling. Generated dist and node_modules are excluded. Inline browser fixtures are reviewed and exercised by their browser runners rather than parsed as standalone lint inputs.

Rules enforce no-var, prefer-const, shorthand/template/rest/spread forms, suitable arrow callbacks, type-only imports, and selected basic safeguards. Named functions are allowed where constructor/receiver semantics matter. The previous configuration's broad annotation, documentation, formatting, and type-aware audit aspirations are not represented as a passing guarantee. Broader quality and coverage work belongs to issue #38; source and consumer type checks remain separate requirements.

Run the relevant checks before committing:

```sh
npm run lint
npx tsc --noEmit
npm test -- --run
npm run test:types
npm run test:package
npm run test:forms:browser
npm run test:observers:browser
```

Build generated files through Rollup, never by hand-editing dist. Packed-package checks parse emitted JavaScript and reject downlevel var declarations except the documented IIFE bridge. Consumer tests still validate both ESM and CommonJS declarations without source aliases.

Syntax transformations that could affect receivers, callbacks, cancellation, falsy values, sparse iteration, or asynchronous ordering need focused behavioral validation. Preserve the existing public API and module-import boundaries.
