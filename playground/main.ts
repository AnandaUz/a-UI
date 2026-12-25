import "./styles.scss";
import { COMPONENTS } from "./registry.ts";
import type {
  ComponentControl,
  ComponentEntry,
  ControlValue,
  ControlValues,
} from "./types.ts";

interface EventLogItem {
  time: string;
  name: string;
  detail: string;
}

const searchInput = document.getElementById("search-input") as HTMLInputElement;
const componentListEl = document.getElementById("component-list") as HTMLElement;
const componentCountEl = document.getElementById("component-count") as HTMLElement;
const mainContentEl = document.getElementById("main-content") as HTMLElement;

let searchQuery = "";
let activeEntry: ComponentEntry | null = null;
let currentValues: ControlValues = {};
let isDarkStage = false;
let eventsLog: EventLogItem[] = [];
let activePresetName: string | null = null;

let liveElement: HTMLElement | null = null;
let codePreviewEl: HTMLElement | null = null;
let eventsLogEl: HTMLElement | null = null;
const controlInputs = new Map<string, HTMLInputElement | HTMLSelectElement>();

function getDefaultValues(entry: ComponentEntry): ControlValues {
  const values: ControlValues = {};
  for (const ctrl of entry.controls) {
    values[ctrl.name] = ctrl.defaultValue;
  }
  return values;
}

function resolveInitialEntry(): ComponentEntry | null {
  const hashTag = window.location.hash.replace(/^#/, "").trim();
  if (hashTag) {
    const matched = COMPONENTS.find((c) => c.tag === hashTag);
    if (matched) return matched;
  }
  return COMPONENTS[0] ?? null;
}

function filterComponents(): readonly ComponentEntry[] {
  const q = searchQuery.trim().toLowerCase();
  if (!q) return COMPONENTS;
  return COMPONENTS.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      c.tag.toLowerCase().includes(q) ||
      c.category.toLowerCase().includes(q)
  );
}

function renderSidebar(): void {
  const filtered = filterComponents();
  componentCountEl.textContent = String(COMPONENTS.length);

  if (filtered.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "Компоненты не найдены";
    componentListEl.replaceChildren(empty);
    return;
  }

  const grouped = new Map<string, ComponentEntry[]>();
  for (const item of filtered) {
    const list = grouped.get(item.category) ?? [];
    list.push(item);
    grouped.set(item.category, list);
  }

  const fragment = document.createDocumentFragment();
  for (const [category, items] of grouped) {
    const groupTitle = document.createElement("div");
    groupTitle.className = "component-group-title";
    groupTitle.textContent = category;
    fragment.appendChild(groupTitle);

    for (const item of items) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "component-item";
      if (activeEntry?.tag === item.tag) {
        btn.classList.add("is-active");
      }

      const nameEl = document.createElement("span");
      nameEl.className = "component-item-name";
      nameEl.textContent = item.name;

      const tagEl = document.createElement("span");
      tagEl.className = "component-item-tag";
      tagEl.textContent = `<${item.tag}>`;

      btn.append(nameEl, tagEl);
      btn.addEventListener("click", () => selectComponent(item));
      fragment.appendChild(btn);
    }
  }

  componentListEl.replaceChildren(fragment);
}

function selectComponent(entry: ComponentEntry): void {
  activeEntry = entry;
  currentValues = getDefaultValues(entry);
  activePresetName = entry.presets?.[0]?.name ?? null;
  eventsLog = [];

  if (window.location.hash !== `#${entry.tag}`) {
    history.replaceState(null, "", `#${entry.tag}`);
  }

  renderSidebar();
  renderMain();
}

function applyValuesToElement(el: HTMLElement, entry: ComponentEntry): void {
  for (const ctrl of entry.controls) {
    const val = currentValues[ctrl.name];

    if (ctrl.type === "slot") {
      el.textContent = typeof val === "string" ? val : "";
      continue;
    }

    if (ctrl.type === "boolean") {
      if (val) {
        el.setAttribute(ctrl.name, "");
      } else {
        el.removeAttribute(ctrl.name);
      }
      continue;
    }

    if (val === undefined || val === "" || (typeof val === "number" && Number.isNaN(val))) {
      el.removeAttribute(ctrl.name);
    } else {
      el.setAttribute(ctrl.name, String(val));
    }
  }

  entry.applyValues?.(el, currentValues);
}

