// The grader mounts exactly one LF-delimited input per process.
const fs = process.getBuiltinModule('node:fs');
const inputDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const file = fs.readdirSync(inputDir).find(name => name.endsWith('.in'));
if (!file) throw new Error('Expected one .in file in the input directory');
const bytes = fs.readFileSync(inputDir + '/' + file);
const output = fs.openSync(outputDir + '/' + file.slice(0, -3) + '.out', 'w');

// Appending a letter multiplies the residue by 100, equivalent to 3 mod 97.
// Space is the identity. Pack value, multiplier and length into one table.
const value = new Uint32Array(256);
value[32] = 1 << 8;
for (let d = 0; d < 10; ++d) value[48 + d] = (1 << 16) | (10 << 8) | d;
for (let d = 0; d < 26; ++d) {
  value[65 + d] = value[97 + d] = (1 << 16) | (3 << 8) | (d + 10);
}

// A pair acts on a residue as r -> scale*r + offset (mod 97).
// Encode the two-byte action for all allowed pairs, including double spaces.
const pair = new Uint32Array(65536);
for (let a = 32; a <= 122; ++a) {
  const x = value[a];
  if (!x) continue;
  for (let b = 32; b <= 122; ++b) {
    const y = value[b];
    if (!y) continue;
    const factor = (y >>> 8) & 255;
    const scale = (((x >>> 8) & 255) * factor) % 97;
    const offset = ((x & 255) * factor + (y & 255)) % 97;
    pair[a | (b << 8)] = ((x + y) & 0xff0000) | (scale << 8) | offset;
  }
}

function validate(src, fd) {
  const dst = Buffer.allocUnsafe(256 * 1024);
  const words = new DataView(src.buffer, src.byteOffset, src.length);
  let out = 0;
  const end = src.length;
  let i = 0;
  while (i < end) {
    let first = 88, second = 88, valid = false;
    // Preserve the country code even when the rest of the line is malformed.
    line: {
      while (src[i] === 32) ++i;
      const a = src[i] & 0xdf;
      if (((a - 65) >>> 0) >= 26) break line;
      ++i;
      while (src[i] === 32) ++i;
      const b = src[i] & 0xdf;
      if (((b - 65) >>> 0) >= 26) break line;
      first = a;
      second = b;
      ++i;
      while (src[i] === 32) ++i;
      const tens = src[i] - 48;
      if ((tens >>> 0) >= 10) break line;
      ++i;
      while (src[i] === 32) ++i;
      const ones = src[i] - 48;
      if ((ones >>> 0) >= 10) break line;
      ++i;

      let rem = 0, count = 0;
      // Two pairs per reduction. Even (96 * 96 + 96) * 96 + 96 fits in 20 bits.
      while (i + 1 < end) {
        const action = pair[words.getUint16(i, true)];
        if (!action) break;
        count += action >>> 16;
        rem = rem * ((action >>> 8) & 255) + (action & 255);
        i += 2;
        if (i + 1 >= end) break;
        const next = pair[words.getUint16(i, true)];
        if (!next) break;
        count += next >>> 16;
        rem = (rem * ((next >>> 8) & 255) + (next & 255)) % 97;
        i += 2;
      }
      // A pair can fail because its second byte is LF or invalid.
      const last = value[src[i]];
      if (last) {
        count += last >>> 16;
        rem = (rem * ((last >>> 8) & 255) + (last & 255)) % 97;
        ++i;
      }
      // Country and check digits encode exactly six decimal digits. 10^6 % 97 = 27.
      if (src[i] === 10 && count >= 11 && count <= 30) {
        const tail = (first - 55) * 10000 + (second - 55) * 100 + tens * 10 + ones;
        valid = (rem * 27 + tail) % 97 === 1;
      }
    }
    while (i < end && src[i] !== 10) ++i;
    ++i;
    // Both answers end with VALID and LF. Only the prefix differs.
    dst[out++] = first;
    dst[out++] = second;
    dst[out++] = 32;
    if (!valid) {
      dst[out++] = 73;
      dst[out++] = 78;
    }
    dst[out++] = 86;
    dst[out++] = 65;
    dst[out++] = 76;
    dst[out++] = 73;
    dst[out++] = 68;
    dst[out++] = 10;
    if (out > dst.length - 11) {
      fs.writeFileSync(fd, dst.subarray(0, out));
      out = 0;
    }
  }
  if (out) fs.writeFileSync(fd, dst.subarray(0, out));
}

try {
  validate(bytes, output);
} finally {
  fs.closeSync(output);
}
