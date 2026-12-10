# Testing and validation

Run `npm run check` for the complete validation pipeline. It runs lint, source and runtime-test type checks, unit coverage, one clean build, generated/isolated consumer type checks, actual packed-package smoke/isolation checks, and real Chrome form/observer/geometry/animation suites. Steps stop at the first failure. A compatible Chrome/Chromium is required; set CHROME_BIN if its executable is not google-chrome.

The shared pipeline builds once before output consumers run. Do not run standalone commands that clean dist concurrently. Individual test:types/test:package/browser commands remain useful standalone and build their own output.

CI runs this pipeline on Node 22 and 24, explicitly provisions Chrome, and uploads coverage reports and available browser failure artifacts even when later checks fail. Dependencies install from the lockfile without lifecycle scripts, and the pipeline builds explicitly. Local validation currently uses Node 20; CI results must be confirmed on GitHub after publication.

## Test isolation and types

Use the Vitest jsdom environment's own document/window/constructors. Reset the document body rather than assigning a separate JSDOM document. Build selections after fixture creation, assert expected target counts, and check callback counts explicitly. Cross-window tests must create and dispose their own frames/windows.

The global setup requires an assertion in every test and restores mocks/globals. Timing and subscription tests must assert cleanup before teardown; restoring state is not evidence that the implementation released its resources.

`npm run test:runtime-types` includes runtime tests, their helpers/setup, and expected-error directives. Generated declaration tests are separate from implementation types, and packed consumer tests resolve the public package without source aliases.

## Initial baseline for issue #38

After fixing realm/selection isolation and empty pseudo-selector tests, 242 tests pass. V8 coverage includes all src TypeScript, including unimported files; only declaration files are excluded. Reports are text, HTML, JSON summary, and LCOV in ignored coverage/. Erased types/empty modules can display zero executable coverage and are also checked by declaration/package tests.

| Metric | Initial baseline |
| --- | ---: |
| Statements / lines | 60.96% |
| Functions | 64.86% |
| Branches | 89.41% |

Branch percentages alone are misleading when entire functions have never run. The baseline is not a target test count. Presence-only checks have since been replaced with behavioral assertions.

## Behavioral coverage and gates

The expanded suite has 263 tests; statement/line coverage is 97.69%, functions 97.36%, and branches 94.19% on local Node 20. The configured floors leave measured headroom for engine/reporting differences and small source changes; they are regression guards, not a claim that every behavior is tested. Global floors are 96% statements/lines, 95% functions, and 92% branches. Additional group floors protect the areas that previously had large holes:

| Source group | Statements / lines | Functions | Branches |
| --- | ---: | ---: | ---: |
| Utilities + Storage | 97% | 95% | 95% |
| Geometry + Chrono | 98% | 98% | 89% |
| Animations | 98% | 98% | 84% |
| Core implementation | 89% | 83% | 90% |

Groups aggregate their matching files; global coverage still includes them. Core has lower function coverage because some legacy aliases/fallbacks remain uncovered. Animation branches include optional/default arguments. Unreachable DOM insertion switch arms and empty/type-only modules remain visible rather than being excluded to raise scores. Browser execution is a separate correctness gate and is not mixed into V8 unit coverage.

| Contract | Main verification |
| --- | --- |
| Core selectors, iteration, attributes/data, classes, traversal, chain/getter returns | core and public-api runtime suites; emitted declaration expectations |
| HTML/element cloning, native actions, CSS priority, animation phases and timer/frame completion | dom-animations suite with explicit target counts, fake clocks and cleanup assertions |
| Event delegation, receiver, options, removal and disposal | events suite; package/type consumers |
| URL parsing/encoding, falsy values, cloning/merging, timing helpers, native environment results/errors | utilities and utilities-modernization suites |
| Namespaces, update semantics, expiry equality/past boundaries, quotas, unrelated native records | both backends in storage suite |
| Signed differences, rounding, singular/plural and zero/subsecond boundaries | frozen-clock chrono suite |
| Geometry arithmetic and real box models, scrolling, viewport edges | controlled geometry suite plus real Chrome geometry fixture |
| FormData ordering/duplicates, native controls, validity and validation | forms runtime/types and eight Chrome scenarios |
| Observer delivery, native entries, rendering and subscription cleanup | observers runtime/types and seven Chrome scenarios |
| Package exports, browser-free imports, isolation, ESM/CJS and resolver compatibility | packed eleven-entry consumer checks; Node16/NodeNext/Bundler compilation |

`val()` currently reads the value attribute, not an edited form control's live value. The tests preserve this existing contract; use the Forms API for native form values. Legacy directionalFade has no disposer; its test explicitly removes the installed listener/style. Adding an animation disposal API is separate feature work.

## Chrome checks and diagnostics

All browser suites share scripts/browser-checks.mjs. It serves the built output on a loopback port, uses an isolated temporary Chrome profile, awaits actual rendering frames through CDP, enforces a deadline, and closes Chrome/server/profile on success or failure. It does not substitute virtual time for layout. Set `CHROME_BIN=/path/to/chrome` when needed.

The nine geometry/animation scenarios check numeric box models and offsets, native scrolling, all viewport edges, rendered zoom interpolation, final fade/slide visibility and heights, horizontal computed transforms, and shake/glow completion. Timer counts and every scheduled animation phase are additionally checked in units; browser timing checks use bounded polling rather than exact frame counts.

On browser failures, ignored `test-results/<suite>/` contains failure.json (summary/error and Chrome stderr), plus page.html and page.png when the browser remains responsive. Each suite clears its prior diagnostic directory when starting. CI uploads these with coverage even when validation fails; hard browser crashes/timeouts may only have JSON diagnostics. Unit reports are also generated on failure.

Useful focused commands:

- `npm run test:runtime-types`
- `npm run test:coverage`
- `npm test -- --run --sequence.shuffle --sequence.seed=38` to check order independence
- `npm run test:geometry:browser` to build and run rendered geometry/animations
- `node scripts/test-forms-browser.mjs` (or observers/geometry-animations) to reuse an existing build

CI checks Node 22/24 with stable Chrome; hosted results are established only after the PR runs. This is Chromium coverage, not a cross-browser compatibility guarantee.
