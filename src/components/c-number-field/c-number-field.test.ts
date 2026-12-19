import { describe, it, expect, beforeEach, vi } from "vitest";
import "./index.ts";
import type {
  CNumberField,
  NumberFieldChangeEventDetail,
  NumberFieldInputEventDetail,
} from "./c-number-field.ts";

describe("c-number-field", () => {
  let el: CNumberField;

  beforeEach(() => {
    document.body.innerHTML = "";
    el = document.createElement("c-number-field") as CNumberField;
    el.setAttribute("min", "-10");
    el.setAttribute("max", "10");
    el.setAttribute("step", "0.5");
    el.setAttribute("precision", "2");
    el.setAttribute("value", "1.25");
    document.body.appendChild(el);
  });

  it("initializes with attributes and respects precision", () => {
    expect(el.value).toBe(1.25);
    expect(el.precision).toBe(2);
    const valueEl = el.shadowRoot?.querySelector(".field-value");
    expect(valueEl?.textContent).toBe("1.25");
  });

  it("clamps value to min and max and rounds to precision", () => {
    el.value = 99;
    expect(el.value).toBe(10);

    el.value = -99;
    expect(el.value).toBe(-10);

    el.value = 1.23456;
    expect(el.value).toBe(1.23);
  });

  it("steps via keyboard and dispatches input and change events", () => {
    const inputListener = vi.fn();
    const changeListener = vi.fn();
    el.addEventListener("input", inputListener);
    el.addEventListener("change", changeListener);

    const fieldEl = el.shadowRoot?.querySelector<HTMLElement>(".field");
    expect(fieldEl).not.toBeNull();

    fieldEl?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    expect(el.value).toBe(1.75);
    expect(inputListener).toHaveBeenCalledTimes(1);
    expect((inputListener.mock.calls[0][0] as CustomEvent<NumberFieldInputEventDetail>).detail).toEqual({
      value: 1.75,
    });
    expect(changeListener).toHaveBeenCalledTimes(1);
    expect((changeListener.mock.calls[0][0] as CustomEvent<NumberFieldChangeEventDetail>).detail).toEqual({
      value: 1.75,
      oldValue: 1.25,
    });

    fieldEl?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    expect(el.value).toBe(1.25);
    expect(changeListener).toHaveBeenCalledTimes(2);
  });
});
