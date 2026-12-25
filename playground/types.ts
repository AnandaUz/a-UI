export type ControlType = "number" | "string" | "boolean" | "select" | "slot";

export interface ControlBase {
  name: string;
  label: string;
  type: ControlType;
  description?: string;
}

export interface NumberControl extends ControlBase {
  type: "number";
  defaultValue?: number;
  min?: number;
  max?: number;
  step?: number;
  placeholder?: string;
}

export interface StringControl extends ControlBase {
  type: "string" | "slot";
  defaultValue?: string;
  placeholder?: string;
}

export interface BooleanControl extends ControlBase {
  type: "boolean";
  defaultValue?: boolean;
}

export interface SelectControl extends ControlBase {
  type: "select";
  defaultValue?: string;
  options: readonly string[];
}

export type ComponentControl =
  | NumberControl
  | StringControl
  | BooleanControl
  | SelectControl;

export type ControlValue = string | number | boolean | undefined;
export type ControlValues = Record<string, ControlValue>;

export interface ComponentPreset {
  name: string;
  values: ControlValues;
}

export interface ComponentEntry {
  tag: string;
  name: string;
  category: string;
  description: string;
  controls: readonly ComponentControl[];
  events: readonly string[];
  presets?: readonly ComponentPreset[];
  /** Хук для программной настройки компонента (например, передача данных через JS API) */
  applyValues?: (el: HTMLElement, values: ControlValues) => void;
}
