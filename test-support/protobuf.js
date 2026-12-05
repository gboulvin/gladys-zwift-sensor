// Minimal protobuf encoder (varint fields) to build PlayerState fixtures.
export function encodeFields(fields) {
  const out = [];
  for (const [field, value] of Object.entries(fields)) {
    out.push((Number(field) << 3) | 0);
    let v = BigInt(value);
    if (v < 0n) v += 1n << 64n;
    while (v > 0x7fn) {
      out.push(Number(v & 0x7fn) | 0x80);
      v >>= 7n;
    }
    out.push(Number(v));
  }
  return Uint8Array.from(out);
}
