# Testing and validation

Run `npm run check` for the complete validation pipeline. It runs lint, source and runtime-test type checks, unit coverage, one clean build, generated/isolated consumer type checks, actual packed-package smoke/isolation checks, and real Chrome form/observer suites. Steps stop at the first failure. A compatible Chrome/Chromium is required; set CHROME_BIN if its executable is not google-chrome.

The shared pipeline builds once before output consumers run. Do not run standalone commands that clean dist concurrently. Individual test:types/test:package/browser commands remain useful standalone and build their own output.

CI runs this pipeline on Node 22 and 24, explicitly provisions Chrome, and uploads coverage reports even when later checks fail. Dependencies install from the lockfile without lifecycle scripts, and the pipeline builds explicitly. Local validation currently uses Node 20; CI results must be confirmed on GitHub after publication.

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

Branch percentages alone are misleading when entire functions have never run. No threshold is chosen before behavior gaps are filled and the result is measured. The baseline is not a target test count. Older presence-only checks and uncovered modules are tracked in #38's remaining behavioral/browser work.
