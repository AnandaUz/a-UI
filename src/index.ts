export { CStepper, COMPONENT_TAG } from "./components/c-stepper/index.ts";
export type { StepperChangeEventDetail, StepperInputEventDetail } from "./components/c-stepper/index.ts";

export { CNumberField, COMPONENT_TAG as NUMBER_FIELD_TAG } from "./components/c-number-field/index.ts";
export type {
  NumberFieldChangeEventDetail,
  NumberFieldInputEventDetail,
} from "./components/c-number-field/index.ts";

export { CColorPicker, COMPONENT_TAG as COLOR_PICKER_TAG } from "./components/c-color-picker/index.ts";
export type { IColorHSV, IColorRGB, IColorDetail } from "./components/c-color-picker/index.ts";

export { CButtonGroup, COMPONENT_TAG as BUTTON_GROUP_TAG } from "./components/c-button-group/index.ts";
export type {
  ButtonGroupOption,
  ButtonGroupOptionInput,
  ButtonGroupChangeEventDetail,
} from "./components/c-button-group/index.ts";

export {
  CGraphs,
  GraphData,
  COMPONENT_TAG as GRAPHS_TAG,
  loess,
  calculateTangent,
} from "./components/c-graphs/index.ts";
export type {
  TGraphPoint,
  GraphSettings,
  IGraphSeries,
  IGraphsConstructorParams,
  IGraphsBounds,
  TangentResult,
} from "./components/c-graphs/index.ts";
