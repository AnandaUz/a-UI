import htmlContent from "./c-number-field.html?raw";
import styleContent from "./c-number-field.scss?inline";
import { setupRepeatButton, type RepeatButtonHandle } from "../../utils/repeat-button.ts";
import { setupScrub } from "../../utils/scrub.ts";

const template = document.createElement("template");
template.innerHTML = `<style>${styleContent}</style>${htmlContent}`;

export interface NumberFieldChangeEventDetail {
  value: number;
  oldValue: number;
}

export interface NumberFieldInputEventDetail {
  value: number;
}

export class CNumberField extends HTMLElement {
  static get observedAttributes(): string[] {
    return ["value", "min", "max", "step", "precision", "disabled", "label", "default-value"];
  }

  private isInitialized = false;

  private _value = 0;
  private _min = -Infinity;
  private _max = Infinity;
  private _step = 1;
  private _precision: number | null = null;
  private _disabled = false;
  private _label = "";
  private _defaultValue: number | null = null;

  private fieldEl: HTMLElement | null = null;
  private centerEl: HTMLElement | null = null;
  private labelEl: HTMLElement | null = null;
  private valueEl: HTMLElement | null = null;
  private inputEl: HTMLInputElement | null = null;
  private decrementBtn: HTMLButtonElement | null = null;
  private incrementBtn: HTMLButtonElement | null = null;

