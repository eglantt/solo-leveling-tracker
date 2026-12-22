// Распаковать tech/model.js (self.SL_BODY, формат SLTB) в читаемый JSON: кости, система кистей, сетки и точки.
// node dump_model.js <путь к model.js> <выход.json>
const fs = require('fs'), path = require('path');
global.self = {}; require(path.resolve(process.argv[2]));
const b = Buffer.from(self.SL_BODY, 'base64'), hl = b.readUInt32LE(4), H = JSON.parse(b.slice(8, 8 + hl).toString()), base = 8 + hl;
const T = { Int16Array, Uint16Array, Uint8Array };
const arr = k => { const [t, o, n] = H.arrays[k]; const C = T[t]; return Array.from(new C(b.buffer.slice(b.byteOffset + base + o, b.byteOffset + base + o + n * C.BYTES_PER_ELEMENT))); };
const out = { bones: H.bones, hands: H.hands };
for (const m of ['hi', 'mitB']) out[m] = { pos: arr(m + '.pos').map(v => v / 1e4), idx: arr(m + '.idx'), si: arr(m + '.si'), sw: arr(m + '.sw') };
for (const m of ['pt', 'ptB']) out[m] = { pos: arr(m + '.pos').map(v => v / 1e4), si: arr(m + '.si'), sw: arr(m + '.sw') };
fs.writeFileSync(process.argv[3], JSON.stringify(out));
