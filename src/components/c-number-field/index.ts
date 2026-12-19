import { CNumberField } from "./c-number-field.ts";

export const COMPONENT_TAG = "c-number-field";

if (!customElements.get(COMPONENT_TAG)) {
  customElements.define(COMPONENT_TAG, CNumberField);
}

export { CNumberField };
export type { NumberFieldChangeEventDetail, NumberFieldInputEventDetail } from "./c-number-field.ts";