  private repeatHandles: RepeatButtonHandle[] = [];
  private scrubCleanup: (() => void) | null = null;
  private isEditing = false;
  private hasCustomLabel = false;

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
  }

  get value(): number {
    return this._value;
  }

  set value(val: number) {
    this.setValue(val, false);
  }

  get min(): number {
    return this._min;
  }

  set min(val: number) {
    this._min = Number.isFinite(val) ? val : -Infinity;
    if (this._value < this._min) {
      this.setValue(this._min, true);
    } else {
      this.updateDom();
    }
  }

  get max(): number {
    return this._max;
  }

  set max(val: number) {
    this._max = Number.isFinite(val) ? val : Infinity;
    if (this._value > this._max) {
      this.setValue(this._max, true);
    } else {
      this.updateDom();
    }
  }

  get step(): number {
    return this._step;
  }

  set step(val: number) {
    this._step = Number.isFinite(val) && val > 0 ? val : 1;
  }

  get precision(): number | null {
    return this._precision;
  }

  set precision(val: number | null) {
    if (val === null || !Number.isFinite(val) || val < 0) {
      this._precision = null;
    } else {
      this._precision = Math.min(Math.trunc(val), 10);
    }
    this.setValue(this._value, false);
    this.updateDom();
  }

  get disabled(): boolean {
    return this._disabled;
  }

  set disabled(val: boolean) {
    this._disabled = Boolean(val);
    if (this._disabled) {
      this.setAttribute("disabled", "");
      if (this.isEditing) {
        this.exitEditMode(false);
      }
    } else {
      this.removeAttribute("disabled");
    }
    this.updateDom();
  }

  get label(): string {
    return this._label;
  }

  set label(val: string) {
    this._label = val ?? "";
    this.hasCustomLabel = true;
    this.updateLabel();
  }

  get defaultValue(): number | null {
    return this._defaultValue;
  }

  set defaultValue(val: number | null) {
    this._defaultValue = val !== null && Number.isFinite(val) ? val : null;
  }

  connectedCallback(): void {
    if (!this.isInitialized) {
      this.render();
      this.setupListeners();
      this.isInitialized = true;
    }
    this.updateDom();
    this.updateLabel();
  }

  disconnectedCallback(): void {
    this.stopRepeat();
    this.scrubCleanup?.();
  }

  attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null): void {
    if (oldValue === newValue) return;

    switch (name) {
      case "value": {
        const parsed = newValue !== null ? parseFloat(newValue) : 0;
        if (!Number.isNaN(parsed)) {
          this.setValue(parsed, false);
        }
        break;
      }
      case "min": {
        const parsed = newValue !== null && newValue !== "" ? parseFloat(newValue) : -Infinity;
        this.min = Number.isNaN(parsed) ? -Infinity : parsed;
        break;
      }
      case "max": {
        const parsed = newValue !== null && newValue !== "" ? parseFloat(newValue) : Infinity;
        this.max = Number.isNaN(parsed) ? Infinity : parsed;
        break;
      }
      case "step": {
        const parsed = newValue !== null ? parseFloat(newValue) : 1;
        this.step = Number.isNaN(parsed) ? 1 : parsed;
        break;
      }
      case "precision": {
        if (newValue === null || newValue === "") {
          this.precision = null;
        } else {
          const parsed = parseInt(newValue, 10);
          this.precision = Number.isNaN(parsed) ? null : parsed;
        }
        break;
      }
      case "disabled": {
        this._disabled = newValue !== null;
        if (this._disabled && this.isEditing) {
          this.exitEditMode(false);
        }
        this.updateDom();
        break;
      }
      case "label": {
        this.label = newValue ?? "";
        break;
      }
      case "default-value": {
        const parsed = newValue !== null && newValue !== "" ? parseFloat(newValue) : null;
        this.defaultValue = parsed !== null && !Number.isNaN(parsed) ? parsed : null;
        break;
      }
    }
  }

  public stepUp(multiplier = 1): void {
    if (this._disabled) return;
    this.setValue(this._value + this._step * multiplier, true);
  }

  public stepDown(multiplier = 1): void {
    if (this._disabled) return;
    this.setValue(this._value - this._step * multiplier, true);
  }

  private render(): void {
    if (!this.shadowRoot) return;
    this.shadowRoot.replaceChildren(template.content.cloneNode(true));

    this.fieldEl = this.shadowRoot.querySelector(".field");
    this.centerEl = this.shadowRoot.querySelector(".field-center");
    this.labelEl = this.shadowRoot.querySelector(".field-label");
    this.valueEl = this.shadowRoot.querySelector(".field-value");
    this.inputEl = this.shadowRoot.querySelector(".field-input");
    this.decrementBtn = this.shadowRoot.querySelector(".field-btn-dec");
    this.incrementBtn = this.shadowRoot.querySelector(".field-btn-inc");
  }

  private setupListeners(): void {
    if (!this.fieldEl || !this.centerEl || !this.inputEl || !this.decrementBtn || !this.incrementBtn) {
      return;
    }

    this.repeatHandles = [
      setupRepeatButton(this.decrementBtn, {
        isDisabled: () => this._disabled,
        onAction: () => this.stepDown(),
        stopPropagation: true,
      }),
      setupRepeatButton(this.incrementBtn, {
        isDisabled: () => this._disabled,
        onAction: () => this.stepUp(),
        stopPropagation: true,
      }),
    ];
    this.bindScrub(this.centerEl);

    this.fieldEl.addEventListener("keydown", (e: KeyboardEvent) => {
      if (this._disabled || this.isEditing) return;

      if (e.key === "ArrowUp" || e.key === "ArrowRight") {
        e.preventDefault();
        this.stepUp(e.shiftKey ? 0.1 : 1);
      } else if (e.key === "ArrowDown" || e.key === "ArrowLeft") {
        e.preventDefault();
        this.stepDown(e.shiftKey ? 0.1 : 1);
      } else if (e.key === "PageUp") {
        e.preventDefault();
        this.stepUp(10);
      } else if (e.key === "PageDown") {
        e.preventDefault();
        this.stepDown(10);
      } else if (e.key === "Home" && Number.isFinite(this._min)) {
        e.preventDefault();
        this.setValue(this._min, true);
      } else if (e.key === "End" && Number.isFinite(this._max)) {
        e.preventDefault();
        this.setValue(this._max, true);
      } else if (e.key === "Backspace" || e.key === "Delete") {
        if (this._defaultValue !== null) {
          this.resetToDefault(e);
        }
      } else if (e.key === "Enter" || e.key === "F2") {
        e.preventDefault();
        this.enterEditMode();
      }
    });

    this.fieldEl.addEventListener(
      "wheel",
      (e: WheelEvent) => {
        if (this._disabled || this.isEditing) return;
        e.preventDefault();
        e.stopPropagation();
        const mult = e.shiftKey ? 0.1 : 1;
        if (e.deltaY < 0 || e.deltaX > 0) {
          this.stepUp(mult);
        } else if (e.deltaY > 0 || e.deltaX < 0) {
          this.stepDown(mult);
        }
      },
      { passive: false }
    );

    this.inputEl.addEventListener("keydown", (e: KeyboardEvent) => {
      if (!this.isEditing) return;
      e.stopPropagation();

      if (e.key === "Enter") {
        e.preventDefault();
        this.exitEditMode(true);
      } else if (e.key === "Escape") {
        e.preventDefault();
        this.exitEditMode(false);
      }
    });

    this.inputEl.addEventListener("blur", () => {
      if (this.isEditing) {
        this.exitEditMode(true);
      }
    });
  }

  private enterEditMode(): void {
    if (this._disabled || !this.fieldEl || !this.inputEl || this.isEditing) return;
    this.isEditing = true;
    this.fieldEl.setAttribute("data-editing", "");
    this.inputEl.value = this.formatValue(this._value);
    this.inputEl.focus();
    this.inputEl.select();
  }

  private exitEditMode(commit: boolean): void {
    if (!this.isEditing || !this.fieldEl || !this.inputEl) return;
    this.isEditing = false;
    this.fieldEl.removeAttribute("data-editing");

    if (commit) {
      const parsed = parseFloat(this.inputEl.value.trim().replace(",", "."));
      if (!Number.isNaN(parsed)) {
        this.setValue(parsed, true);
      }
    }
    this.updateDom();
  }

  private resetToDefault(e: Event): void {
    if (this._disabled || this._defaultValue === null) return;
    e.preventDefault();
    this.setValue(this._defaultValue, true);
  }

  private bindScrub(target: HTMLElement): void {
    const PX_PER_STEP = 6;
    let rawValue = 0;

    this.scrubCleanup = setupScrub(target, {
      host: this,
      isDisabled: () => this._disabled,
      canStart: () => !this.isEditing,
      onAltPointerDown: (e) => {
        this.resetToDefault(e);
      },
      onPointerDown: () => {
        rawValue = this._value;
        this.fieldEl?.setAttribute("data-active", "");
      },
      onDragMove: ({ dx, shiftKey }) => {
        const sensitivity = shiftKey ? 0.1 : 1;
        rawValue += (dx / PX_PER_STEP) * this._step * sensitivity;
        const clampedRaw = Math.min(Math.max(rawValue, this._min), this._max);
        rawValue = clampedRaw;
        this.setValue(clampedRaw, true);
      },
      onCleanup: () => {
        this.fieldEl?.removeAttribute("data-active");
      },
      onDragEnd: ({ wasDragging, completed }) => {
        if (completed && !wasDragging && !this._disabled) {
          this.enterEditMode();
        }
      },
    });
  }

  private stopRepeat(): void {
    for (const handle of this.repeatHandles) {
      handle.stop();
    }
  }

  private setValue(val: number, dispatchEvents: boolean): void {
    const clamped = this.clampAndRound(val);
    const oldValue = this._value;

    this._value = clamped;
    this.updateDom();

    if (dispatchEvents && clamped !== oldValue) {
      this.dispatchEvent(
        new CustomEvent<NumberFieldInputEventDetail>("input", {
          bubbles: true,
          composed: true,
          detail: { value: clamped },
        })
      );
      this.dispatchEvent(
        new CustomEvent<NumberFieldChangeEventDetail>("change", {
          bubbles: true,
          composed: true,
          detail: { value: clamped, oldValue },
        })
      );
    }
  }

  private getEffectivePrecision(): number {
    if (this._precision !== null) {
      return this._precision;
    }
    const stepStr = this._step.toString();
    const dotIndex = stepStr.indexOf(".");
    return dotIndex >= 0 ? stepStr.length - dotIndex - 1 : 0;
  }

  private clampAndRound(val: number): number {
    let result = Math.min(Math.max(val, this._min), this._max);
    const prec = this.getEffectivePrecision();
    if (prec > 0) {
      result = parseFloat(result.toFixed(prec));
    } else if (this._precision === 0) {
      result = Math.round(result);
    }
    return Object.is(result, -0) ? 0 : result;
  }

  private formatValue(val: number): string {
    if (this._precision !== null) {
      return val.toFixed(this._precision);
    }
    const prec = this.getEffectivePrecision();
    return prec > 0 ? String(parseFloat(val.toFixed(prec))) : String(val);
  }

  private updateDom(): void {
    if (!this.fieldEl || !this.valueEl) return;

    this.valueEl.textContent = this.formatValue(this._value);
    this.fieldEl.setAttribute("tabindex", this._disabled ? "-1" : "0");
    this.fieldEl.setAttribute("aria-disabled", String(this._disabled));
    this.fieldEl.setAttribute("aria-valuenow", String(this._value));
    this.fieldEl.setAttribute("aria-valuemin", Number.isFinite(this._min) ? String(this._min) : "");
    this.fieldEl.setAttribute("aria-valuemax", Number.isFinite(this._max) ? String(this._max) : "");

    if (Number.isFinite(this._min) && Number.isFinite(this._max) && this._max > this._min) {
      const percent = Math.min(100, Math.max(0, ((this._value - this._min) / (this._max - this._min)) * 100));
      this.fieldEl.setAttribute("data-has-range", "");
      this.fieldEl.style.setProperty("--_progress", `${percent}%`);
    } else {
      this.fieldEl.removeAttribute("data-has-range");
      this.fieldEl.style.removeProperty("--_progress");
    }

    if (this.decrementBtn) {
      const isDis = this._disabled || this._value <= this._min;
      this.decrementBtn.disabled = isDis;
      if (isDis) this.stopRepeat();
    }
    if (this.incrementBtn) {
      const isDis = this._disabled || this._value >= this._max;
      this.incrementBtn.disabled = isDis;
      if (isDis) this.stopRepeat();
    }
  }

  private updateLabel(): void {
    if (!this.labelEl || !this.hasCustomLabel) return;
    const slot = this.labelEl.querySelector("slot");
    if (slot) slot.textContent = this._label;
    else this.labelEl.textContent = this._label;
  }
}