function buildHtmlSnippet(entry: ComponentEntry): string {
  const attrs: string[] = [];
  let slotContent = "";

  for (const ctrl of entry.controls) {
    const val = currentValues[ctrl.name];
    if (ctrl.type === "slot") {
      if (typeof val === "string" && val.length > 0) {
        slotContent = val;
      }
      continue;
    }

    if (ctrl.type === "boolean") {
      if (val) attrs.push(ctrl.name);
      continue;
    }

    if (val !== undefined && val !== "" && !(typeof val === "number" && Number.isNaN(val))) {
      attrs.push(`${ctrl.name}="${String(val)}"`);
    }
  }

  const attrStr = attrs.length > 0 ? ` ${attrs.join(" ")}` : "";
  return `<${entry.tag}${attrStr}>${slotContent}</${entry.tag}>`;
}

function updateCodePreview(): void {
  if (!activeEntry || !codePreviewEl) return;
  codePreviewEl.textContent = buildHtmlSnippet(activeEntry);
}

function renderEventsLog(): void {
  if (!eventsLogEl) return;
  if (eventsLog.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "Событий пока нет — повзаимодействуйте с компонентом";
    eventsLogEl.replaceChildren(empty);
    return;
  }

  const fragment = document.createDocumentFragment();
  for (const ev of eventsLog) {
    const row = document.createElement("div");
    row.className = "event-row";

    const timeEl = document.createElement("span");
    timeEl.className = "event-time";
    timeEl.textContent = ev.time;

    const nameEl = document.createElement("span");
    nameEl.className = "event-name";
    nameEl.textContent = ev.name;

    const detailEl = document.createElement("span");
    detailEl.className = "event-detail";
    detailEl.textContent = ev.detail;
    detailEl.title = ev.detail;

    row.append(timeEl, nameEl, detailEl);
    fragment.appendChild(row);
  }
  eventsLogEl.replaceChildren(fragment);
}

function pushEventLog(name: string, detail: unknown): void {
  const now = new Date();
  const time = now.toTimeString().slice(0, 8);
  const formatted = detail === undefined || detail === null ? "—" : JSON.stringify(detail);
  eventsLog = [{ time, name, detail: formatted }, ...eventsLog].slice(0, 50);
  renderEventsLog();
}

function createControlInput(ctrl: ComponentControl): HTMLElement {
  const val = currentValues[ctrl.name];

  if (ctrl.type === "boolean") {
    const input = document.createElement("input");
    input.type = "checkbox";
    input.className = "control-checkbox";
    input.checked = Boolean(val);
    input.addEventListener("change", () => {
      updateControlValue(ctrl.name, input.checked);
    });
    controlInputs.set(ctrl.name, input);
    return input;
  }

  if (ctrl.type === "select") {
    const select = document.createElement("select");
    select.className = "control-input";
    for (const opt of ctrl.options) {
      const option = document.createElement("option");
      option.value = opt;
      option.textContent = opt;
      if (val === opt) option.selected = true;
      select.appendChild(option);
    }
    select.addEventListener("change", () => {
      updateControlValue(ctrl.name, select.value);
    });
    controlInputs.set(ctrl.name, select);
    return select;
  }

  const input = document.createElement("input");
  input.className = "control-input";
  input.type = ctrl.type === "number" ? "number" : "text";

  if (ctrl.type === "number") {
    if (ctrl.min !== undefined) input.min = String(ctrl.min);
    if (ctrl.max !== undefined) input.max = String(ctrl.max);
    if (ctrl.step !== undefined) input.step = String(ctrl.step);
    input.value = typeof val === "number" && !Number.isNaN(val) ? String(val) : "";
  } else {
    input.value = typeof val === "string" ? val : "";
  }

  if (ctrl.placeholder) {
    input.placeholder = ctrl.placeholder;
  }

  input.addEventListener("input", () => {
    if (ctrl.type === "number") {
      const parsed = input.value === "" ? undefined : Number(input.value);
      updateControlValue(ctrl.name, parsed);
    } else {
      updateControlValue(ctrl.name, input.value);
    }
  });

  controlInputs.set(ctrl.name, input);
  return input;
}

