import { CColorPicker } from "./c-color-picker.ts";

export const COMPONENT_TAG = "c-color-picker";

if (!customElements.get(COMPONENT_TAG)) {
  customElements.define(COMPONENT_TAG, CColorPicker);
}

export { CColorPicker };
export type { IColorHSV, IColorRGB, IColorDetail } from "./c-color-picker.ts";
