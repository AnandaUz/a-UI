import { describe, it, expect, beforeEach, vi } from "vitest";
import "./index.ts";
import type {
  CButtonGroup,
  ButtonGroupChangeEventDetail,
} from "./c-button-group.ts";

describe("c-button-group", () => {
  let el: CButtonGroup;

  beforeEach(() => {
    document.body.innerHTML = "";
    el = document.createElement("c-button-group") as CButtonGroup;
  });

  it("renders options from light DOM children and selects initial value", () => {
    el.setAttribute("value", "factor");
    el.innerHTML = `
      <button value="factor">Factor</button>
      <button value="length">Length</button>
    `;
    document.body.appendChild(el);

    const buttons = el.shadowRoot?.querySelectorAll<HTMLButtonElement>(".group-btn");
    expect(buttons?.length).toBe(2);
    expect(buttons?.[0]?.textContent).toBe("Factor");
    expect(buttons?.[0]?.hasAttribute("data-active")).toBe(true);
    expect(buttons?.[0]?.getAttribute("aria-checked")).toBe("true");
    expect(buttons?.[1]?.textContent).toBe("Length");
    expect(buttons?.[1]?.hasAttribute("data-active")).toBe(false);
    expect(buttons?.[1]?.getAttribute("aria-checked")).toBe("false");
  });

  it("renders options from programmatic property and JSON attribute", () => {
    document.body.appendChild(el);
    el.options = ["Factor", { value: "length", label: "Length" }];
    el.value = "length";

    let buttons = el.shadowRoot?.querySelectorAll<HTMLButtonElement>(".group-btn");
    expect(buttons?.length).toBe(2);
    expect(buttons?.[0]?.dataset.value).toBe("Factor");
    expect(buttons?.[1]?.dataset.value).toBe("length");
    expect(buttons?.[1]?.hasAttribute("data-active")).toBe(true);

    el.setAttribute(
      "options",
      JSON.stringify([
        { value: "a", label: "Alpha" },
        { value: "b", label: "Beta" },
        { value: "c", label: "Gamma" },
      ]),
    );
    buttons = el.shadowRoot?.querySelectorAll<HTMLButtonElement>(".group-btn");
    expect(buttons?.length).toBe(3);
    expect(buttons?.[0]?.textContent).toBe("Alpha");
    expect(buttons?.[2]?.textContent).toBe("Gamma");
  });

  it("switches active option on click in single mode and dispatches change", () => {
    el.options = [
      { value: "factor", label: "Factor" },
      { value: "length", label: "Length" },
    ];
    el.value = "factor";
    document.body.appendChild(el);

    const changeListener = vi.fn();
    el.addEventListener("change", changeListener);

    const buttons = el.shadowRoot?.querySelectorAll<HTMLButtonElement>(".group-btn");
    buttons?.[1]?.click();

    expect(el.value).toBe("length");
    expect(el.values).toEqual(["length"]);
    expect(el.getAttribute("value")).toBe("length");
    expect(changeListener).toHaveBeenCalledTimes(1);
    expect((changeListener.mock.calls[0][0] as CustomEvent<ButtonGroupChangeEventDetail>).detail).toEqual({
      value: "length",
      values: ["length"],
      oldValue: "factor",
      oldValues: ["factor"],
    });

    // Clicking already active button in single mode does not emit change
    buttons?.[1]?.click();
    expect(changeListener).toHaveBeenCalledTimes(1);
  });

  it("supports multiple selection mode", () => {
    el.setAttribute("multiple", "");
    el.setAttribute("value", "bold,italic");
    el.options = [
      { value: "bold", label: "B" },
      { value: "italic", label: "I" },
      { value: "underline", label: "U" },
    ];
    document.body.appendChild(el);

    expect(el.multiple).toBe(true);
    expect(el.values).toEqual(["bold", "italic"]);

    const changeListener = vi.fn();
    el.addEventListener("change", changeListener);

    const buttons = el.shadowRoot?.querySelectorAll<HTMLButtonElement>(".group-btn");
    expect(buttons?.[0]?.getAttribute("aria-pressed")).toBe("true");
    expect(buttons?.[1]?.getAttribute("aria-pressed")).toBe("true");
    expect(buttons?.[2]?.getAttribute("aria-pressed")).toBe("false");

    // Toggle underline on
    buttons?.[2]?.click();
    expect(el.values).toEqual(["bold", "italic", "underline"]);
    expect(el.value).toBe("bold,italic,underline");
    expect(changeListener).toHaveBeenCalledTimes(1);

    // Toggle bold off
    buttons?.[0]?.click();
    expect(el.values).toEqual(["italic", "underline"]);
    expect(el.value).toBe("italic,underline");

    // Turning off multiple keeps only the first selected value
    el.multiple = false;
    expect(el.values).toEqual(["italic"]);
    expect(el.value).toBe("italic");
  });

  it("respects disabled state on group and individual options", () => {
    el.options = [
      { value: "a", label: "A" },
      { value: "b", label: "B", disabled: true },
    ];
    el.value = "a";
    document.body.appendChild(el);

    const changeListener = vi.fn();
    el.addEventListener("change", changeListener);

    const buttons = el.shadowRoot?.querySelectorAll<HTMLButtonElement>(".group-btn");
    expect(buttons?.[1]?.disabled).toBe(true);
    buttons?.[1]?.click();
    expect(el.value).toBe("a");
    expect(changeListener).not.toHaveBeenCalled();

    el.disabled = true;
    expect(buttons?.[0]?.disabled).toBe(true);
  });

  it("supports keyboard arrow navigation", () => {
    el.options = ["One", "Two", "Three"];
    document.body.appendChild(el);

    const buttons = el.shadowRoot?.querySelectorAll<HTMLButtonElement>(".group-btn");
    buttons?.[0]?.focus();
    expect(el.shadowRoot?.activeElement).toBe(buttons?.[0]);

    buttons?.[0]?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    expect(el.shadowRoot?.activeElement).toBe(buttons?.[1]);

    buttons?.[1]?.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
    expect(el.shadowRoot?.activeElement).toBe(buttons?.[2]);

    buttons?.[2]?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    expect(el.shadowRoot?.activeElement).toBe(buttons?.[0]);

    buttons?.[0]?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
    expect(el.shadowRoot?.activeElement).toBe(buttons?.[2]);
  });

  it("renders labels safely via textContent without HTML injection", () => {
    el.options = [{ value: "xss", label: "<img src=x onerror=alert(1)>" }];
    document.body.appendChild(el);

    const btn = el.shadowRoot?.querySelector<HTMLButtonElement>(".group-btn");
    expect(btn?.querySelector("img")).toBeNull();
    expect(btn?.textContent).toBe("<img src=x onerror=alert(1)>");
  });
});
