import "../src/index.ts";
import type { ComponentEntry } from "./types.ts";

export const COMPONENTS: readonly ComponentEntry[] = [
  {
    tag: "c-stepper",
    name: "Stepper",
    category: "Inputs",
    description:
      "Компактный числовой степпер с кнопками +/-, поддержкой скраббинга мышью (drag по лейблу или контролу), клавиатурной навигацией и автоповтором.",
    controls: [
      {
        name: "value",
        label: "value",
        type: "number",
        defaultValue: 10,
        step: 1,
      },
      {
        name: "min",
        label: "min",
        type: "number",
        defaultValue: 0,
        step: 1,
      },
      {
        name: "max",
        label: "max",
        type: "number",
        placeholder: "Infinity",
        step: 1,
      },
      {
        name: "step",
        label: "step",
        type: "number",
        defaultValue: 1,
        min: 0.01,
        step: 0.5,
      },
      {
        name: "default-value",
        label: "default-value",
        type: "number",
        placeholder: "None",
        step: 1,
      },
      {
        name: "label",
        label: "label (attr)",
        type: "string",
        defaultValue: "",
        placeholder: "Переопределяет слот",
      },
      {
        name: "slot",
        label: "slot (default)",
        type: "slot",
        defaultValue: "отображать нод",
        placeholder: "Текст в слоте",
      },
      {
        name: "disabled",
        label: "disabled",
        type: "boolean",
        defaultValue: false,
      },
    ],
    events: ["input", "change"],
    presets: [
      {
        name: "Default",
        values: {
          value: 10,
          min: 0,
          max: undefined,
          step: 1,
          "default-value": undefined,
          label: "",
          slot: "отображать нод",
          disabled: false,
        },
      },
      {
        name: "0–100 (шаг 5)",
        values: {
          value: 50,
          min: 0,
          max: 100,
          step: 5,
          "default-value": 50,
          label: "",
          slot: "прозрачность, %",
          disabled: false,
        },
      },
      {
        name: "Disabled",
        values: {
          value: 5,
          min: 0,
          max: 20,
          step: 1,
          "default-value": undefined,
          label: "",
          slot: "недоступно",
          disabled: true,
        },
      },
    ],
  },
  {
    tag: "c-number-field",
    name: "Number Field",
    category: "Inputs",
    description:
      "Числовое поле в стиле Blender: drag по полю меняет значение (Shift для точности), клик открывает ручной ввод, при hover появляются кнопки шага, а при заданных min и max фон закрашивается на процент.",
    controls: [
      {
        name: "value",
        label: "value",
        type: "number",
        defaultValue: 8.6,
        step: 0.1,
      },
      {
        name: "min",
        label: "min",
        type: "number",
        placeholder: "-Infinity",
        step: 1,
      },
      {
        name: "max",
        label: "max",
        type: "number",
        placeholder: "Infinity",
        step: 1,
      },
      {
        name: "step",
        label: "step",
        type: "number",
        defaultValue: 0.1,
        min: 0.001,
        step: 0.1,
      },
      {
        name: "precision",
        label: "precision",
        type: "number",
        defaultValue: 3,
        min: 0,
        max: 10,
        step: 1,
      },
      {
        name: "default-value",
        label: "default-value",
        type: "number",
        placeholder: "None",
        step: 0.1,
      },
      {
        name: "label",
        label: "label (attr)",
        type: "string",
        defaultValue: "",
        placeholder: "Переопределяет слот",
      },
      {
        name: "slot",
        label: "slot (default)",
        type: "slot",
        defaultValue: "Value",
        placeholder: "Текст в слоте",
      },
      {
        name: "disabled",
        label: "disabled",
        type: "boolean",
        defaultValue: false,
      },
    ],
    events: ["input", "change"],
    presets: [
      {
        name: "Blender Float (3 знака)",
        values: {
          value: 8.6,
          min: undefined,
          max: undefined,
          step: 0.1,
          precision: 3,
          "default-value": 0,
          label: "",
          slot: "Value",
          disabled: false,
        },
      },
      {
        name: "Процент (0–100)",
        values: {
          value: 45,
          min: 0,
          max: 100,
          step: 1,
          precision: 0,
          "default-value": 50,
          label: "",
          slot: "Factor",
          disabled: false,
        },
      },
      {
        name: "Точность до сотых (0–1)",
        values: {
          value: 0.35,
          min: 0,
          max: 1,
          step: 0.01,
          precision: 2,
          "default-value": 0.5,
          label: "",
          slot: "Roughness",
          disabled: false,
        },
      },
    ],
  },
  {
    tag: "c-color-picker",
    name: "Color Picker",
    category: "Inputs",
    description:
      "HSV-пикер цвета с цветовым кругом, вертикальным слайдером яркости (Value), скраббинг-полями H/S/V и вводом HEX.",
    controls: [
      {
        name: "value",
        label: "value (HEX)",
        type: "string",
        defaultValue: "#E7E7E7FF",
        placeholder: "#RRGGBBAA",
      },
    ],
    events: ["input", "change"],
    presets: [
      {
        name: "Default",
        values: {
          value: "#E7E7E7FF",
        },
      },
      {
        name: "Coral Red",
        values: {
          value: "#FF5A36FF",
        },
      },
      {
        name: "Sky Blue",
        values: {
          value: "#3B82F6FF",
        },
      },
    ],
  },
  {
    tag: "c-button-group",
    name: "Button Group",
    category: "Inputs",
    description:
      "Группа переключаемых кнопок (segmented control) с поддержкой одиночного и множественного выбора.",
    controls: [
      {
        name: "value",
        label: "value",
        type: "string",
        defaultValue: "factor",
        placeholder: "factor",
      },
      {
        name: "options",
        label: "options (JSON)",
        type: "string",
        defaultValue: '[{"value":"factor","label":"Factor"},{"value":"length","label":"Length"}]',
      },
      {
        name: "multiple",
        label: "multiple",
        type: "boolean",
        defaultValue: false,
      },
      {
        name: "disabled",
        label: "disabled",
        type: "boolean",
        defaultValue: false,
      },
    ],
    events: ["change"],
    presets: [
      {
        name: "Factor / Length",
        values: {
          value: "factor",
          options: '[{"value":"factor","label":"Factor"},{"value":"length","label":"Length"}]',
          multiple: false,
          disabled: false,
        },
      },
      {
        name: "Multiple (3 кнопки)",
        values: {
          value: "bold,italic",
          options: '[{"value":"bold","label":"Bold"},{"value":"italic","label":"Italic"},{"value":"underline","label":"Underline"}]',
          multiple: true,
          disabled: false,
        },
      },
    ],
  },
];