function updateControlValue(name: string, value: ControlValue): void {
  if (!activeEntry || !liveElement) return;
  currentValues[name] = value;
  activePresetName = null;
  applyValuesToElement(liveElement, activeEntry);
  updateCodePreview();
}

function syncControlInputs(): void {
  if (!activeEntry) return;
  for (const ctrl of activeEntry.controls) {
    const input = controlInputs.get(ctrl.name);
    if (!input) continue;
    const val = currentValues[ctrl.name];
    if (input instanceof HTMLInputElement && input.type === "checkbox") {
      input.checked = Boolean(val);
    } else if (ctrl.type === "number") {
      input.value = typeof val === "number" && !Number.isNaN(val) ? String(val) : "";
    } else {
      input.value = typeof val === "string" ? val : "";
    }
  }
}

function renderMain(): void {
  if (!activeEntry) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "Нет зарегистрированных компонентов";
    mainContentEl.replaceChildren(empty);
    return;
  }

  const entry = activeEntry;
  controlInputs.clear();

  // Header
  const header = document.createElement("header");
  header.className = "header";

  const headerTop = document.createElement("div");
  headerTop.className = "header-top";

  const title = document.createElement("h1");
  title.className = "header-title";
  title.textContent = entry.name;

  const tagPill = document.createElement("span");
  tagPill.className = "tag-pill";
  tagPill.textContent = `<${entry.tag}>`;

  const catPill = document.createElement("span");
  catPill.className = "tag-pill";
  catPill.textContent = entry.category;

  headerTop.append(title, tagPill, catPill);

  const desc = document.createElement("p");
  desc.className = "header-desc";
  desc.textContent = entry.description;

  header.append(headerTop, desc);

  // Toolbar (Presets + Reset)
  const toolbar = document.createElement("div");
  toolbar.className = "toolbar";

  const presetsWrap = document.createElement("div");
  presetsWrap.className = "presets";

  if (entry.presets && entry.presets.length > 0) {
    for (const preset of entry.presets) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn";
      if (activePresetName === preset.name) btn.classList.add("is-active");
      btn.textContent = preset.name;
      btn.addEventListener("click", () => {
        currentValues = { ...getDefaultValues(entry), ...preset.values };
        activePresetName = preset.name;
        if (liveElement) applyValuesToElement(liveElement, entry);
        syncControlInputs();
        updateCodePreview();
        presetsWrap.querySelectorAll(".btn").forEach((b) => {
          b.classList.toggle("is-active", b.textContent === preset.name);
        });
      });
      presetsWrap.appendChild(btn);
    }
  }

  const resetBtn = document.createElement("button");
  resetBtn.type = "button";
  resetBtn.className = "btn";
  resetBtn.textContent = "Сбросить";
  resetBtn.addEventListener("click", () => {
    currentValues = getDefaultValues(entry);
    activePresetName = entry.presets?.[0]?.name ?? null;
    if (liveElement) applyValuesToElement(liveElement, entry);
    syncControlInputs();
    updateCodePreview();
  });

  toolbar.append(presetsWrap, resetBtn);

  // Stage
  const stageCard = document.createElement("section");
  stageCard.className = "stage-card";

  const stageHeader = document.createElement("div");
  stageHeader.className = "stage-header";

  const stageTitle = document.createElement("span");
  stageTitle.className = "panel-title";
  stageTitle.textContent = "Stage";

  const themeToggle = document.createElement("button");
  themeToggle.type = "button";
  themeToggle.className = "btn";
  themeToggle.textContent = isDarkStage ? "Светлый фон" : "Тёмный фон";

  stageHeader.append(stageTitle, themeToggle);

  const stageCanvas = document.createElement("div");
  stageCanvas.className = isDarkStage ? "stage-canvas is-dark" : "stage-canvas";

  themeToggle.addEventListener("click", () => {
    isDarkStage = !isDarkStage;
    stageCanvas.classList.toggle("is-dark", isDarkStage);
    themeToggle.textContent = isDarkStage ? "Светлый фон" : "Тёмный фон";
  });

  liveElement = document.createElement(entry.tag);

  for (const eventName of entry.events) {
    liveElement.addEventListener(eventName, (e: Event) => {
      const detail = e instanceof CustomEvent ? e.detail : undefined;
      pushEventLog(eventName, detail);

      // Sync interactive value back to controls if the component exposes a matching property
      if (detail && typeof detail === "object" && "value" in detail) {
        const nextVal = (detail as { value: ControlValue }).value;
        if ("value" in currentValues) {
          currentValues.value = nextVal;
          syncControlInputs();
          updateCodePreview();
        }
      }
    });
  }

  stageCanvas.appendChild(liveElement);
  applyValuesToElement(liveElement, entry);
  stageCard.append(stageHeader, stageCanvas);

  // Bottom grid: Controls + (HTML & Events)
  const grid = document.createElement("div");
  grid.className = "panels-grid";

  // Controls card
  const controlsCard = document.createElement("section");
  controlsCard.className = "card";

  const controlsHeader = document.createElement("div");
  controlsHeader.className = "card-header";
  const controlsTitle = document.createElement("span");
  controlsTitle.className = "panel-title";
  controlsTitle.textContent = "Controls";
  controlsHeader.appendChild(controlsTitle);

  const controlsList = document.createElement("div");
  controlsList.className = "controls-list";

  for (const ctrl of entry.controls) {
    const row = document.createElement("div");
    row.className = "control-row";

    const label = document.createElement("label");
    label.className = "control-label";
    label.textContent = ctrl.label;

    row.append(label, createControlInput(ctrl));
    controlsList.appendChild(row);
  }

  controlsCard.append(controlsHeader, controlsList);

  // Right column: HTML + Events
  const rightCol = document.createElement("div");
  rightCol.className = "stack-col";

  // Code card
  const codeCard = document.createElement("section");
  codeCard.className = "card";

  const codeHeader = document.createElement("div");
  codeHeader.className = "card-header";

  const codeTitle = document.createElement("span");
  codeTitle.className = "panel-title";
  codeTitle.textContent = "HTML";

  const copyBtn = document.createElement("button");
  copyBtn.type = "button";
  copyBtn.className = "btn";
  copyBtn.textContent = "Копировать";
  copyBtn.addEventListener("click", async () => {
    if (!codePreviewEl?.textContent) return;
    await navigator.clipboard.writeText(codePreviewEl.textContent);
    copyBtn.textContent = "Скопировано";
    setTimeout(() => {
      copyBtn.textContent = "Копировать";
    }, 1200);
  });

  codeHeader.append(codeTitle, copyBtn);

  codePreviewEl = document.createElement("pre");
  codePreviewEl.className = "code-block";
  updateCodePreview();

  codeCard.append(codeHeader, codePreviewEl);

  // Events card
  const eventsCard = document.createElement("section");
  eventsCard.className = "card";

  const eventsHeader = document.createElement("div");
  eventsHeader.className = "card-header";

  const eventsTitle = document.createElement("span");
  eventsTitle.className = "panel-title";
  eventsTitle.textContent = "Events";

  const clearBtn = document.createElement("button");
  clearBtn.type = "button";
  clearBtn.className = "btn";
  clearBtn.textContent = "Очистить";
  clearBtn.addEventListener("click", () => {
    eventsLog = [];
    renderEventsLog();
  });

  eventsHeader.append(eventsTitle, clearBtn);

  eventsLogEl = document.createElement("div");
  eventsLogEl.className = "events-log";
  renderEventsLog();

  eventsCard.append(eventsHeader, eventsLogEl);

  rightCol.append(codeCard, eventsCard);
  grid.append(controlsCard, rightCol);

  mainContentEl.replaceChildren(header, toolbar, stageCard, grid);
}

searchInput.addEventListener("input", () => {
  searchQuery = searchInput.value;
  renderSidebar();
});

window.addEventListener("hashchange", () => {
  const next = resolveInitialEntry();
  if (next && next.tag !== activeEntry?.tag) {
    selectComponent(next);
  }
});

const initial = resolveInitialEntry();
if (initial) {
  selectComponent(initial);
} else {
  renderSidebar();
  renderMain();
}
