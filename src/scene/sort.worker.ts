import { type Places, sortSplats, type View } from "./splatSort.ts";

export type SortRequest =
  | { readonly kind: "places"; readonly places: Places }
  | { readonly kind: "view"; readonly view: View };

export type Sorted = { readonly order: Float32Array; readonly milliseconds: number };

let places: Places | undefined;

self.addEventListener("message", ({ data }: MessageEvent<SortRequest>) => {
  switch (data.kind) {
    case "places":
      places = data.places;
      return;
    case "view": {
      if (!places) return;
      const start = performance.now();
      const order = sortSplats(places, data.view);
      const sorted: Sorted = { order, milliseconds: performance.now() - start };
      self.postMessage(sorted, { transfer: [order.buffer] });
    }
  }
});
