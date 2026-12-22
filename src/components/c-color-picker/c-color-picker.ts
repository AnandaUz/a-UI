import htmlContent from './c-color-picker.html?raw';
import styleContent from './c-color-picker.scss?inline';

const template = document.createElement('template');
template.innerHTML = `<style>${styleContent}</style>${htmlContent}`;

export interface IColorHSV {
  h: number;
  s: number;
  v: number;
  a?: number;
}

export interface IColorRGB {
  r: number;
  g: number;
  b: number;
  a?: number;
}

export interface IColorDetail {
  hex: string;
  h: number;
  s: number;
  v: number;
  r: number;
  g: number;
  b: number;
  a: number;
}

/**
 * Палитра выбора цвета (HSV + Hex8).
 *
 * Примечание по альфа-каналу (`a`): в UI представлены только контролы для H, S, V и поле Hex8;
 * отдельного alpha-слайдера нет — канал `a` поддерживается только через API (`value`, `color`, `setFromHex`)
 * и ввод 8-значного Hex (`#RRGGBBAA`).
 */
export class CColorPicker extends HTMLElement {
  static get observedAttributes(): string[] {
    return ['value', 'disabled', 'open', 'inline'];
  }

  private isInitialized = false;
  private _disabled = false;
  private _open = false;
  private _inline = false;
  private isDocumentListenersBound = false;
  private isInTopLayer = false;

  private h = 0;
  private s = 0;
  private v = 0.906;
  private a = 1.0;

  private triggerEl: HTMLButtonElement | null = null;
  private swatchColorEl: HTMLElement | null = null;
  private panelEl: HTMLElement | null = null;
  private wheelContainer: HTMLElement | null = null;
  private wheelCanvas: HTMLCanvasElement | null = null;
  private wheelCursor: HTMLElement | null = null;
  private sliderContainer: HTMLElement | null = null;
  private sliderCanvas: HTMLCanvasElement | null = null;
  private sliderCursor: HTMLElement | null = null;

  private inputH: HTMLInputElement | null = null;
  private inputS: HTMLInputElement | null = null;
  private inputV: HTMLInputElement | null = null;
  private fillH: HTMLElement | null = null;
  private fillS: HTMLElement | null = null;
  private fillV: HTMLElement | null = null;
  private inputHex: HTMLInputElement | null = null;

