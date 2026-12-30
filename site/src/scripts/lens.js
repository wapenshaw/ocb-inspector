// The magnifying glass over the settings. It rests on the settings in the table, and follows the pointer.
const ZOOM = 3.4;
const field = document.querySelector(".field"), lens = field.querySelector(".lens"), rows = [...document.querySelectorAll("tr[data-at]")];
const { columns, rows: lines } = field.dataset;
const calm = matchMedia("(prefers-reduced-motion: reduce)");
let at = [0.5, 0.5], to = at, frame = 0, row = 0, timer = 0;

function draw() {
  const { width, height } = field.getBoundingClientRect(), radius = lens.offsetWidth / 2, inner = lens.clientWidth / 2;
  const [x, y] = [at[0] * width, at[1] * height];
  lens.style.transform = `translate(${x - radius}px, ${y - radius}px)`;
  lens.style.backgroundSize = `${width * ZOOM}px ${height * ZOOM}px`;
  lens.style.backgroundPosition = `${inner - x * ZOOM}px ${inner - y * ZOOM}px`;
}
function step() {
  at = at.map((v, i) => v + (to[i] - v) * (calm.matches ? 1 : 0.12));
  draw();
  frame = Math.hypot(to[0] - at[0], to[1] - at[1]) > 0.0005 ? requestAnimationFrame(step) : 0;
}
function move(x, y) { to = [x, y]; frame ||= requestAnimationFrame(step); }
function show(i) {
  row = i;
  rows.forEach((r, j) => r.toggleAttribute("data-on", i === j));
  const [x, y] = rows[i].dataset.at.split(",").map(Number);
  move((x + 0.5) / columns, (y + 0.5) / lines);
}
// It visits each setting in the table once, unless somebody takes over.
function tour() { clearTimeout(timer); timer = setTimeout(() => { if (row + 1 < rows.length) { show(row + 1); tour(); } else show(0); }, 3200); }
const stop = () => clearTimeout(timer);

rows.forEach((r, i) => {
  const name = r.querySelector("th"), button = document.createElement("button");
  button.type = "button"; button.textContent = name.textContent; name.replaceChildren(button);
  for (const event of ["pointerenter", "focusin", "click"]) r.addEventListener(event, () => { stop(); show(i); });
});
field.addEventListener("pointermove", (event) => {
  const { left, top, width, height } = field.getBoundingClientRect();
  stop();
  rows.forEach((r) => r.removeAttribute("data-on"));
  move(Math.min(1, Math.max(0, (event.clientX - left) / width)), Math.min(1, Math.max(0, (event.clientY - top) / height)));
});
field.addEventListener("pointerleave", () => show(row));
new ResizeObserver(draw).observe(field);
lens.hidden = false;
show(0);
if (!calm.matches) tour();
