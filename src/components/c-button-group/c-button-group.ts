import htmlContent from "./c-button-group.html?raw";
import styleContent from "./c-button-group.scss?inline";

const template = document.createElement("template");
template.innerHTML = `<style>${styleContent}</style>${htmlContent}`;

export interface ButtonGroupOption {
  value: string;
  label?: string;
  disabled?: boolean;
}

export type ButtonGroupOptionInput = ButtonGroupOption | string;

export interface ButtonGroupChangeEventDetail {
  value: string;
  values: string[];
  oldValue: string;
  oldValues: string[];
}

interface NormalizedOption {
  value: string;
  label: string;
  disabled: boolean;
}

/**
 * Группа переключаемых кнопок (segmented control / toggle group)
 * с поддержкой одиночного и множественного выбора.
 */
export class CButtonGroup extends HTMLElement {
  static get observedAttributes(): string[] {
    return ["value", "multiple", "disabled", "options"];
  }

  private isInitialized = false;
  private isSyncingAttribute = false;

  private _options: NormalizedOption[] = [];
  private _hasProgrammaticOptions = false;
  private _values: string[] = [];
  private _multiple = false;
  private _disabled = false;

  private groupEl: HTMLElement | null = null;
  private slotEl: HTMLSlotElement | null = null;

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
  }

  get options(): ButtonGroupOption[] {
    return this._options.map((opt) => ({
      value: opt.value,
      label: opt.label,
      disabled: opt.disabled,
    }));
  }

  set options(val: ButtonGroupOptionInput[]) {
    if (!Array.isArray(val)) {
      this._hasProgrammaticOptions = false;
      this.syncOptionsFromSlot();
      return;
    }

    this._hasProgrammaticOptions = true;
    this._options = normalizeOptions(val);
    this.renderButtons();
  }

  get value(): string {
    return this._multiple ? this._values.join(",") : (this._values[0] ?? "");
  }

  set value(val: string) {
    const nextValues = parseValueString(val, this._multiple);
    this.setValues(nextValues, false);
  }

  get values(): string[] {
    return [...this._values];
  }

  set values(val: string[]) {
    if (!Array.isArray(val)) return;
    const cleaned = Array.from(new Set(val.map((item) => String(item)).filter(Boolean)));
    const nextValues = this._multiple ? cleaned : cleaned.slice(0, 1);
    this.setValues(nextValues, false);
  }

  get multiple(): boolean {
    return this._multiple;
  }

  set multiple(val: boolean) {
    const next = Boolean(val);
    if (this._multiple === next) return;
    this._multiple = next;

    if (next) {
      this.setAttribute("multiple", "");
    } else {
      this.removeAttribute("multiple");
      if (this._values.length > 1) {
        this._values = this._values.slice(0, 1);
        this.syncValueAttribute();
      }
    }

    this.updateGroupRole();
    this.updateButtonsState();
  }

  get disabled(): boolean {
    return this._disabled;
  }

  set disabled(val: boolean) {
    this._disabled = Boolean(val);
    if (this._disabled) {
      this.setAttribute("disabled", "");
    } else {
      this.removeAttribute("disabled");
    }
    this.updateButtonsState();
  }

  connectedCallback(): void {
    if (!this.isInitialized) {
      this.render();
      this.isInitialized = true;
    }

    this.attachEvents();
    if (!this._hasProgrammaticOptions) {
      this.syncOptionsFromSlot();
    } else {
      this.renderButtons();
    }
  }

  disconnectedCallback(): void {
    this.detachEvents();
  }

  attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null): void {
    if (oldValue === newValue) return;

    switch (name) {
      case "value":
        if (this.isSyncingAttribute) return;
        this.setValues(parseValueString(newValue ?? "", this._multiple), false);
        break;

      case "multiple": {
        const next = newValue !== null;
        if (this._multiple !== next) {
          this._multiple = next;
          if (!next && this._values.length > 1) {
            this._values = this._values.slice(0, 1);
            this.syncValueAttribute();
          }
          this.updateGroupRole();
          this.updateButtonsState();
        }
        break;
      }

      case "disabled":
        this._disabled = newValue !== null;
        this.updateButtonsState();
        break;

      case "options":
        if (newValue === null) {
          this._hasProgrammaticOptions = false;
          this.syncOptionsFromSlot();
        } else {
          const parsed = parseOptionsAttribute(newValue);
          if (parsed) {
            this._hasProgrammaticOptions = true;
            this._options = parsed;
            this.renderButtons();
          }
        }
        break;
    }
  }

  private render(): void {
    if (!this.shadowRoot) return;
    this.shadowRoot.replaceChildren(template.content.cloneNode(true));
    this.groupEl = this.shadowRoot.querySelector(".group");
    this.slotEl = this.shadowRoot.querySelector(".options-slot");
    this.updateGroupRole();
  }

  private attachEvents(): void {
    this.slotEl?.addEventListener("slotchange", this.handleSlotChange);
    this.groupEl?.addEventListener("click", this.handleGroupClick);
    this.groupEl?.addEventListener("keydown", this.handleGroupKeyDown);
  }

  private detachEvents(): void {
    this.slotEl?.removeEventListener("slotchange", this.handleSlotChange);
    this.groupEl?.removeEventListener("click", this.handleGroupClick);
    this.groupEl?.removeEventListener("keydown", this.handleGroupKeyDown);
  }

  private handleSlotChange = (): void => {
    if (this._hasProgrammaticOptions) return;
    this.syncOptionsFromSlot();
  };

  private handleGroupClick = (event: MouseEvent): void => {
    if (this._disabled) return;
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;

    const btn = target.closest<HTMLButtonElement>(".group-btn");
    if (!btn || btn.disabled) return;

    const val = btn.dataset.value;
    if (val === undefined) return;

    this.toggleOption(val);
  };

  private handleGroupKeyDown = (event: KeyboardEvent): void => {
    if (this._disabled || !this.groupEl) return;

    const buttons = Array.from(
      this.groupEl.querySelectorAll<HTMLButtonElement>(".group-btn:not(:disabled)"),
    );
    if (buttons.length === 0) return;

    const activeEl = this.shadowRoot?.activeElement;
    const currentIndex = activeEl instanceof HTMLButtonElement ? buttons.indexOf(activeEl) : -1;

    let nextIndex = -1;
    switch (event.key) {
      case "ArrowRight":
      case "ArrowDown":
        nextIndex = currentIndex === -1 ? 0 : (currentIndex + 1) % buttons.length;
        break;
      case "ArrowLeft":
      case "ArrowUp":
        nextIndex =
          currentIndex === -1
            ? buttons.length - 1
            : (currentIndex - 1 + buttons.length) % buttons.length;
        break;
      case "Home":
        nextIndex = 0;
        break;
      case "End":
        nextIndex = buttons.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    buttons[nextIndex]?.focus();
  };

  private toggleOption(optionValue: string): void {
    if (this._multiple) {
      const exists = this._values.includes(optionValue);
      const next = exists
        ? this._values.filter((v) => v !== optionValue)
        : [...this._values, optionValue];
      this.setValues(next, true);
    } else {
      if (this._values[0] === optionValue) return;
      this.setValues([optionValue], true);
    }
  }

  private setValues(nextValues: string[], emitEvent: boolean): void {
    const oldValues = [...this._values];
    const oldValue = this.value;

    if (arraysEqual(oldValues, nextValues)) {
      return;
    }

    this._values = [...nextValues];
    this.syncValueAttribute();
    this.updateButtonsState();

    if (emitEvent) {
      this.dispatchEvent(
        new CustomEvent<ButtonGroupChangeEventDetail>("change", {
          detail: {
            value: this.value,
            values: [...this._values],
            oldValue,
            oldValues,
          },
          bubbles: true,
          composed: true,
        }),
      );
    }
  }

  private syncValueAttribute(): void {
    const serialized = this.value;
    this.isSyncingAttribute = true;
    try {
      if (serialized) {
        this.setAttribute("value", serialized);
      } else {
        this.removeAttribute("value");
      }
    } finally {
      this.isSyncingAttribute = false;
    }
  }

  private syncOptionsFromSlot(): void {
    if (!this.slotEl) return;

    const elements = this.slotEl.assignedElements({ flatten: true });
    const nextOptions: NormalizedOption[] = [];

    for (const el of elements) {
      const label = (el.textContent ?? "").trim();
      const rawValue = el.getAttribute("value") ?? el.getAttribute("data-value") ?? label;
      if (!rawValue && !label) continue;

      nextOptions.push({
        value: rawValue,
        label: label || rawValue,
        disabled: el.hasAttribute("disabled"),
      });
    }

    this._options = nextOptions;
    this.renderButtons();
  }

  private renderButtons(): void {
    if (!this.groupEl) return;

    const fragment = document.createDocumentFragment();
    for (const opt of this._options) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "group-btn";
      btn.setAttribute("part", "button");
      btn.dataset.value = opt.value;
      btn.textContent = opt.label;
      fragment.appendChild(btn);
    }

    this.groupEl.replaceChildren(fragment);
    this.updateButtonsState();
  }

  private updateGroupRole(): void {
    if (!this.groupEl) return;
    this.groupEl.setAttribute("role", this._multiple ? "group" : "radiogroup");
  }

  private updateButtonsState(): void {
    if (!this.groupEl) return;

    const buttons = this.groupEl.querySelectorAll<HTMLButtonElement>(".group-btn");
    buttons.forEach((btn, index) => {
      const opt = this._options[index];
      const val = btn.dataset.value ?? "";
      const isActive = this._values.includes(val);
      const isDisabled = this._disabled || Boolean(opt?.disabled);

      btn.disabled = isDisabled;
      if (isActive) {
        btn.setAttribute("data-active", "");
        btn.setAttribute("part", "button button-active");
      } else {
        btn.removeAttribute("data-active");
        btn.setAttribute("part", "button");
      }

      if (this._multiple) {
        btn.removeAttribute("role");
        btn.removeAttribute("aria-checked");
        btn.setAttribute("aria-pressed", String(isActive));
      } else {
        btn.setAttribute("role", "radio");
        btn.setAttribute("aria-checked", String(isActive));
        btn.removeAttribute("aria-pressed");
      }
    });
  }
}

function normalizeOptions(items: ButtonGroupOptionInput[]): NormalizedOption[] {
  const result: NormalizedOption[] = [];
  for (const item of items) {
    if (typeof item === "string") {
      result.push({ value: item, label: item, disabled: false });
    } else if (item && typeof item === "object") {
      const value = String(item.value ?? "");
      const label = item.label !== undefined ? String(item.label) : value;
      result.push({
        value,
        label,
        disabled: Boolean(item.disabled),
      });
    }
  }
  return result;
}

function parseOptionsAttribute(raw: string): NormalizedOption[] | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return normalizeOptions(parsed as ButtonGroupOptionInput[]);
  } catch {
    return null;
  }
}

function parseValueString(raw: string, multiple: boolean): string[] {
  if (!raw) return [];
  if (multiple) {
    return Array.from(
      new Set(
        raw
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
      ),
    );
  }
  return [raw];
}

function arraysEqual(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}
