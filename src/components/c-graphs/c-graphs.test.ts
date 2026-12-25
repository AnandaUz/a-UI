import { describe, it, expect, beforeEach } from "vitest";
import "./index.ts";
import {
  CGraphs,
  GraphData,
  COMPONENT_TAG,
  loess,
  calculateTangent,
  type TGraphPoint,
} from "./index.ts";

const DAY_IN_MS = 1000 * 60 * 60 * 24;

function makePoints(values: number[], startDate = Date.UTC(2026, 0, 1)): TGraphPoint[] {
  return values.map((value, i) => ({
    value,
    date: startDate + i * DAY_IN_MS,
    title: `Day ${i + 1}: ${value}`,
  }));
}

describe("c-graphs math", () => {
  it("loess returns empty array for empty input", () => {
    expect(loess([])).toEqual([]);
  });

  it("loess preserves single point and linear trend exactly", () => {
    const single = makePoints([42]);
    expect(loess(single, 5)).toEqual(single);

    const linear = makePoints([0, 2, 4, 6, 8, 10]);
    const smoothed = loess(linear, 4);
    expect(smoothed.length).toBe(linear.length);
    smoothed.forEach((p, i) => {
      expect(p.value).toBeCloseTo(linear[i]!.value, 6);
      expect(p.date).toBe(linear[i]!.date);
      expect(p.title).toBe(linear[i]!.title);
    });
  });

  it("loess smooths out a spike in a series", () => {
    const noisy = makePoints([10, 10, 10, 50, 10, 10, 10]);
    const smoothed = loess(noisy, 5);
    expect(smoothed[3]!.value).toBeLessThan(50);
    expect(smoothed[3]!.value).toBeGreaterThan(10);
  });

  it("calculateTangent returns null for fewer than 3 points", () => {
    expect(
      calculateTangent({
        points: makePoints([1, 2]),
        pointIndex: 1,
        scale: { forDay: 20, forValue: 1 },
        maxValue: 10,
        topPadding: 20,
      }),
    ).toBeNull();
  });

  it("calculateTangent computes central difference derivative and line", () => {
    const pts = makePoints([0, 5, 10, 15]);
    const res = calculateTangent({
      points: pts,
      pointIndex: 1,
      scale: { forDay: 20, forValue: 2 },
      maxValue: 20,
      topPadding: 10,
      length: 100,
    });
    expect(res).not.toBeNull();
    expect(res!.dValPerDay).toBeCloseTo(5, 6);
    expect(res!.point.x).toBeCloseTo(30, 6);
    expect(res!.point.y).toBeCloseTo(40, 6);
  });
});

describe("c-graphs component", () => {
  let el: CGraphs;

  beforeEach(() => {
    document.body.innerHTML = "";
    el = document.createElement(COMPONENT_TAG) as CGraphs;
  });

  it("registers custom element and renders shadow DOM structure", () => {
    expect(customElements.get(COMPONENT_TAG)).toBe(CGraphs);
    document.body.appendChild(el);
    el.title = "Test Chart";

    expect(el.shadowRoot).not.toBeNull();
    expect(el.shadowRoot?.querySelector(".title")?.textContent).toBe("Test Chart");
    expect(el.shadowRoot?.querySelector(".desk")).not.toBeNull();
    expect(el.shadowRoot?.querySelector("svg.chart-svg")).not.toBeNull();
    expect(el.shadowRoot?.querySelector("svg.axis-x-svg")).not.toBeNull();
    expect(el.shadowRoot?.querySelector("svg.axis-y-svg")).not.toBeNull();
  });

  it("renders series paths, points, and tangent line", () => {
    document.body.appendChild(el);
    const series = new GraphData({ color: "#123456", strokeWidth: 2, pointRadius: 3 });
    series.setPointsArray(makePoints([5, 10, 15, 12]));

    el.setData([series]);

    const paths = el.shadowRoot?.querySelectorAll("svg.chart-svg path");
    expect(paths?.length).toBeGreaterThanOrEqual(1);
    const points = el.shadowRoot?.querySelectorAll("svg.chart-svg circle.chart-point");
    expect(points?.length).toBe(4);
    const dots = el.shadowRoot?.querySelectorAll("svg.chart-svg circle.chart-point-dot");
    expect(dots?.length).toBe(4);
    expect(dots?.[0]?.getAttribute("r")).toBe("3");
    expect(dots?.[0]?.getAttribute("fill")).toBe("#123456");
    expect(points?.[0]?.getAttribute("fill")).toBe("transparent");

    const tangent = el.drawTangent(0, 1);
    expect(tangent).not.toBeNull();
    expect(tangent!.dValPerDay).toBeCloseTo(5, 6);
    expect(el.shadowRoot?.querySelector("#tangent-line")).not.toBeNull();
  });

  it("shows optional clickable legend and toggles series visibility", () => {
    document.body.appendChild(el);
    const s1 = new GraphData({ name: "Факт", color: "#ff8181ff", pointRadius: 2 });
    s1.setPointsArray(makePoints([5, 10, 15]));
    const s2 = new GraphData({ name: "План", color: "#3b82f6", pointRadius: 0 });
    s2.setPointsArray(makePoints([6, 9, 12]));
    const s3 = new GraphData({ name: "Тренд", color: "#2b8a3e", pointRadius: 0 });
    s3.setPointsArray(loess(makePoints([5, 10, 15]), 3));

    el.setData([s1, s2, s3]);

    const legend = el.shadowRoot?.querySelector<HTMLElement>(".legend");
    expect(legend?.hidden).toBe(true);

    el.showLegend = true;
    expect(legend?.hidden).toBe(false);
    expect(el.hasAttribute("show-legend")).toBe(true);

    const buttons = el.shadowRoot?.querySelectorAll<HTMLButtonElement>(".legend-item");
    expect(buttons?.length).toBe(3);
    expect(buttons?.[0]?.textContent).toBe("Факт");
    expect(buttons?.[1]?.textContent).toBe("План");
    expect(buttons?.[2]?.textContent).toBe("Тренд");

    let paths = el.shadowRoot?.querySelectorAll("svg.chart-svg path");
    expect(paths?.length).toBe(3);

    const details: Array<{ index: number; name?: string; visible: boolean }> = [];
    el.addEventListener("series-toggle", (e) => {
      details.push(
        (e as CustomEvent<{ index: number; name?: string; visible: boolean }>).detail,
      );
    });

    buttons?.[1]?.click();
    paths = el.shadowRoot?.querySelectorAll("svg.chart-svg path");
    expect(paths?.length).toBe(2);
    expect(details[0]).toEqual({ index: 1, name: "План", visible: false });

    const updatedButtons = el.shadowRoot?.querySelectorAll<HTMLButtonElement>(".legend-item");
    expect(updatedButtons?.[1]?.getAttribute("data-hidden")).toBe("true");
    updatedButtons?.[1]?.click();
    paths = el.shadowRoot?.querySelectorAll("svg.chart-svg path");
    expect(paths?.length).toBe(3);
    expect(details[1]).toEqual({ index: 1, name: "План", visible: true });
  });
});
