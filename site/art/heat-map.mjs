// Draws the picture at the top of the page: one square for each setting in a profile, coloured by how
// close it is to one that is not at its default. It keeps no names or values, except the examples'.
import sharp from "sharp";

const COLUMNS = 86, CELL = 20, GAP = 3, REACH = 2.6;
const HEAT = [[0x17, 0x15, 0x3a], [0x2c, 0x2a, 0x6b], [0x5b, 0x37, 0x90], [0xb4, 0x30, 0x7a], [0xf0, 0x6a, 0x2e]];
const HOT = [0xff, 0xd9, 0x8a], PAPER = [0x0b, 0x0a, 0x1c];

const order = (a, b) => {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if ((a[i] ?? -1) !== (b[i] ?? -1)) return (a[i] ?? -1) - (b[i] ?? -1);
  }
  return 0;
};
const place = (i) => [i % COLUMNS, Math.floor(i / COLUMNS)];

/**
 * `report` is what `ocbi profile analyze --profile <file> --bios <image> --json` prints, and `examples`
 * names the settings to list under the picture. Returns the picture and the numbers the page needs.
 */
export async function drawHeatMap(report, examples) {
  const settings = report.payload.fields
    .filter((field) => field.state === "decoded")
    .sort((a, b) => order(a.menu_order, b.menu_order));
  const rows = Math.ceil(settings.length / COLUMNS);
  const hot = settings.flatMap((field, i) => (field.differs_from_default ? [i] : []));
  const spots = hot.map(place);

  const colour = settings.map((field, i) => {
    if (field.differs_from_default) return HOT;
    const [x, y] = place(i);
    const heat = 1 - spots.reduce((cold, [u, v]) => cold * (1 - 0.8 * Math.exp(-((x - u) ** 2 + (y - v) ** 2) / (2 * REACH ** 2))), 1);
    const at = Math.min(heat, 0.999) * (HEAT.length - 1), k = Math.floor(at);
    return HEAT[k].map((c, j) => Math.round(c + (HEAT[k + 1][j] - c) * (at - k)));
  });

  const width = COLUMNS * CELL, height = rows * CELL, pixels = Buffer.alloc(width * height * 3);
  const inside = (n) => n % CELL >= GAP / 2 && n % CELL < CELL - GAP / 2;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const square = inside(x) && inside(y) && colour[Math.floor(y / CELL) * COLUMNS + Math.floor(x / CELL)];
      pixels.set(square || PAPER, (y * width + x) * 3);
    }
  }

  return {
    picture: await sharp(pixels, { raw: { width, height, channels: 3 } }).webp({ lossless: true, effort: 6 }).toBuffer(),
    numbers: {
      columns: COLUMNS,
      rows,
      settings: settings.length,
      changed: hot.length,
      examples: examples.map((name) => {
        const i = hot.find((n) => settings[n].label === name);
        if (i === undefined) throw new Error(`"${name}" is not in this profile, or it is at its default`);
        return { name, saved: settings[i].value_label, usual: settings[i].default_label, at: place(i) };
      }),
    },
  };
}
