import type { FormField, ValidatableField, FormFieldValue, FormFieldInput, FieldWriteOptions, FormSubmitter, FormObject, FormMethods } from "@type/forms";

function documentOf(form: HTMLFormElement): Document {
  return Object.getOwnPropertyDescriptor(Node.prototype, "ownerDocument")!.get!.call(form) as Document;
}

function formPrototype(form: HTMLFormElement): typeof HTMLFormElement.prototype {
  return (documentOf(form).defaultView?.HTMLFormElement ?? HTMLFormElement).prototype;
}

function controls(form: HTMLFormElement): Element[] {
  // Use native accessors even when a control is named "elements" or "checkValidity".
  const collection = Object.getOwnPropertyDescriptor(formPrototype(form), "elements")!.get!.call(form) as HTMLFormControlsCollection;
  return Array.from(collection);
}

function fields(form: HTMLFormElement, name: string): FormField[] {
  return controls(form).filter((field): field is FormField =>
    ["INPUT", "SELECT", "TEXTAREA"].includes(field.tagName) && field.getAttribute("name") === name);
}

function isInput(field: FormField): field is HTMLInputElement {
  return field.tagName === "INPUT";
}

function isChoice(field: FormField): field is HTMLInputElement {
  return isInput(field) && (field.type === "checkbox" || field.type === "radio");
}

function valuesOf(field: FormField): FormDataEntryValue[] {
  if (isChoice(field)) return field.checked ? [field.value] : [];
  if (isInput(field) && field.type === "file") return Array.from(field.files ?? []);
  if (field.tagName === "SELECT") return Array.from((field as HTMLSelectElement).selectedOptions, option => option.value);
  return [field.value];
}

function getField(form: HTMLFormElement, name: string): FormFieldValue {
  const matching = fields(form, name);
  if (!matching.length) return undefined;
  if (matching.length === 1) {
    const field = matching[0];
    if (isInput(field) && field.type === "checkbox") return field.checked;
    if (isInput(field) && field.type === "radio") return field.checked ? field.value : undefined;
    if (isInput(field) && field.type === "file") return valuesOf(field);
    if (field.tagName === "SELECT" && (field as HTMLSelectElement).multiple) return valuesOf(field);
    return field.value;
  }
  if (matching.every(field => isInput(field) && field.type === "radio")) {
    return matching.find(field => (field as HTMLInputElement).checked)?.value;
  }
  return matching.flatMap(valuesOf);
}

function snapshot(field: FormField): string {
  return JSON.stringify(isChoice(field) ? field.checked : field.tagName === "SELECT" ? valuesOf(field) : field.value);
}

function assertWritable(field: FormField, value: FormFieldInput): void {
  if (isInput(field) && field.type === "file") {
    if (value !== null && value !== "" && !(Array.isArray(value) && value.length === 0)) {
      throw new TypeError("File inputs can only be cleared programmatically.");
    }
  } else if (typeof value === "boolean" && !(isInput(field) && field.type === "checkbox")) {
    throw new TypeError("Boolean values require checkbox fields.");
  } else if (isInput(field) && field.type === "radio" && Array.isArray(value) && value.length > 1) {
    throw new TypeError("Radio fields accept at most one value.");
  }
}

function setField(form: HTMLFormElement, name: string, value: FormFieldInput, options?: FieldWriteOptions): HTMLFormElement {
  if (value !== null && typeof value !== "string" && typeof value !== "boolean" &&
    !(Array.isArray(value) && value.every(item => typeof item === "string"))) {
    throw new TypeError("Field values must be strings, string arrays, booleans, or null.");
  }
  const matching = fields(form, name);
  matching.forEach(field => assertWritable(field, value));
  const before = matching.map(snapshot);
  const values: readonly string[] = value === null || typeof value === "boolean" ? [] : typeof value === "string" ? [value] : value;
  matching.forEach((field, index) => {
    if (isChoice(field)) {
      field.checked = typeof value === "boolean" ? value : values.includes(field.value);
    } else if (isInput(field) && field.type === "file") {
      field.value = "";
    } else if (field.tagName === "SELECT" && (field as HTMLSelectElement).multiple) {
      Array.from((field as HTMLSelectElement).options).forEach(option => { option.selected = values.includes(option.value); });
    } else {
      field.value = Array.isArray(value) ? values[index] ?? "" : values[0] ?? "";
    }
  });
  if (options?.emitEvents) {
    const NativeEvent = documentOf(form).defaultView?.Event ?? Event;
    matching.forEach((field, index) => {
      if (before[index] !== snapshot(field)) {
        field.dispatchEvent(new NativeEvent("input", { bubbles: true }));
        field.dispatchEvent(new NativeEvent("change", { bubbles: true }));
      }
    });
  }
  return form;
}

function validationFields(form: HTMLFormElement): ValidatableField[] {
  return controls(form).filter((field): field is ValidatableField => "willValidate" in field && "setCustomValidity" in field);
}

function serialize(form: HTMLFormElement, submitter?: FormSubmitter | null): FormData {
  const NativeFormData = documentOf(form).defaultView?.FormData ?? FormData;
  return new NativeFormData(form, submitter);
}

export const Forms: FormMethods = {
  serialize,
  toObject(form, submitter) {
    const result = Object.create(null) as FormObject;
    serialize(form, submitter).forEach((value, name) => {
      const existing = result[name];
      result[name] = existing === undefined ? value : Array.isArray(existing) ? [...existing, value] : [existing, value];
    });
    return result;
  },
  getField,
  parseField(form, name, parser) {
    return parser(getField(form, name));
  },
  setField,
  populate(form, values, options) {
    Object.entries(values).forEach(([name, value]) => setField(form, name, value, options));
    return form;
  },
  setError(form, name, message) {
    validationFields(form).filter(field => field.name === name).forEach(field => field.setCustomValidity(message));
    return form;
  },
  validate(form, options) {
    const prototype = formPrototype(form);
    const valid = options?.report ? prototype.reportValidity.call(form) : prototype.checkValidity.call(form);
    const errors = validationFields(form).filter(field => field.willValidate && !field.validity.valid).map(field => {
      const state = field.validity;
      return { field, name: field.name, message: field.validationMessage, validity: {
        badInput: state.badInput, customError: state.customError, patternMismatch: state.patternMismatch,
        rangeOverflow: state.rangeOverflow, rangeUnderflow: state.rangeUnderflow, stepMismatch: state.stepMismatch,
        tooLong: state.tooLong, tooShort: state.tooShort, typeMismatch: state.typeMismatch,
        valid: state.valid, valueMissing: state.valueMissing,
      } };
    });
    return { valid, errors };
  },
};
