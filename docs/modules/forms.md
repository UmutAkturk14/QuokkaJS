# Form utilities

`Forms` reads and populates native forms and wraps constraint validation. It does not submit forms or make network requests. Import it from `quokka-toolkit/forms` or the package root; importing the module itself needs no browser globals. Its operations require a browser DOM.

```ts
import { Forms } from "quokka-toolkit/forms";

const form = document.querySelector<HTMLFormElement>("#profile");
if (form) {
  Forms.populate(form, { displayName: "Ada", newsletter: true, interests: ["code", "music"] });
  const data = Forms.serialize(form);
  const object = Forms.toObject(form);
  const validation = Forms.validate(form);
  for (const error of validation.errors) {
    console.log(error.name, error.field, error.message);
  }
  console.log(data, object);
}
```

## Serialization

`Forms.serialize(form, submitter?)` returns native `FormData`. Native successful-control rules apply: unnamed/disabled controls and unchecked checkboxes/radios are omitted, repeated names and selected values are retained, and file entries remain `File` objects. Disabled fieldsets, their first legend exception, disabled options/optgroups, and controls associated through a `form` attribute follow the browser's implementation. This captures submission data, not every piece of form state.

Submit buttons are omitted by default. Pass the submitting button or input explicitly to include its successful-control data. Invalid or unrelated submitters raise the native error; image-submit coordinates follow native FormData behavior. No synthetic submission is triggered.

```ts
form.addEventListener("submit", event => {
  event.preventDefault();
  const data = Forms.serialize(form, event.submitter);
  console.log(data.getAll("interests"));
});
```

`Forms.toObject(form, submitter?)` projects the same native entries into an object with a null prototype. Each name holds a string or File; repeated names hold an ordered array of entries. Missing names yield undefined. Reserved names such as `__proto__` and `constructor` are ordinary own keys. Use `Object.keys`/`Object.entries` rather than inherited object methods.

Strings are never inferred as numbers or booleans. File objects, including native empty-file placeholders, remain files. Do not use JSON.stringify as a lossless file transport; use FormData when submitting binary data.

## Field reads and explicit parsing

`Forms.getField(form, name)` matches input/select/textarea controls by their exact name, including externally associated controls. Names are not CSS selectors or nested-property paths. These explicit reads include disabled controls.

| Field | Result |
| --- | --- |
| Missing field | undefined |
| Single ordinary input/textarea/single select | Current string value |
| Single checkbox | Boolean checked state |
| Radio group | Selected string, or undefined |
| Checkbox group | Array of checked values |
| Multiple select | Array of selected values |
| File input | Array of selected File objects; empty if no selection |
| Other repeated/mixed controls | Array of current entries; unchecked choices contribute nothing |

Use `Forms.parseField(form, name, parser)` for an application-specific result. The parser receives the field value (including undefined for missing fields), performs its own validation, and determines the return type. Parser exceptions propagate. There is no generic object serialization that pretends to validate an application model.

```ts
const age = Forms.parseField(form, "age", value => {
  if (typeof value !== "string" || value.trim() === "") throw new Error("Age required");
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 0) throw new Error("Invalid age");
  return parsed;
});
```

## Field population

`Forms.setField(form, name, value, options?)` and `Forms.populate(form, values, options?)` return the supplied form. Missing names are no-ops; population uses only own enumerable keys. Disabled and externally associated fields can be populated. Input values and textarea content are assigned through DOM value properties, never HTML.

- Ordinary controls accept strings. A scalar string is broadcast to same-name controls; arrays populate ordinary controls by their index in the named group, clearing positions with no corresponding value.
- Checkbox/radio strings and arrays select matching control values. Booleans are accepted only for checkbox fields/groups, setting their checked states together. Radio groups accept at most one supplied value.
- Multiple selects select option values present in the supplied string/string array.
- Null clears a named group. Native value sanitization still applies to constrained input types and unknown select values.
- File fields can only be cleared using null, an empty string, or an empty array. Non-empty file writes fail with TypeError; file selection remains a native/user operation.
- Numbers and incompatible boolean/array values raise TypeError instead of being silently coerced. Format numeric values explicitly before writing them.

Writes are checked for compatibility across the whole named group before that group changes. Population of multiple names is sequential and is not a transaction.

Setters are silent by default. `{ emitEvents: true }` emits a bubbling `input` followed by `change` on each changed control, in control order. Unchanged controls emit nothing. All values in a named group are applied before its events are emitted, including radio changes caused by exclusivity. Events use each form's owning window; these are synthetic events with `isTrusted === false`.

## Native validation and errors

`Forms.validate(form, { report?: boolean })` calls native `checkValidity()` by default or `reportValidity()` when requested. It returns `{ valid, errors }`. Native invalid events remain available; report mode leaves native validation UI to the browser. Constraints, disabled/readonly rules, and user-interaction-dependent validity rules retain native semantics.

Each error contains the actual `field`, its `name` (possibly empty or repeated), the native `message`, and a snapshot of the native validity flags. Field references remain live; flag snapshots do not change when the field is later edited. No HTML error UI is injected.

`Forms.setError(form, name, message)` calls native `setCustomValidity` on every matching validatable control. Passing an empty message clears custom errors without removing native constraints. Missing names are no-ops. It returns the form.

```ts
Forms.setError(form, "email", "This address is already registered");
const result = Forms.validate(form, { report: true });
Forms.setError(form, "email", "");
```

## Tests

- `npm test -- --run tests/forms.test.ts`: focused behavioral tests in jsdom, including groups, missing/disabled/external controls, native validity, event ordering, property clobbering, prototype names, and HTML-injection attempts.
- `npm run test:forms:browser`: builds and runs the browser fixture in local headless Chrome, including actual FileList/DataTransfer selection and binary preservation, native successful controls/submitters, validity, cross-window forms, and setter safety. Set CHROME_BIN to a compatible Chrome/Chromium executable when needed.
- `npm run test:types`: generated declaration and invalid-call checks, including explicit parser inference and read-only validity snapshots.
- `npm run test:package`: imports the actual packed forms entry through ESM/CommonJS, checks consumers without source aliases, and verifies module isolation.

Browser checks use a temporary profile and loopback HTTP server, and install no additional packages. They check native validation results and report-mode execution; they do not assert localized wording or visual browser popup layout.
