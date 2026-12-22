import { describe, it, expect, beforeAll, beforeEach, vi } from "vitest";
import "./index.ts";
import type { CColorPicker, IColorDetail } from "./c-color-picker.ts";

describe("c-color-picker", () => {
  let el: CColorPicker;

  beforeAll(() => {
    const mockCtx = {
      createImageData: (w: number, h: number) => ({
        data: new Uint8ClampedArray(w * h * 4),
        width: w,
        height: h,
      }),
      putImageData: vi.fn(),
      createLinearGradient: () => ({
        addColorStop: vi.fn(),
      }),
      fillStyle: "",
      fillRect: vi.fn(),
    } as unknown as CanvasRenderingContext2D;

    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => mockCtx);
  });

  beforeEach(() => {
    document.body.innerHTML = "";
    el = document.createElement("c-color-picker") as CColorPicker;
    document.body.appendChild(el);
  });

  it("parses 3-char, 6-char, and 8-char hex via setFromHex and ignores invalid hex", () => {
    el.setFromHex("#ff0000");
    expect(el.value).toBe("#FF0000FF");
    expect(el.color.r).toBe(255);
    expect(el.color.g).toBe(0);
    expect(el.color.b).toBe(0);
    expect(el.color.a).toBe(1);

    el.setFromHex("#0f0");
    expect(el.value).toBe("#00FF00FF");

    el.setFromHex("#11223380");
    expect(el.value).toBe("#11223380");
    expect(el.color.a).toBeCloseTo(128 / 255, 3);

    el.setFromHex("not-a-hex");
    expect(el.value).toBe("#11223380");
  });

  it("dispatches input and change events when setFromHex is called with notify=true", () => {
    const inputListener = vi.fn();
    const changeListener = vi.fn();
    el.addEventListener("input", inputListener);
    el.addEventListener("change", changeListener);

    el.setFromHex("#336699CC", true);

    expect(inputListener).toHaveBeenCalledTimes(1);
    expect(changeListener).toHaveBeenCalledTimes(1);
    const detail = (changeListener.mock.calls[0][0] as CustomEvent<IColorDetail>).detail;
    expect(detail.hex).toBe("#336699CC");
    expect(detail.r).toBe(0x33);
    expect(detail.g).toBe(0x66);
    expect(detail.b).toBe(0x99);
    expect(detail.a).toBeCloseTo(0xcc / 255, 3);
  });

  it("exposes accessible slider roles and aria attributes on wheel and value slider", () => {
    const wheel = el.shadowRoot?.querySelector(".c-color-picker__wheel-container");
    const slider = el.shadowRoot?.querySelector(".c-color-picker__slider-container");

    expect(wheel?.getAttribute("role")).toBe("slider");
    expect(wheel?.getAttribute("tabindex")).toBe("0");
    expect(wheel?.getAttribute("aria-label")).toBe("Hue and Saturation");
    expect(wheel?.getAttribute("aria-valuemin")).toBe("0");
    expect(wheel?.getAttribute("aria-valuemax")).toBe("1");

    expect(slider?.getAttribute("role")).toBe("slider");
    expect(slider?.getAttribute("tabindex")).toBe("0");
    expect(slider?.getAttribute("aria-label")).toBe("Value");
    expect(slider?.getAttribute("aria-valuemin")).toBe("0");
    expect(slider?.getAttribute("aria-valuemax")).toBe("1");
    expect(slider?.getAttribute("aria-valuenow")).toBe("0.906");

    el.setFromHex("#000000");
    expect(slider?.getAttribute("aria-valuenow")).toBe("0.000");
  });

  it("opens and closes as a popup on trigger click, outside pointerdown, and Escape", () => {
    const trigger = el.shadowRoot?.querySelector(".c-color-picker__trigger") as HTMLButtonElement;
    const openSpy = vi.fn();
    const closeSpy = vi.fn();
    el.addEventListener("open", openSpy);
    el.addEventListener("close", closeSpy);

    expect(el.open).toBe(false);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");

    trigger.click();
    expect(el.open).toBe(true);
    expect(el.hasAttribute("open")).toBe(true);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(openSpy).toHaveBeenCalledTimes(1);

    document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    expect(el.open).toBe(false);
    expect(closeSpy).toHaveBeenCalledTimes(1);

    el.show();
    expect(el.open).toBe(true);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(el.open).toBe(false);
    expect(closeSpy).toHaveBeenCalledTimes(2);
  });

  it("updates swatch cell color and --c-color-picker-color CSS variable live on color changes", () => {
    const swatchColor = el.shadowRoot?.querySelector(".c-color-picker__swatch-color") as HTMLElement;

    el.setFromHex("#123456", true);
    expect(el.style.getPropertyValue("--c-color-picker-color")).toBe("#123456FF");
    expect(swatchColor.style.backgroundColor).not.toBe("");

    el.color = { h: 0.5, s: 1, v: 1 };
    expect(el.style.getPropertyValue("--c-color-picker-color")).toBe("#00FFFFFF");
  });

  it("does not open as popup when inline attribute is set", () => {
    el.inline = true;
    el.show();
    expect(el.open).toBe(false);
    expect(el.hasAttribute("inline")).toBe(true);
  });

  it("открывает панель через Top Layer (popover='manual'), чтобы не смещаться внутри transformed-предка", () => {
    const panel = el.shadowRoot?.querySelector(".c-color-picker") as HTMLElement;
    const callOrder: string[] = [];

    Object.defineProperty(panel, "showPopover", {
      configurable: true,
      value: vi.fn(() => callOrder.push("showPopover")),
    });
    Object.defineProperty(panel, "hidePopover", {
      configurable: true,
      value: vi.fn(() => callOrder.push("hidePopover")),
    });
    vi.spyOn(panel, "getBoundingClientRect").mockImplementation(() => {
      callOrder.push("panelRect");
      return new DOMRect(0, 0, 220, 280);
    });

    el.show();
    expect(panel.getAttribute("popover")).toBe("manual");
    expect(panel.showPopover).toHaveBeenCalledTimes(1);
    expect(callOrder.indexOf("showPopover")).toBeLessThan(callOrder.indexOf("panelRect"));

    el.hide();
    expect(panel.hidePopover).toHaveBeenCalledTimes(1);

    el.inline = true;
    expect(panel.hasAttribute("popover")).toBe(false);
  });
});
