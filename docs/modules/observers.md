# Observer helpers

Import `Observers` from `quokka-toolkit/observers` or the package root. The optional module wraps native intersection, resize, and mutation observers; it does not add subscriptions to Core's numeric geometry getters. Importing it needs no browser globals.

```ts
import { Observers } from "quokka-toolkit/observers";

const controller = new AbortController();
const stop = Observers.visibility(document.querySelectorAll(".card"), entry => {
  if (entry.isIntersecting) entry.target.classList.add("visible");
}, { rootMargin: "100px", once: true, signal: controller.signal });

stop();
stop(); // Cleanup is safe to repeat.
controller.abort();
```

## Targets and cleanup

Each helper accepts a single target or an iterable such as an array, Set, NodeList. Targets are snapshotted and deduplicated when the helper is called; later additions to a live collection are not automatically observed. Pass elements explicitly rather than selector strings. An iterable element such as a select remains one target.

Every helper returns an idempotent `() => void` cleanup function. Manual cleanup and AbortSignal disconnect the underlying observer, detach the abort hook, and prevent later consumer callbacks, including queued native deliveries. If cleanup/abort occurs inside a per-entry callback, remaining entries in that delivery are skipped. Partial setup failures disconnect targets already registered before the native error is rethrown.

An empty target collection or an already-aborted signal returns a no-op cleanup without requiring the native API. Otherwise a missing API throws an explicit Error; constructor/observe errors propagate after cleanup. There is no polling fallback. Browser globals are resolved at subscription time, so polyfills can be installed before calling a helper.

Callbacks receive native entry/record objects without modification. Native scheduling and callback exceptions remain native behavior. Keep the cleanup function and call it when its UI owner is disposed; removing a node alone does not call helper cleanup.

## Visibility

```ts
const stopVisibility = Observers.visibility(targets, entry => {
  console.log(entry.target, entry.isIntersecting, entry.intersectionRatio);
}, { root: scrollContainer, rootMargin: "20px", threshold: [0, 0.5, 1] });
```

Targets must be Elements. One IntersectionObserver serves the subscription. Native root, rootMargin, and threshold options are forwarded to its constructor; once and signal are helper options.

The callback runs per native entry, including initial/non-intersecting reports. Native intersection describes geometry, not guaranteed visual visibility or occlusion. Native initial delivery and threshold behavior are unchanged.

With `{ once: true }`, each target is unobserved before its first entry with `isIntersecting === true` is delivered to the consumer. Earlier non-intersecting entries do not consume it. This uses native isIntersecting, not an additional ratio threshold. Other targets continue until they intersect or cleanup/abort runs. After the last target completes, the observer disconnects and the signal hook is removed before that final callback runs, even if it throws or redispatches work.

## Resize

```ts
const stopResize = Observers.resize(targets, entry => {
  console.log(entry.target, entry.contentRect, entry.borderBoxSize);
}, { box: "border-box", signal: controller.signal });
```

Targets must be Elements. One ResizeObserver serves the subscription; native box options are forwarded to observe on each target. The callback runs per native ResizeObserverEntry. Native content-box defaults, box availability, batching order, and loop limitations apply. Avoid writes that create resize feedback loops.

## Mutations

```ts
const stopMutations = Observers.mutations(container, records => {
  for (const record of records) console.log(record.type, record.target, record.oldValue);
}, { attributes: true, attributeOldValue: true, childList: true, subtree: true });
```

Targets may be any Nodes, including Document and text nodes. One MutationObserver serves the subscription, and the callback receives its native MutationRecord array per batch.

If no native options are supplied (including an empty or signal-only object), defaults are `{ childList: true, subtree: true }`. Otherwise supplied native options are forwarded without merging defaults. Native option implications and validation still apply: for example, attributeOldValue can imply attributes, while explicitly disabling every observation category is invalid. The helper adds only signal; it has no mutation once option.

Cleanup discards pending records rather than delivering them synchronously. To capture changes, keep the subscription active until its native batch has been delivered.

## Types and verification

The public observer entry exports ObserverTargets, ObserverCleanup, VisibilityCallback, ResizeCallback, MutationCallback, VisibilityOptions, ResizeOptions, MutationOptions, and ObserverMethods. Definitions live in the observers type category and cascade through the root types barrel.

- `npm test -- --run tests/observers.test.ts`: controlled observer tests for options, target identity, per-target once, queued delivery guards, partial failures, abort, and repeated cleanup.
- `npm run test:observers:browser`: builds and runs seven real Chrome scenarios for scrolling/intersection geometry, per-target once, border-box resize, native mutation batches/old values, abort, and setup failure cleanup. Set CHROME_BIN for a compatible Chrome/Chromium executable.
- `npm run test:types`: native callback payloads, option/target errors, cleanup return types, and generated declaration checks.
- `npm run test:package`: isolated packed ESM/CommonJS imports, no-browser import guards, Node16/NodeNext/Bundler consumers, and module isolation.

The Chrome runner uses a temporary profile, loopback HTTP server, and debugging pipe to wait for real rendering frames. It installs no browser automation dependencies.
