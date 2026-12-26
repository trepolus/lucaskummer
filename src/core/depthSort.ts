const BUCKETS = 4096;

/** Indices of `depths` from smallest to largest, by counting sort: linear, and exact enough for blending. */
export const orderByDepth = (depths: Float32Array): Float32Array => {
  let low = Infinity;
  let high = -Infinity;
  for (const depth of depths) {
    if (depth < low) low = depth;
    if (depth > high) high = depth;
  }
  const scale = (BUCKETS - 1) / (high - low || 1);
  const starts = new Uint32Array(BUCKETS + 1);
  const keys = new Uint16Array(depths.length);
  for (let i = 0; i < depths.length; i++) {
    const key = Math.floor((depths[i]! - low) * scale);
    keys[i] = key;
    starts[key + 1]!++;
  }
  for (let bucket = 0; bucket < BUCKETS; bucket++) starts[bucket + 1]! += starts[bucket]!;
  const order = new Float32Array(depths.length);
  for (let i = 0; i < depths.length; i++) order[starts[keys[i]!]!++] = i;
  return order;
};
