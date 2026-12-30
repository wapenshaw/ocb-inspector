// Draws field.png, the picture at the top of the page: one square for each setting in a
// profile, coloured by how close it is to one that is not at its default. It keeps no names or values.
//   ocbi profile analyze --profile <file> --bios <image> --json > report.json
//   node art/field.mjs report.json && ffmpeg -i field.png -c:v libwebp -lossless 1 src/field.webp
import { readFileSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const COLUMNS = 86, CELL = 20, GAP = 3, REACH = 2.6;
const HEAT = [[0x17, 0x15, 0x3a], [0x2c, 0x2a, 0x6b], [0x5b, 0x37, 0x90], [0xb4, 0x30, 0x7a], [0xf0, 0x6a, 0x2e]];
const HOT = [0xff, 0xd9, 0x8a], PAPER = [0x0b, 0x0a, 0x1c];

const order = (a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++) if ((a[i] ?? -1) !== (b[i] ?? -1)) return (a[i] ?? -1) - (b[i] ?? -1); return 0; };
const settings = JSON.parse(readFileSync(process.argv[2], "utf8")).payload.fields
  .filter((field) => field.state === "decoded").sort((a, b) => order(a.menu_order, b.menu_order));
const rows = Math.ceil(settings.length / COLUMNS);
const place = (i) => [i % COLUMNS, Math.floor(i / COLUMNS)];
const hot = settings.flatMap((field, i) => (field.differs_from_default ? [i] : []));
const spots = hot.map(place);

const colour = settings.map((field, i) => {
  if (field.differs_from_default) return HOT;
  const [x, y] = place(i);
  const heat = 1 - spots.reduce((cold, [u, v]) => cold * (1 - 0.8 * Math.exp(-((x - u) ** 2 + (y - v) ** 2) / (2 * REACH ** 2))), 1);
  const at = Math.min(heat, 0.999) * (HEAT.length - 1), k = Math.floor(at);
  return HEAT[k].map((c, j) => Math.round(c + (HEAT[k + 1][j] - c) * (at - k)));
});

const width = COLUMNS * CELL, height = rows * CELL, raw = Buffer.alloc((width * 3 + 1) * height);
for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
  const inside = x % CELL >= GAP / 2 && x % CELL < CELL - GAP / 2 && y % CELL >= GAP / 2 && y % CELL < CELL - GAP / 2;
  const rgb = (inside && colour[Math.floor(y / CELL) * COLUMNS + Math.floor(x / CELL)]) || PAPER;
  raw.set(rgb, y * (width * 3 + 1) + 1 + x * 3);
}
const crc = (buffer) => { let c = ~0; for (const byte of buffer) { c ^= byte; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; } return ~c >>> 0; };
const chunk = (type, data) => { const body = Buffer.concat([Buffer.from(type), data]), out = Buffer.alloc(body.length + 8); out.writeUInt32BE(data.length); body.copy(out, 4); out.writeUInt32BE(crc(body), body.length + 4); return out; };
const head = Buffer.alloc(13); head.writeUInt32BE(width); head.writeUInt32BE(height, 4); head.set([8, 2], 8);
writeFileSync("field.png", Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]));

console.log(`${settings.length} settings in ${COLUMNS} × ${rows}, ${hot.length} not at default`);
for (const i of hot) if (settings[i].menu_path[0] === "Overclocking") console.log(settings[i].label, "at", place(i).join(","));
