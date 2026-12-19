import htmlContent from "./c-stepper.html?raw";
import styleContent from "./c-stepper.scss?inline";

const template = document.createElement("template");
template.innerHTML = `<style>${styleContent}</style>${htmlContent}`;

export interface StepperChangeEventDetail {
  value: number;
  oldValue: number;
}

export interface StepperInputEventDetail {
  value: number;
}

export class CStepper extends HTMLElement {
  static get observedAttributes(): string[] {
    return ["value", "min", "max", "step", "disabled", "label", "default-value"];
  }

  private isInitialized = false;

  private _value = 10;
  private _min = 0;
  private _max = Infinity;
  private _step = 1;
  private _disabled = false;
  private _label = "";
  private _defaultValue: number | null = null;

  private stepperEl: HTMLElement | null = null;
  private inputEl: HTMLInputElement | null = null;
  private decrementBtn: HTMLButtonElement | null = null;
  private incrementBtn: HTMLButtonElement | null = null;
  private labelEl: HTMLLabelElement | null = null;

  private repeatTimeoutId: number | null = null;
  private repeatIntervalId: number | null = null;
  private suppressLabelClick = false;
  private activeScrubCleanup: (() => void) | null = null;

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
    this.updateDom();
    this.updateLabel();
  }

  get label(): string {
    return this._label;
  }

  set label(val: string) {
    this._label = val;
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
    this.activeScrubCleanup?.();
  }

  attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null): void {
    if (oldValue === newValue) return;

    switch (name) {
      case "value": {
        const parsed = parseFloat(newValue ?? "");
        if (!Number.isNaN(parsed) && parsed !== this._value) {
          this.setValue(parsed, false);
        }
        break;
      }
      case "min": {
        const parsed = parseFloat(newValue ?? "");
        this._min = Number.isNaN(parsed) ? -Infinity : parsed;
        if (this._value < this._min) {
          this.setValue(this._min, true);
        } else {
          this.updateDom();
        }
        break;
      }
      case "max": {
        const parsed = parseFloat(newValue ?? "");
        this._max = Number.isNaN(parsed) ? Infinity : parsed;
        if (this._value > this._max) {
          this.setValue(this._max, true);
        } else {
          this.updateDom();
        }
        break;
      }
      case "step": {
        const parsed = parseFloat(newValue ?? "");
        this._step = Number.isNaN(parsed) || parsed <= 0 ? 1 : parsed;
        break;
      }
      case "disabled": {
        this._disabled = newValue !== null;
        this.updateDom();
        break;
      }
      case "label": {
        this._label = newValue ?? "";
        this.updateLabel();
        break;
      }
      case "default-value": {
        const parsed = parseFloat(newValue ?? "");
        this._defaultValue = Number.isNaN(parsed) ? null : parsed;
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

    this.stepperEl = this.shadowRoot.querySelector(".stepper");
    this.inputEl = this.shadowRoot.querySelector(".stepper-value");
    this.decrementBtn = this.shadowRoot.querySelector(".btn-decrement");
    this.incrementBtn = this.shadowRoot.querySelector(".btn-increment");
    this.labelEl = this.shadowRoot.querySelector(".stepper-label");
  }

  private setupListeners(): void {
    if (!this.decrementBtn || !this.incrementBtn || !this.inputEl) return;

    this.bindRepeat(this.decrementBtn, () => this.stepDown());
    this.bindRepeat(this.incrementBtn, () => this.stepUp());

    this.inputEl.addEventListener("keydown", (e: KeyboardEvent) => {
      if (this._disabled) return;

      if (e.key === "ArrowUp") {
        e.preventDefault();
        this.stepUp(e.shiftKey ? 10 : 1);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        this.stepDown(e.shiftKey ? 10 : 1);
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
      } else if (e.key === "Enter") {
        this.commitInputValue();
        this.inputEl?.blur();
      } else if (e.key === "Escape") {
        e.preventDefault();
        if (this.inputEl) {
          this.inputEl.value = String(this._value);
          this.inputEl.blur();
        }
      }
    });

    this.inputEl.addEventListener("blur", () => {
      this.commitInputValue();
    });

    this.inputEl.addEventListener("dblclick", () => {
      if (this._disabled || !this.inputEl) return;
      this.inputEl.focus();
      this.inputEl.select();
    });

    this.inputEl.addEventListener("click", (e: MouseEvent) => {
      if (e.altKey) {
        this.resetToDefault(e);
      }
    });

    this.bindScrub(this.inputEl);

    if (this.stepperEl) {
      this.stepperEl.addEventListener(
        "wheel",
        (e: WheelEvent) => {
          if (this._disabled) return;
          e.preventDefault();
          e.stopPropagation();
          const mult = e.shiftKey ? 10 : 1;
          if (e.deltaY < 0 || e.deltaX > 0) {
            this.stepUp(mult);
          } else if (e.deltaY > 0 || e.deltaX < 0) {
            this.stepDown(mult);
          }
        },
        { passive: false }
      );
    }

    if (this.labelEl) {
      this.bindScrub(this.labelEl);
      this.labelEl.addEventListener("click", (e: MouseEvent) => {
        if (this.suppressLabelClick) {
          this.suppressLabelClick = false;
          return;
        }
        if (e.altKey) {
          this.resetToDefault(e);
          return;
        }
        if (!this._disabled) {
          this.inputEl?.focus();
          this.inputEl?.select();
        }
      });
    }
  }

  private resetToDefault(e: Event): void {
    if (this._disabled || this._defaultValue === null) return;
    e.preventDefault();
    this.setValue(this._defaultValue, true);
  }

  private bindScrub(target: HTMLElement): void {
    const DRAG_THRESHOLD_PX = 4;
    const PX_PER_STEP = 8;

    let pointerId: number | null = null;
    let startX = 0;
    let startValue = 0;
    let isDragging = false;

    const cleanup = (): void => {
      if (pointerId !== null && target.hasPointerCapture(pointerId)) {
        target.releasePointerCapture(pointerId);
      }
      pointerId = null;
      isDragging = false;
      this.removeAttribute("data-dragging");
      if (this.activeScrubCleanup === cleanup) {
        this.activeScrubCleanup = null;
      }
      window.removeEventListener("pointermove", onMove, true);
      window.removeEventListener("pointerup", onUp, true);
      window.removeEventListener("pointercancel", onUp, true);
      window.removeEventListener("blur", onBlur);
      target.removeEventListener("lostpointercapture", onLostCapture);
    };

    const finishScrub = (): void => {
      const wasDragging = isDragging;
      cleanup();
      if (wasDragging && target === this.inputEl) {
        this.inputEl?.blur();
      }
    };

    const onMove = (e: PointerEvent): void => {
      if (pointerId !== e.pointerId || this._disabled) return;
      if (e.pointerType === "mouse" && (e.buttons & 1) === 0) {
        finishScrub();
        return;
      }
      const dx = e.clientX - startX;

      if (!isDragging) {
        if (Math.abs(dx) < DRAG_THRESHOLD_PX) return;
        isDragging = true;
        this.setAttribute("data-dragging", "");
        try {
          target.setPointerCapture(pointerId);
        } catch {
          // Игнорируем, если указатель уже не активен
        }
        if (target === this.labelEl) {
          this.suppressLabelClick = true;
        }
      }

      e.preventDefault();
      const mult = e.shiftKey ? 10 : 1;
      const steps = Math.trunc(dx / PX_PER_STEP);
      this.setValue(startValue + steps * this._step * mult, true);
    };

    const onUp = (e: PointerEvent): void => {
      if (pointerId !== e.pointerId) return;
      finishScrub();
    };

    const onLostCapture = (e: PointerEvent): void => {
      if (pointerId !== e.pointerId) return;
      finishScrub();
    };

    const onBlur = (): void => {
      if (pointerId === null) return;
      finishScrub();
    };

    target.addEventListener("pointerdown", (e: PointerEvent) => {
      if (this._disabled || e.button !== 0 || e.altKey) return;
      if (pointerId !== null) {
        cleanup();
      }
      pointerId = e.pointerId;
      startX = e.clientX;
      startValue = this._value;
      isDragging = false;
      this.activeScrubCleanup = cleanup;
      window.addEventListener("pointermove", onMove, true);
      window.addEventListener("pointerup", onUp, true);
      window.addEventListener("pointercancel", onUp, true);
      window.addEventListener("blur", onBlur);
      target.addEventListener("lostpointercapture", onLostCapture);
    });
  }

  private bindRepeat(btn: HTMLButtonElement, action: () => void): void {
    const stop = (): void => {
      this.stopRepeat();
    };

    const start = (e: PointerEvent): void => {
      if (this._disabled || btn.disabled || e.button !== 0) return;
      action();

      this.stopRepeat();
      this.repeatTimeoutId = window.setTimeout(() => {
        this.repeatIntervalId = window.setInterval(() => {
          if (this._disabled || btn.disabled) {
            this.stopRepeat();
            return;
          }
          action();
        }, 60);
      }, 400);
      window.addEventListener("pointerup", stop, { once: true });
    };

    btn.addEventListener("click", (e: MouseEvent) => {
      // Обрабатываем только клавиатурный клик (Enter/Space); указатель уже сработал на pointerdown
      if (e.detail === 0 && !this._disabled && !btn.disabled) {
        action();
      }
    });
    btn.addEventListener("pointerdown", start);
    btn.addEventListener("pointerup", stop);
    btn.addEventListener("pointercancel", stop);
    btn.addEventListener("pointerleave", stop);
  }

  private stopRepeat(): void {
    if (this.repeatTimeoutId !== null) {
      window.clearTimeout(this.repeatTimeoutId);
      this.repeatTimeoutId = null;
    }
    if (this.repeatIntervalId !== null) {
      window.clearInterval(this.repeatIntervalId);
      this.repeatIntervalId = null;
    }
  }

  private commitInputValue(): void {
    if (!this.inputEl) return;
    const parsed = parseFloat(this.inputEl.value.replace(",", "."));
    if (Number.isNaN(parsed)) {
      this.inputEl.value = String(this._value);
    } else {
      this.setValue(parsed, true);
    }
  }

  private setValue(val: number, dispatchEvents: boolean): void {
    const clamped = this.clamp(val);
    const oldValue = this._value;

    if (clamped === oldValue && this.inputEl?.value === String(clamped)) {
      return;
    }

    this._value = clamped;
    this.updateDom();

    if (dispatchEvents && clamped !== oldValue) {
      this.dispatchEvent(
        new CustomEvent<StepperInputEventDetail>("input", {
          bubbles: true,
          composed: true,
          detail: { value: clamped }
        })
      );
      this.dispatchEvent(
        new CustomEvent<StepperChangeEventDetail>("change", {
          bubbles: true,
          composed: true,
          detail: { value: clamped, oldValue }
        })
      );
    }
  }

  private clamp(val: number): number {
    let result = Math.min(Math.max(val, this._min), this._max);
    // Align to step precision if step is decimal
    const stepDecimals = (this._step.toString().split(".")[1] || "").length;
    if (stepDecimals > 0) {
      result = parseFloat(result.toFixed(stepDecimals));
    }
    return result;
  }

  private updateDom(): void {
    if (!this.inputEl) return;

    this.inputEl.value = String(this._value);
    this.inputEl.disabled = this._disabled;
    this.inputEl.setAttribute("aria-valuenow", String(this._value));
    this.inputEl.setAttribute("aria-valuemin", Number.isFinite(this._min) ? String(this._min) : "");
    this.inputEl.setAttribute("aria-valuemax", Number.isFinite(this._max) ? String(this._max) : "");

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
    if (!this.labelEl) return;
    const slot = this.labelEl.querySelector("slot");
    if (this._label) {
      if (slot) slot.textContent = this._label;
      else this.labelEl.textContent = this._label;
    }
  }
}

