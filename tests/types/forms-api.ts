import { Forms as RootForms } from "../../dist/main";
import { Forms, type FormFieldValue, type FormValues, type FormObject, type FormValidationResult } from "../../dist/forms";

export function checkForms(form: HTMLFormElement, submitter: HTMLButtonElement): void {
  const same: typeof Forms = RootForms;
  const data: FormData = Forms.serialize(form, submitter);
  Forms.serialize(form, new SubmitEvent("submit").submitter);
  const object: FormObject = Forms.toObject(form);
  const missing: string | File | FormDataEntryValue[] | undefined = object.missing;
  const field: FormFieldValue = Forms.getField(form, "count");
  const values: FormValues = { title: "Text", agree: true, tags: ["a", "b"], empty: null };
  const populated: HTMLFormElement = Forms.populate(form, values, { emitEvents: true });
  Forms.setField(form, "tags", ["a", "b"] as const);
  const count: number = Forms.parseField(form, "count", value => {
    if (typeof value !== "string") throw new TypeError("Expected text");
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) throw new TypeError("Expected number");
    return parsed;
  });
  const result: FormValidationResult = Forms.validate(form, { report: true });
  result.errors.forEach(error => {
    error.field.setCustomValidity("");
    const message: string = error.message;
    void message;
    // @ts-expect-error validity snapshots are read-only
    error.validity.valueMissing = false;
  });
  Forms.setError(form, "count", "Invalid count");
  // @ts-expect-error object serialization does not assert an application model
  Forms.toObject<{ count: number }>(form);
  // @ts-expect-error a parser is required for typed reads
  Forms.parseField<number>(form, "count");
  // @ts-expect-error parser return type must match an explicit result type
  Forms.parseField<number>(form, "count", () => "unvalidated");
  // @ts-expect-error field reads are not implicitly numeric
  const implicit: number = Forms.getField(form, "count");
  // @ts-expect-error numbers must be formatted explicitly
  Forms.setField(form, "count", 42);
  // @ts-expect-error files cannot be populated programmatically
  Forms.setField(form, "upload", new File([], "file.txt"));
  // @ts-expect-error emitEvents must be boolean
  Forms.populate(form, values, { emitEvents: "yes" });
  // @ts-expect-error submitters must be elements or null
  Forms.serialize(form, 42);
  void [same, data, object, missing, field, populated, count, implicit];
}
