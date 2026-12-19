import { describe, it, expect, beforeEach, vi } from "vitest";
import "./index.ts";
import type {
  CStepper,
  StepperChangeEventDetail,
  StepperInputEventDetail,
} from "./c-stepper.ts";

describe("c-stepper", () => {
  let el: CStepper;

  beforeEach(() => {
    document.body.innerHTML = "";
    el = document.createElement("c-stepper") as CStepper;
    el.setAttribute("min", "0");
    el.setAttribute("max", "20");
    el.setAttribute("step", "2");
    el.setAttribute("value", "10");
    document.body.appendChild(el);
  });

  it("initializes with clamped value from attributes", () => {
    expect(el.value).toBe(10);
    expect(el.min).toBe(0);
    expect(el.max).toBe(20);
    expect(el.step).toBe(2);
  });

  it("clamps value to min and max", () => {
    el.value = 100;
    expect(el.value).toBe(20);

    el.value = -5;
    expect(el.value).toBe(0);
  });

  it("steps up and down via keyboard and dispatches input and change events", () => {
    const inputListener = vi.fn();
    const changeListener = vi.fn();
    el.addEventListener("input", inputListener);
    el.addEventListener("change", changeListener);

    const inputEl = el.shadowRoot?.querySelector<HTMLInputElement>(".stepper-value");
    expect(inputEl).not.toBeNull();

    inputEl?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    expect(el.value).toBe(12);
    expect(inputListener).toHaveBeenCalledTimes(1);
    expect((inputListener.mock.calls[0][0] as CustomEvent<StepperInputEventDetail>).detail).toEqual({
      value: 12,
    });
    expect(changeListener).toHaveBeenCalledTimes(1);
    expect((changeListener.mock.calls[0][0] as CustomEvent<StepperChangeEventDetail>).detail).toEqual({
      value: 12,
      oldValue: 10,
    });

    inputEl?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    expect(el.value).toBe(10);
    expect(changeListener).toHaveBeenCalledTimes(2);
    expect((changeListener.mock.calls[1][0] as CustomEvent<StepperChangeEventDetail>).detail).toEqual({
      value: 10,
      oldValue: 12,
    });
  });

  it("does not dispatch events when value does not change at boundary", () => {
    el.value = 20;
    const inputListener = vi.fn();
    const changeListener = vi.fn();
    el.addEventListener("input", inputListener);
    el.addEventListener("change", changeListener);

    const inputEl = el.shadowRoot?.querySelector<HTMLInputElement>(".stepper-value");
    inputEl?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));

    expect(el.value).toBe(20);
    expect(inputListener).not.toHaveBeenCalled();
    expect(changeListener).not.toHaveBeenCalled();
  });
});
