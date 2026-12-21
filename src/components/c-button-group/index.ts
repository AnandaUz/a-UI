import { CButtonGroup } from "./c-button-group.ts";

export const COMPONENT_TAG = "c-button-group";

if (!customElements.get(COMPONENT_TAG)) {
  customElements.define(COMPONENT_TAG, CButtonGroup);
}

export { CButtonGroup };
export type {
  ButtonGroupOption,
  ButtonGroupOptionInput,
  ButtonGroupChangeEventDetail,
} from "./c-button-group.ts";
