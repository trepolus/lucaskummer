import { sortStrokes, type View } from "./strokeSort.ts";

export type SortRequest =
  | { readonly kind: "strokes"; readonly home: Float32Array; readonly bed: Float32Array }
  | { readonly kind: "view"; readonly view: View };

let strokes: { home: Float32Array; bed: Float32Array } | undefined;

self.addEventListener("message", ({ data }: MessageEvent<SortRequest>) => {
  switch (data.kind) {
    case "strokes":
      strokes = data;
      return;
    case "view": {
      if (!strokes) return;
      const order = sortStrokes(strokes.home, strokes.bed, data.view);
      self.postMessage(order, { transfer: [order.buffer] });
    }
  }
});
