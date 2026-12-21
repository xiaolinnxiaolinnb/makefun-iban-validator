// Fastest Bulk IBAN Checksum Validator — make.fun mini bounty entry
// Single Buffer scan, normalized-byte table, packed mod-97 transition table,
// head-deferred rearrangement, prebuilt output records. No regex, no BigInt.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

// norm[b]: uppercase ASCII alnum byte, or 0 if not [A-Za-z0-9]
const norm = new Uint8Array(256);
for (let c = 48; c <= 57; c++) norm[c] = c;            // 0-9
for (let c = 65; c <= 90; c++) norm[c] = c;            // A-Z
for (let c = 97; c <= 122; c++) norm[c] = c - 32;      // a-z -> A-Z

// trans[(rem<<8)|byte] = new remainder after appending that IBAN char
const trans = new Uint8Array(97 * 256);
for (let rem = 0; rem < 97; rem++) {
  const base = rem << 8;
  for (let c = 48; c <= 57; c++) trans[base | c] = (rem * 10 + (c - 48)) % 97;
  for (let c = 65; c <= 90; c++) trans[base | c] = (rem * 100 + (c - 55)) % 97;
}

const VALID = Buffer.from(' VALID\n');
const INVALID = Buffer.from(' INVALID\n');
const buf = new Uint8Array(64); // normalized chars of current line (max needed 35)

function run(input) {
  // Output upper bound: 11 bytes/line ("XX INVALID\n"), lines <= bytes/2+1 worst case;
  // allocate generously, grow if needed.
  let out = Buffer.allocUnsafe(Math.max(1024, input.length + 64));
  let o = 0;
  const n = input.length;
  let i = 0;
  while (i < n) {
    // --- scan one line, normalize + validate shape ---
    let len = 0;          // normalized length (capped count, >34 = invalid)
    let ok = 1;
    let c0 = 0, c1 = 0, lead = 0; // first two non-space chars (uppercased letter or 0)
    let pos = 0;          // normalized position
    while (i < n) {
      const b = input[i++];
      if (b === 10) break;                 // \n
      if (b === 32 || b === 9 || b === 13) continue; // strip spaces/tabs/CR
      const c = norm[b];
      if (lead < 2) { const u = c >= 65 ? c : 0; if (lead === 0) c0 = u; else c1 = u; lead++; }
      if (c === 0) { ok = 0; pos++; continue; }
      // shape: [A-Z]{2}[0-9]{2}[A-Z0-9]+
      if (pos < 2) { if (c < 65) ok = 0; }
      else if (pos < 4) { if (c > 57) ok = 0; }
      if (len < 64) buf[len] = c;
      len++; pos++;
    }
    if (len === 0 && i >= n) break;        // trailing newline: no extra record
    if (len < 15 || len > 34) ok = 0;
    // CC prefix: first two normalized chars iff both ASCII letters, else XX
    const hasCC = c0 >= 65 && c1 >= 65;
    if (ok) {
      // mod-97 over rearranged string: chars[4..] then chars[0..3]
      let rem = 0;
      for (let k = 4; k < len; k++) rem = trans[(rem << 8) | buf[k]];
      rem = trans[(rem << 8) | buf[0]];
      rem = trans[(rem << 8) | buf[1]];
      rem = trans[(rem << 8) | buf[2]];
      rem = trans[(rem << 8) | buf[3]];
      if (rem !== 1) ok = 0;
    }
    if (o + 11 > out.length) { const bigger = Buffer.allocUnsafe(out.length * 2); out.copy(bigger); out = bigger; }
    out[o++] = hasCC ? c0 : 88;
    out[o++] = hasCC ? c1 : 88;
    const rec = ok ? VALID : INVALID;
    rec.copy(out, o); o += rec.length;
  }
  return out.subarray(0, o);
}

// Grader mode: /input/<id>.in -> /output/<id>.out ; fallback: stdin -> stdout
let files = null;
try { files = readdirSync('/input').filter(f => f.endsWith('.in')); } catch {}
if (files && files.length) {
  for (const f of files) {
    writeFileSync('/output/' + f.slice(0, -3) + '.out', run(readFileSync('/input/' + f)));
  }
} else {
  process.stdout.write(run(readFileSync(0)));
}