  private isDraggingWheel = false;
  private isDraggingSlider = false;
  private activeFieldDrag: { channel: 'h' | 's' | 'v'; startX: number; startVal: number } | null = null;

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }

  get value(): string {
    return this.getHex();
  }

  set value(val: string) {
    this.setFromHex(val, false);
    const hex = this.getHex();
    if (this.getAttribute('value') !== hex) {
      this.setAttribute('value', hex);
    }
  }

  get disabled(): boolean {
    return this._disabled;
  }

  set disabled(val: boolean) {
    this._disabled = Boolean(val);
    if (this._disabled) {
      this.setAttribute('disabled', '');
      this.cancelActiveDrag();
      this.setOpenState(false);
    } else {
      this.removeAttribute('disabled');
    }
    this.updateDisabledState();
  }

  get open(): boolean {
    return this._open;
  }

  set open(val: boolean) {
    this.setOpenState(Boolean(val));
  }

  get inline(): boolean {
    return this._inline;
  }

  set inline(val: boolean) {
    const next = Boolean(val);
    if (this._inline === next) return;
    this._inline = next;
    if (next) {
      this.setAttribute('inline', '');
      this.setOpenState(false);
    } else {
      this.removeAttribute('inline');
    }
    this.syncPopoverLayer();
  }

  public show(): void {
    this.open = true;
  }

  public hide(): void {
    this.open = false;
  }

  public toggle(): void {
    this.open = !this._open;
  }

  connectedCallback(): void {
    if (!this.isInitialized) {
      this.render();
      this.initElements();
      this.drawWheel();
      this.updateAll();
      this.bindEvents();
      this.isInitialized = true;
    }
    this.bindDocumentListeners();
    this.updateDisabledState();
    this.updateOpenUI();
  }

  disconnectedCallback(): void {
    this.cancelActiveDrag();
    this.hidePopoverIfOpen();
    this.unbindDocumentListeners();
  }

  private render(): void {
    if (!this.shadowRoot) return;
    this.shadowRoot.replaceChildren(template.content.cloneNode(true));
  }

  attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null): void {
    if (oldValue === newValue) return;

    switch (name) {
      case 'value': {
        if (newValue !== null && newValue !== this.getHex()) {
          this.setFromHex(newValue, false);
        }
        break;
      }
      case 'disabled': {
        this._disabled = newValue !== null;
        if (this._disabled) {
          this.cancelActiveDrag();
          this.setOpenState(false);
        }
        this.updateDisabledState();
        break;
      }
      case 'open': {
        const nextOpen = newValue !== null;
        if (this._open !== nextOpen) {
          this.setOpenState(nextOpen, false);
        }
        break;
      }
      case 'inline': {
        this._inline = newValue !== null;
        if (this._inline && this._open) {
          this.setOpenState(false);
        }
        this.syncPopoverLayer();
        break;
      }
    }
  }

  private initElements(): void {
    if (!this.shadowRoot) return;
    this.triggerEl = this.shadowRoot.querySelector('.c-color-picker__trigger');
    this.swatchColorEl = this.shadowRoot.querySelector('.c-color-picker__swatch-color');
    this.panelEl = this.shadowRoot.querySelector('.c-color-picker');
    this.wheelContainer = this.shadowRoot.querySelector('.c-color-picker__wheel-container');
    this.wheelCanvas = this.shadowRoot.querySelector('.c-color-picker__wheel-canvas');
    this.wheelCursor = this.shadowRoot.querySelector('.c-color-picker__wheel-cursor');
    this.sliderContainer = this.shadowRoot.querySelector('.c-color-picker__slider-container');
    this.sliderCanvas = this.shadowRoot.querySelector('.c-color-picker__slider-canvas');
    this.sliderCursor = this.shadowRoot.querySelector('.c-color-picker__slider-cursor');

    const fieldH = this.shadowRoot.querySelector('.c-color-picker__field[data-channel="h"]');
    const fieldS = this.shadowRoot.querySelector('.c-color-picker__field[data-channel="s"]');
    const fieldV = this.shadowRoot.querySelector('.c-color-picker__field[data-channel="v"]');

    this.inputH = fieldH?.querySelector('.c-color-picker__field-input') ?? null;
    this.inputS = fieldS?.querySelector('.c-color-picker__field-input') ?? null;
    this.inputV = fieldV?.querySelector('.c-color-picker__field-input') ?? null;

    this.fillH = fieldH?.querySelector('.c-color-picker__field-fill') ?? null;
    this.fillS = fieldS?.querySelector('.c-color-picker__field-fill') ?? null;
    this.fillV = fieldV?.querySelector('.c-color-picker__field-fill') ?? null;

    this.inputHex = this.shadowRoot.querySelector('.c-color-picker__hex-input');

    const initVal = this.getAttribute('value');
    if (initVal) {
      this.setFromHex(initVal, false);
    }
    this._inline = this.hasAttribute('inline');
    this._open = !this._inline && this.hasAttribute('open');
  }

  private drawWheel(): void {
    if (!this.wheelCanvas) return;
    const ctx = this.wheelCanvas.getContext('2d');
    if (!ctx) return;

    const size = this.wheelCanvas.width;
    const center = size / 2;
    const radius = center - 1;
    const imgData = ctx.createImageData(size, size);
    const data = imgData.data;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = x - center;
        const dy = y - center;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const idx = (y * size + x) * 4;

        if (dist <= radius) {
          const sat = Math.min(1, dist / radius);
          const angle = (Math.atan2(-dx, dy) + Math.PI * 2) % (Math.PI * 2);
          const hue = angle / (Math.PI * 2);

          const [r, g, b] = this.hsvToRgb(hue, sat, 1);
          data[idx] = r;
          data[idx + 1] = g;
          data[idx + 2] = b;
          data[idx + 3] = 255;
        } else {
          data[idx + 3] = 0;
        }
      }
    }
    ctx.putImageData(imgData, 0, 0);
  }

  private drawSlider(): void {
    if (!this.sliderCanvas) return;
    const ctx = this.sliderCanvas.getContext('2d');
    if (!ctx) return;

    const w = this.sliderCanvas.width;
    const h = this.sliderCanvas.height;

    const [topR, topG, topB] = this.hsvToRgb(this.h, this.s, 1);
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, `rgb(${topR}, ${topG}, ${topB})`);
    grad.addColorStop(1, '#000000');

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  private bindEvents(): void {
    if (!this.shadowRoot) return;
    // Изолируем внутренние нативные input/change от утечки на хост-элемент
    this.shadowRoot.addEventListener('input', (e) => e.stopPropagation());
    this.shadowRoot.addEventListener('change', (e) => e.stopPropagation());

    this.triggerEl?.addEventListener('click', () => {
      if (this._disabled || this._inline) return;
      this.toggle();
    });

    const wheelContainer = this.wheelContainer;
    const sliderContainer = this.sliderContainer;

    if (wheelContainer) {
      wheelContainer.addEventListener('pointerdown', (e) => {
        if (this._disabled) return;
        this.isDraggingWheel = true;
        wheelContainer.setPointerCapture(e.pointerId);
        this.handleWheelPointer(e);
      });
      wheelContainer.addEventListener('pointermove', (e) => {
        if (this._disabled || !this.isDraggingWheel) return;
        this.handleWheelPointer(e);
      });
      const stopWheel = (e: PointerEvent) => {
        if (this.isDraggingWheel) {
          this.isDraggingWheel = false;
          try { wheelContainer.releasePointerCapture(e.pointerId); } catch {}
          this.dispatchChange();
        }
      };
      wheelContainer.addEventListener('pointerup', stopWheel);
      wheelContainer.addEventListener('pointercancel', stopWheel);
      wheelContainer.addEventListener('keydown', (e) => {
        if (this._disabled) return;
        const step = e.shiftKey ? 0.1 : 0.02;
        let handled = true;
        if (e.key === 'ArrowRight') {
          this.h = (this.h + step) % 1;
        } else if (e.key === 'ArrowLeft') {
          this.h = (this.h - step + 1) % 1;
        } else if (e.key === 'ArrowUp') {
          this.s = Math.min(1, this.s + step);
        } else if (e.key === 'ArrowDown') {
          this.s = Math.max(0, this.s - step);
        } else {
          handled = false;
        }
        if (handled) {
          e.preventDefault();
          this.updateAll();
          this.dispatchInput();
          this.dispatchChange();
        }
      });
    }

    if (sliderContainer) {
      sliderContainer.addEventListener('pointerdown', (e) => {
        if (this._disabled) return;
        this.isDraggingSlider = true;
        sliderContainer.setPointerCapture(e.pointerId);
        this.handleSliderPointer(e);
      });
      sliderContainer.addEventListener('pointermove', (e) => {
        if (this._disabled || !this.isDraggingSlider) return;
        this.handleSliderPointer(e);
      });
      const stopSlider = (e: PointerEvent) => {
        if (this.isDraggingSlider) {
          this.isDraggingSlider = false;
          try { sliderContainer.releasePointerCapture(e.pointerId); } catch {}
          this.dispatchChange();
        }
      };
      sliderContainer.addEventListener('pointerup', stopSlider);
      sliderContainer.addEventListener('pointercancel', stopSlider);
      sliderContainer.addEventListener('keydown', (e) => {
        if (this._disabled) return;
        const step = e.shiftKey ? 0.1 : 0.02;
        let nextV: number | null = null;
        if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
          nextV = Math.min(1, this.v + step);
        } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
          nextV = Math.max(0, this.v - step);
        }
        if (nextV !== null) {
          e.preventDefault();
          this.v = nextV;
          this.updateAll();
          this.dispatchInput();
          this.dispatchChange();
        }
      });
    }

    this.bindFieldDrag('h', this.inputH);
    this.bindFieldDrag('s', this.inputS);
    this.bindFieldDrag('v', this.inputV);

    if (this.inputHex) {
      this.inputHex.addEventListener('change', () => {
        if (this._disabled) return;
        this.setFromHex(this.inputHex?.value ?? '#000000FF', true);
      });
      this.inputHex.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          this.inputHex?.blur();
        }
      });
    }
  }

  private bindFieldDrag(channel: 'h' | 's' | 'v', input: HTMLInputElement | null): void {
    const row = input?.closest('.c-color-picker__field') as HTMLElement | null;
    if (!row || !input) return;

    row.addEventListener('pointerdown', (e) => {
      if (this._disabled || e.target === input) return;
      this.activeFieldDrag = {
        channel,
        startX: e.clientX,
        startVal: channel === 'h' ? this.h : channel === 's' ? this.s : this.v,
      };
      row.setPointerCapture(e.pointerId);
    });

    row.addEventListener('pointermove', (e) => {
      if (this._disabled || !this.activeFieldDrag || this.activeFieldDrag.channel !== channel) return;
      const dx = (e.clientX - this.activeFieldDrag.startX) / 200;
      let nextVal = Math.min(1, Math.max(0, this.activeFieldDrag.startVal + dx));

      if (channel === 'h') this.h = nextVal;
      else if (channel === 's') this.s = nextVal;
      else if (channel === 'v') this.v = nextVal;

      this.updateAll();
      this.dispatchInput();
    });

    const stopDrag = (e: PointerEvent) => {
      if (this.activeFieldDrag && this.activeFieldDrag.channel === channel) {
        this.activeFieldDrag = null;
        try { row.releasePointerCapture(e.pointerId); } catch {}
        this.dispatchChange();
      }
    };
    row.addEventListener('pointerup', stopDrag);
    row.addEventListener('pointercancel', stopDrag);

    input.addEventListener('change', () => {
      if (this._disabled) return;
      const parsed = parseFloat(input.value);
      if (!isNaN(parsed)) {
        const clamped = Math.min(1, Math.max(0, parsed));
        if (channel === 'h') this.h = clamped;
        else if (channel === 's') this.s = clamped;
        else if (channel === 'v') this.v = clamped;
        this.updateAll();
        this.dispatchInput();
        this.dispatchChange();
      }
    });
  }

  private handleWheelPointer(e: PointerEvent): void {
    const container = this.shadowRoot?.querySelector('.c-color-picker__wheel-container');
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const px = e.clientX - rect.left - cx;
    const py = e.clientY - rect.top - cy;

    const dist = Math.sqrt(px * px + py * py);
    this.s = Math.min(1, dist / cx);

    const angle = (Math.atan2(-px, py) + Math.PI * 2) % (Math.PI * 2);
    this.h = angle / (Math.PI * 2);

    this.updateAll();
    this.dispatchInput();
  }

  private handleSliderPointer(e: PointerEvent): void {
    const container = this.shadowRoot?.querySelector('.c-color-picker__slider-container');
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const py = e.clientY - rect.top;
    this.v = 1 - Math.min(1, Math.max(0, py / rect.height));

    this.updateAll();
    this.dispatchInput();
  }

  private updateAll(): void {
    this.updateCursors();
    this.drawSlider();
    this.updateFields();
  }

  private updateCursors(): void {
    if (this.wheelCursor) {
      const angle = this.h * Math.PI * 2;
      const r = this.s * 50;
      const x = 50 - r * Math.sin(angle);
      const y = 50 + r * Math.cos(angle);
      this.wheelCursor.style.left = `${x}%`;
      this.wheelCursor.style.top = `${y}%`;
    }

    if (this.sliderCursor) {
      const y = (1 - this.v) * 100;
      this.sliderCursor.style.top = `${y}%`;
    }
  }

  private updateFields(): void {
    if (this.inputH) this.inputH.value = this.h.toFixed(3);
    if (this.inputS) this.inputS.value = this.s.toFixed(3);
    if (this.inputV) this.inputV.value = this.v.toFixed(3);

    if (this.fillH) this.fillH.style.width = `${this.h * 100}%`;
    if (this.fillS) this.fillS.style.width = `${this.s * 100}%`;
    if (this.fillV) this.fillV.style.width = `${this.v * 100}%`;

    const hex = this.getHex();
    if (this.inputHex && this.shadowRoot?.activeElement !== this.inputHex) {
      this.inputHex.value = hex;
    }
    if (this.swatchColorEl) {
      this.swatchColorEl.style.backgroundColor = hex;
    }
    this.style.setProperty('--c-color-picker-color', hex);

    if (this.wheelContainer) {
      this.wheelContainer.setAttribute('aria-valuenow', this.h.toFixed(3));
      this.wheelContainer.setAttribute(
        'aria-valuetext',
        `Hue ${Math.round(this.h * 360)}°, Saturation ${Math.round(this.s * 100)}%`
      );
    }
    if (this.sliderContainer) {
      this.sliderContainer.setAttribute('aria-valuenow', this.v.toFixed(3));
    }
  }

  public getHex(): string {
    const [r, g, b] = this.hsvToRgb(this.h, this.s, this.v);
    const toHex = (n: number) => n.toString(16).padStart(2, '0').toUpperCase();
    const alphaHex = Math.round(this.a * 255).toString(16).padStart(2, '0').toUpperCase();
    return `#${toHex(r)}${toHex(g)}${toHex(b)}${alphaHex}`;
  }

  public setFromHex(hex: string, notify = false): void {
    let clean = hex.trim().replace(/^#/, '');
    if (!/^[0-9a-fA-F]+$/.test(clean)) return;
    let alpha = 1;

    if (clean.length === 3) {
      clean = clean.split('').map((c) => c + c).join('') + 'FF';
    } else if (clean.length === 6) {
      clean += 'FF';
    } else if (clean.length === 8) {
      alpha = parseInt(clean.substring(6, 8), 16) / 255;
    } else {
      return;
    }

    const r = parseInt(clean.substring(0, 2), 16);
    const g = parseInt(clean.substring(2, 4), 16);
    const b = parseInt(clean.substring(4, 6), 16);

    const [h, s, v] = this.rgbToHsv(r, g, b);
    this.h = h;
    this.s = s;
    this.v = v;
    this.a = isNaN(alpha) ? 1 : alpha;

    this.updateAll();
    if (notify) {
      this.dispatchInput();
      this.dispatchChange();
    }
  }

  /**
   * Текущий цвет в формате Hex8 (`#RRGGBBAA`) и его компоненты HSV / RGB / Alpha (`a`).
   * В UI нет отдельного alpha-слайдера: `a` задаётся и читается только через `value`, `color` или поле Hex8.
   */
  public get color(): IColorDetail {
    const [r, g, b] = this.hsvToRgb(this.h, this.s, this.v);
    return {
      hex: this.getHex(),
      h: this.h,
      s: this.s,
      v: this.v,
      r,
      g,
      b,
      a: this.a,
    };
  }

  public set color(val: Partial<IColorHSV & IColorRGB & { hex: string }>) {
    if (val.hex) {
      this.setFromHex(val.hex);
    } else if (val.h !== undefined && val.s !== undefined && val.v !== undefined) {
      this.h = Math.min(1, Math.max(0, val.h));
      this.s = Math.min(1, Math.max(0, val.s));
      this.v = Math.min(1, Math.max(0, val.v));
      if (val.a !== undefined) this.a = Math.min(1, Math.max(0, val.a));
      this.updateAll();
    } else if (val.r !== undefined && val.g !== undefined && val.b !== undefined) {
      const [h, s, v] = this.rgbToHsv(val.r, val.g, val.b);
      this.h = h;
      this.s = s;
      this.v = v;
      if (val.a !== undefined) this.a = Math.min(1, Math.max(0, val.a));
      this.updateAll();
    }
  }

  private cancelActiveDrag(): void {
    this.isDraggingWheel = false;
    this.isDraggingSlider = false;
    this.activeFieldDrag = null;
  }

  private updateDisabledState(): void {
    this.setAttribute('aria-disabled', String(this._disabled));
    if (this.triggerEl) {
      this.triggerEl.disabled = this._disabled;
    }
    const tabIdx = this._disabled ? '-1' : '0';
    if (this.wheelContainer) {
      this.wheelContainer.setAttribute('aria-disabled', String(this._disabled));
      this.wheelContainer.setAttribute('tabindex', tabIdx);
    }
    if (this.sliderContainer) {
      this.sliderContainer.setAttribute('aria-disabled', String(this._disabled));
      this.sliderContainer.setAttribute('tabindex', tabIdx);
    }
    if (this.inputH) this.inputH.disabled = this._disabled;
    if (this.inputS) this.inputS.disabled = this._disabled;
    if (this.inputV) this.inputV.disabled = this._disabled;
    if (this.inputHex) this.inputHex.disabled = this._disabled;
  }

  private dispatchInput(): void {
    this.dispatchEvent(new CustomEvent<IColorDetail>('input', { detail: this.color, bubbles: true, composed: true }));
  }

  private dispatchChange(): void {
    this.dispatchEvent(new CustomEvent<IColorDetail>('change', { detail: this.color, bubbles: true, composed: true }));
  }

  private setOpenState(next: boolean, reflectAttr = true): void {
    if (next && (this._disabled || this._inline)) return;
    if (this._open === next) return;
    this._open = next;
    if (reflectAttr) {
      if (next) {
        this.setAttribute('open', '');
      } else {
        this.removeAttribute('open');
      }
    }
    this.updateOpenUI();
    this.dispatchEvent(
      new CustomEvent<{ open: boolean }>(next ? 'open' : 'close', {
        detail: { open: next },
        bubbles: true,
        composed: true,
      })
    );
  }

  private supportsPopover(): boolean {
    return (
      typeof this.panelEl?.showPopover === 'function' &&
      typeof this.panelEl?.hidePopover === 'function'
    );
  }

  private hidePopoverIfOpen(): void {
    if (!this.panelEl || !this.supportsPopover() || !this.isInTopLayer) return;
    this.isInTopLayer = false;
    try {
      this.panelEl.hidePopover();
    } catch {
      // ignore if already closed
    }
  }

  private syncPopoverLayer(): void {
    if (!this.panelEl || !this.supportsPopover()) return;
    if (this._inline) {
      this.hidePopoverIfOpen();
      this.panelEl.removeAttribute('popover');
      return;
    }
    if (this.panelEl.getAttribute('popover') !== 'manual') {
      this.panelEl.setAttribute('popover', 'manual');
    }
    if (this._open && this.isConnected) {
      if (!this.isInTopLayer) {
        try {
          this.panelEl.showPopover();
          this.isInTopLayer = true;
        } catch {
          // ignore if already open or detached
        }
      }
    } else {
      this.hidePopoverIfOpen();
    }
  }

  private updateOpenUI(): void {
    if (this.triggerEl) {
      this.triggerEl.setAttribute('aria-expanded', String(this._open));
    }
    this.syncPopoverLayer();
    if (this._open && !this._inline) {
      this.updatePosition();
    }
  }

  private updatePosition(): void {
    if (!this.triggerEl || !this.panelEl || this._inline) return;
    const rect = this.triggerEl.getBoundingClientRect();
    const panelRect = this.panelEl.getBoundingClientRect();
    const panelW = panelRect.width || 220;
    const panelH = panelRect.height || 280;
    const gap = 6;
    const margin = 8;

    let top = rect.bottom + gap;
    if (top + panelH > window.innerHeight - margin && rect.top - panelH - gap >= margin) {
      top = rect.top - panelH - gap;
    }
    top = Math.max(margin, top);

    const maxLeft = Math.max(margin, window.innerWidth - panelW - margin);
    const left = Math.min(maxLeft, Math.max(margin, rect.left));

    this.panelEl.style.top = `${Math.round(top)}px`;
    this.panelEl.style.left = `${Math.round(left)}px`;
  }

  private handleDocumentPointerDown = (e: PointerEvent): void => {
    if (!this._open || this._inline) return;
    if (!e.composedPath().includes(this)) {
      this.setOpenState(false);
    }
  };

  private handleDocumentKeyDown = (e: KeyboardEvent): void => {
    if (!this._open || this._inline) return;
    if (e.key === 'Escape') {
      e.stopPropagation();
      this.setOpenState(false);
      this.triggerEl?.focus();
    }
  };

  private handleViewportChange = (): void => {
    if (this._open && !this._inline) {
      this.updatePosition();
    }
  };

  private bindDocumentListeners(): void {
    if (this.isDocumentListenersBound) return;
    document.addEventListener('pointerdown', this.handleDocumentPointerDown);
    document.addEventListener('keydown', this.handleDocumentKeyDown);
    window.addEventListener('resize', this.handleViewportChange);
    window.addEventListener('scroll', this.handleViewportChange, true);
    this.isDocumentListenersBound = true;
  }

  private unbindDocumentListeners(): void {
    if (!this.isDocumentListenersBound) return;
    document.removeEventListener('pointerdown', this.handleDocumentPointerDown);
    document.removeEventListener('keydown', this.handleDocumentKeyDown);
    window.removeEventListener('resize', this.handleViewportChange);
    window.removeEventListener('scroll', this.handleViewportChange, true);
    this.isDocumentListenersBound = false;
  }

  private hsvToRgb(h: number, s: number, v: number): [number, number, number] {
    const i = Math.floor(h * 6);
    const f = h * 6 - i;
    const p = v * (1 - s);
    const q = v * (1 - f * s);
    const t = v * (1 - (1 - f) * s);
    let r = 0, g = 0, b = 0;
    switch (i % 6) {
      case 0: r = v; g = t; b = p; break;
      case 1: r = q; g = v; b = p; break;
      case 2: r = p; g = v; b = t; break;
      case 3: r = p; g = q; b = v; break;
      case 4: r = t; g = p; b = v; break;
      case 5: r = v; g = p; b = q; break;
    }
    return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
  }

  private rgbToHsv(r: number, g: number, b: number): [number, number, number] {
    r /= 255;
    g /= 255;
    b /= 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const d = max - min;
    let h = 0;
    const s = max === 0 ? 0 : d / max;
    const v = max;
    if (max !== min) {
      switch (max) {
        case r: h = (g - b) / d + (g < b ? 6 : 0); break;
        case g: h = (b - r) / d + 2; break;
        case b: h = (r - g) / d + 4; break;
      }
      h /= 6;
    }
    return [h, s, v];
  }
}

