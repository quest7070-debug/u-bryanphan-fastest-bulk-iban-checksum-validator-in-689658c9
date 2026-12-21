// Ninety-Seven, Deferred: one pass over the raw bytes. Spaces vanish,
// a-z fold up, and the mod-97 remainder is only reduced when it grows
// past 8*10^13 (still exact below 2^53 after one more step), so most
// characters cost a multiply and an add. The first
// four characters are held aside and appended at the end of the line,
// which is exactly the IBAN rearrangement, without moving any bytes.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const file = readdirSync(inDir).find((f) => f.endsWith('.in'));
const buf = readFileSync(inDir + '/' + file);
const n = buf.length;

let out = Buffer.allocUnsafe(Math.max(1024, n));
let o = 0;

// Per-line state.
let count = 0;      // non-space characters seen
let bad = 0;        // pattern broken
let leadBad = 0;    // one of the first two characters is not A-Z
let cc0 = 88, cc1 = 88; // 'X','X' until two leading letters prove otherwise
let v0 = 0, v1 = 0, d2 = 0, d3 = 0; // held first four values
let rem = 0;        // running value of characters from position 4 on

function finishLine() {
  if (o + 11 > out.length) {
    const bigger = Buffer.allocUnsafe(out.length * 2 + 1024);
    out.copy(bigger, 0, 0, o);
    out = bigger;
  }
  if (count < 2) { cc0 = 88; cc1 = 88; }
  out[o++] = cc0;
  out[o++] = cc1;
  let valid = 0;
  if (!bad && count >= 15 && count <= 34) {
    let r = rem % 97;
    r = ((r * 100 + v0) * 100 + v1) * 100 + d2 * 10 + d3;
    valid = r % 97 === 1 ? 1 : 0;
  }
  if (valid) {
    out[o++] = 32; out[o++] = 86; out[o++] = 65; out[o++] = 76;
    out[o++] = 73; out[o++] = 68; out[o++] = 10;
  } else {
    out[o++] = 32; out[o++] = 73; out[o++] = 78; out[o++] = 86;
    out[o++] = 65; out[o++] = 76; out[o++] = 73; out[o++] = 68;
    out[o++] = 10;
  }
  count = 0; bad = 0; leadBad = 0; cc0 = 88; cc1 = 88; rem = 0;
}

for (let i = 0; i < n; i++) {
  let c = buf[i];
  if (c === 10) { finishLine(); continue; }
  if (c === 32) continue;
  if (c >= 97 && c <= 122) c -= 32;
  const pos = count++;
  if (pos < 2) {
    if (c >= 65 && c <= 90) {
      if (pos === 0) { cc0 = c; v0 = c - 55; }
      else if (!leadBad) { cc1 = c; v1 = c - 55; }
    } else {
      bad = 1;
      leadBad = 1;
      cc0 = 88; cc1 = 88;
    }
  } else if (pos < 4) {
    if (c >= 48 && c <= 57) {
      if (pos === 2) d2 = c - 48; else d3 = c - 48;
    } else bad = 1;
  } else if (c >= 48 && c <= 57) {
    rem = rem * 10 + (c - 48);
    if (rem > 8e13) rem %= 97;
  } else if (c >= 65 && c <= 90) {
    rem = rem * 100 + (c - 55);
    if (rem > 8e13) rem %= 97;
  } else {
    bad = 1;
  }
}
// Input lines all end with LF, so a trailing partial line should not
// occur; if it does, it still deserves its answer line.
if (n > 0 && buf[n - 1] !== 10) finishLine();

try {
  writeFileSync(outDir + '/' + file.slice(0, -3) + '.out', out.subarray(0, o));
} catch {
  mkdirSync(outDir, { recursive: true });
  writeFileSync(outDir + '/' + file.slice(0, -3) + '.out', out.subarray(0, o));
}
