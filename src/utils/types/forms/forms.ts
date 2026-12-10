export type FormField = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
export type ValidatableField = FormField | HTMLButtonElement | HTMLFieldSetElement | HTMLOutputElement | HTMLObjectElement;
export type FormFieldValue = string | boolean | FormDataEntryValue[] | undefined;
export type FormFieldInput = string | boolean | readonly string[] | null;
export type FormValues = Record<string, FormFieldInput>;
export type FormObject = Record<string, FormDataEntryValue | FormDataEntryValue[] | undefined>;
export type FormSubmitter = HTMLElement;

export interface FieldWriteOptions {
  emitEvents?: boolean;
}

export interface FormValidationOptions {
  report?: boolean;
}

export interface FormValidationError {
  field: ValidatableField;
  name: string;
  message: string;
  validity: Readonly<ValidityState>;
}

export interface FormValidationResult {
  valid: boolean;
  errors: FormValidationError[];
}

export interface FormMethods {
  serialize(form: HTMLFormElement, submitter?: FormSubmitter | null): FormData;
  toObject(form: HTMLFormElement, submitter?: FormSubmitter | null): FormObject;
  getField(form: HTMLFormElement, name: string): FormFieldValue;
  parseField<Value>(form: HTMLFormElement, name: string, parser: (value: FormFieldValue) => Value): Value;
  setField(form: HTMLFormElement, name: string, value: FormFieldInput, options?: FieldWriteOptions): HTMLFormElement;
  populate(form: HTMLFormElement, values: FormValues, options?: FieldWriteOptions): HTMLFormElement;
  setError(form: HTMLFormElement, name: string, message: string): HTMLFormElement;
  validate(form: HTMLFormElement, options?: FormValidationOptions): FormValidationResult;
}
