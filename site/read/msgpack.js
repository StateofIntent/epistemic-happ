// A minimal msgpack decoder, for exactly the shapes a Holochain app entry uses.
//
// WHY NOT @msgpack/msgpack FROM A CDN. The page must work with nothing
// installed and nothing fetched from a third party -- a CDN script is another
// observer in the read path, which is the property this whole surface is
// careful about. The app's entries use a small subset of the format, so the
// subset is implemented here and anything outside it THROWS rather than
// guessing. A decoder that silently mis-reads an unknown type would corrupt a
// claim's text, which is worse than refusing to render it.
export function decode(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let i = 0;

  const str = (n) => {
    const s = new TextDecoder().decode(bytes.subarray(i, i + n));
    i += n;
    return s;
  };

  function next() {
    const b = view.getUint8(i); i += 1;

    if (b <= 0x7f) return b;                       // positive fixint
    if (b >= 0xe0) return b - 256;                 // negative fixint
    if (b >= 0x80 && b <= 0x8f) return map(b & 0x0f);
    if (b >= 0x90 && b <= 0x9f) return arr(b & 0x0f);
    if (b >= 0xa0 && b <= 0xbf) return str(b & 0x1f);

    switch (b) {
      case 0xc0: return null;
      case 0xc2: return false;
      case 0xc3: return true;
      case 0xc4: { const n = view.getUint8(i); i += 1; return bin(n); }
      case 0xc5: { const n = view.getUint16(i); i += 2; return bin(n); }
      case 0xc6: { const n = view.getUint32(i); i += 4; return bin(n); }
      case 0xcc: { const v = view.getUint8(i); i += 1; return v; }
      case 0xcd: { const v = view.getUint16(i); i += 2; return v; }
      case 0xce: { const v = view.getUint32(i); i += 4; return v; }
      case 0xcf: { const v = view.getBigUint64(i); i += 8; return Number(v); }
      case 0xd0: { const v = view.getInt8(i); i += 1; return v; }
      case 0xd1: { const v = view.getInt16(i); i += 2; return v; }
      case 0xd2: { const v = view.getInt32(i); i += 4; return v; }
      case 0xd3: { const v = view.getBigInt64(i); i += 8; return Number(v); }
      case 0xca: { const v = view.getFloat32(i); i += 4; return v; }
      case 0xcb: { const v = view.getFloat64(i); i += 8; return v; }
      case 0xd9: { const n = view.getUint8(i); i += 1; return str(n); }
      case 0xda: { const n = view.getUint16(i); i += 2; return str(n); }
      case 0xdb: { const n = view.getUint32(i); i += 4; return str(n); }
      case 0xdc: { const n = view.getUint16(i); i += 2; return arr(n); }
      case 0xdd: { const n = view.getUint32(i); i += 4; return arr(n); }
      case 0xde: { const n = view.getUint16(i); i += 2; return map(n); }
      case 0xdf: { const n = view.getUint32(i); i += 4; return map(n); }
      default:
        throw new Error('msgpack: unsupported type 0x' + b.toString(16));
    }
  }

  function bin(n) { const out = bytes.subarray(i, i + n); i += n; return out; }
  function arr(n) { const out = []; for (let k = 0; k < n; k += 1) out.push(next()); return out; }
  function map(n) {
    const out = {};
    for (let k = 0; k < n; k += 1) { const key = next(); out[key] = next(); }
    return out;
  }

  return next();
}
