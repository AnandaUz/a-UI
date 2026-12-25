import { CGraphs, GraphData } from "./c-graphs.ts";

export const COMPONENT_TAG = "c-graphs";

if (!customElements.get(COMPONENT_TAG)) {
  customElements.define(COMPONENT_TAG, CGraphs);
}

export { CGraphs, GraphData };
export type * from "./types.ts";
export * from "./math.ts";
