# Events and delegation

Core exposes chainable `on`, `once`, `off`, and `trigger` methods. The event module is also available as `quokka-toolkit/events`.

```ts
import { $ } from "quokka-toolkit/core";
import type { DelegatedEventHandler } from "quokka-toolkit/events";

const roots = $(".list");
const handler: DelegatedEventHandler<"click.menu"> = (event, matched) => {
  console.log(event.button, matched.getAttribute("data-id"));
};
roots.on("click.menu", ".item", handler);
roots.off("click.menu", ".item", handler);
```

## Registration

```ts
selection.on(event, handler, options?);
selection.on(event, selector, handler, options?);
selection.once(event, handler, options?);
selection.once(event, selector, handler, options?);
```

Direct callbacks receive the native event. Delegated callbacks receive `(event, matchedElement)`. Standard event names, including namespaced names such as `keydown.menu`, infer their native event type. Unknown/custom event names use `Event`; narrow or assert custom payloads as needed. The event entry exports `EventForName`, `DirectEventHandler`, `DelegatedEventHandler`, `ListenerOptions`, and `RemovalOptions` for explicit annotations.

Delegation installs one native listener per registration on each selected root, so newly inserted descendants work automatically. Starting at the event target (or its parent for a text-node target), it invokes the callback for the nearest matching descendant. The root itself is excluded, and matching never escapes that root. If nested selected roots each receive an event, each processes its own registration.

`matchedElement` is an `Element`, since selectors can match SVG as well as HTML. With a normal function callback, `this` is the matched element for delegation and the root for direct listeners. Native `event.currentTarget` remains the root while the callback runs; it is not rewritten to the matched descendant.

Options accept a capture boolean or native-style `{ capture, passive, once, signal }`. Defaults follow native registration. Passive listeners cannot cancel default behavior. Already-aborted signals install nothing; abort removes native listeners and releases registry/abort hooks on all roots.

`once` and `{ once: true }` remove a registration before invoking its callback, even when the callback redispatches or throws. Each root has its own once lifetime. For delegation, unmatched events do not consume it. Passing `once: false` to the explicit `once` method does not disable its one-time behavior.

Repeated registrations with the same root, base event, namespace, selector, original callback, and capture setting are deduplicated. As with native listeners, the first registration's options remain in effect. Different namespaces are independent registrations.

## Removal

```ts
selection.off(event, handler?, options?);
selection.off(event, selector, handler?, options?);
```

Removal uses the original callback reference, not the internal wrapper. A selector filters delegated registrations by the exact selector string. Without a selector, both direct and delegated registrations can match. Omitting the callback removes all matching callbacks.

```ts
roots.off("click.menu", ".item", handler);
roots.off("click", ".item");
roots.off("click", ".item", handler, { capture: true });
roots.off("click", undefined, false);
roots.off(".menu");
```

When removal options are supplied, capture must match. When they are omitted, all capture variants match. Other registration options do not participate in removal. Namespace-only removal such as `.off(".menu")` spans event names; namespaces match exactly. A dotted suffix is treated as one namespace, not a set of independently matched namespace tokens.

Explicit removal, abort, and once completion detach native listeners and abort hooks, remove their registry entries, and delete an empty root registry.

## Bubbling, shadow roots, and triggering

Delegation depends on the event reaching its root. Non-bubbling events such as `focus`, `blur`, and `mouseenter` do not reach ordinary delegated listeners. Use capture for events with a capture phase, or an appropriate bubbling counterpart such as `focusin`, `focusout`, or `mouseover`.

Matching uses the native retargeted `event.target` and parent elements. It does not traverse shadow internals or use `composedPath()` to expose hidden descendants. A composed event can match its host when the host is a matching descendant of the root. Register inside a shadow tree when its internal elements need delegation.

`trigger(event, detail?)` retains its existing behavior: it dispatches a non-bubbling `CustomEvent` on each selected element. A namespace suffix is stripped from the dispatched event name; it does not restrict delivery to that namespace. For a synthetic bubbling event that reaches delegated roots, use native dispatch:

```ts
child.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
```

Run `npm test -- --run` for behavior checks, `npm run test:types` for inferred callback/option checks, and `npm run test:package` for packed module declarations and loading checks.
