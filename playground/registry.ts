import "../src/index.ts";
import { CGraphs, GraphData, loess } from "../src/components/c-graphs/index.ts";
import type { TGraphPoint } from "../src/components/c-graphs/index.ts";
import type { ComponentEntry } from "./types.ts";

const DEMO_DAY_MS = 1000 * 60 * 60 * 24;
const DEMO_RAW_VALUES = [
  42, 48, 39, 55, 62, 58, 71, 66, 74, 80,
  68, 75, 84, 79, 88, 92, 85, 78, 86, 95,
  90, 99, 93, 102, 96, 108, 104, 112, 107, 115,
];
const DEMO_START_DATE = Date.UTC(2026, 0, 1);
const DEMO_POINTS: TGraphPoint[] = DEMO_RAW_VALUES.map((value, i) => ({
  value,
  date: DEMO_START_DATE + i * DEMO_DAY_MS,
  title: `Факт (день ${i + 1}): ${value}`,
  comment: i === 6 ? "Пик" : i === 15 ? "Релиз" : undefined,
}));
const DEMO_PLAN_VALUES = [
  40, 43, 46, 49, 52, 55, 58, 61, 64, 67,
  70, 72, 74, 76, 78, 80, 82, 84, 86, 88,
  90, 92, 94, 96, 98, 100, 102, 104, 106, 108,
];
const DEMO_PLAN_POINTS: TGraphPoint[] = DEMO_PLAN_VALUES.map((value, i) => ({
  value,
  date: DEMO_START_DATE + i * DEMO_DAY_MS,
  title: `План (день ${i + 1}): ${value}`,
}));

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
  {
    tag: "c-graphs",
    name: "Graphs",
    category: "Data Display",
    description:
      "Интерактивный SVG-график с панорамированием, масштабированием (wheel / pinch), касательной и LOESS-аппроксимацией (сглаживанием тренда).",
    controls: [
      {
        name: "title",
        label: "title",
        type: "string",
        defaultValue: "Динамика показателей (3 графика)",
      },
      {
        name: "show-legend",
        label: "Показывать подписи (легенда)",
        type: "boolean",
        defaultValue: true,
      },
      {
        name: "showTrend",
        label: "LOESS тренд",
        type: "boolean",
        defaultValue: true,
      },
      {
        name: "windowSize",
        label: "windowSize (LOESS)",
        type: "number",
        defaultValue: 8,
        min: 2,
        max: 30,
        step: 1,
      },
      {
        name: "enableTangent",
        label: "Касательная на тренде",
        type: "boolean",
        defaultValue: true,
      },
    ],
    events: ["series-toggle"],
    presets: [
      {
        name: "3 графика с легендой",
        values: {
          title: "Динамика показателей (3 графика)",
          "show-legend": true,
          showTrend: true,
          windowSize: 8,
          enableTangent: true,
        },
      },
      {
        name: "Без подписей",
        values: {
          title: "Динамика показателей (без легенды)",
          "show-legend": false,
          showTrend: true,
          windowSize: 8,
          enableTangent: true,
        },
      },
      {
        name: "Сильное сглаживание",
        values: {
          title: "Плавный тренд (окно 18)",
          "show-legend": true,
          showTrend: true,
          windowSize: 18,
          enableTangent: true,
        },
      },
    ],
    applyValues(el, values) {
      if (!(el instanceof CGraphs)) return;
      el.style.width = "100%";
      el.title = typeof values.title === "string" ? values.title : "";
      el.showLegend = Boolean(values["show-legend"]);

      const enableTangent = Boolean(values.enableTangent);
      const rawSeries = new GraphData({
        name: "Факт",
        color: "#ff8181ff",
        strokeWidth: 2,
        pointRadius: 3,
        enableTangent: false,
      });
      rawSeries.setPointsArray(DEMO_POINTS);

      const planSeries = new GraphData({
        name: "План",
        color: "#3b82f6",
        strokeWidth: 2,
        pointRadius: 2.5,
        enableTangent: false,
      });
      planSeries.setPointsArray(DEMO_PLAN_POINTS);

      const seriesList: GraphData[] = [rawSeries, planSeries];
      if (values.showTrend) {
        const win =
          typeof values.windowSize === "number" && !Number.isNaN(values.windowSize)
            ? values.windowSize
            : 8;
        const trendSeries = new GraphData({
          name: "Тренд (LOESS)",
          color: "#2b8a3e",
          strokeWidth: 2.5,
          pointRadius: 0,
          isTrend: true,
          enableTangent,
        });
        trendSeries.setPointsArray(loess(DEMO_POINTS, win));
        seriesList.push(trendSeries);
      }

      el.setData(seriesList);
    },
  },
];
