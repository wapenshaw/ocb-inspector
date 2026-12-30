// Takes the page's pictures of the app again, from the app's own interface:
//   npm run pictures
//
// It needs Chrome, `pnpm install` in ui/, and the recorded preview data in ui/public/mock. That
// data comes from private BIOS images and profiles and is not in Git, so this only runs on a
// computer that has it. OCB_PREVIEW_DATA names another folder to read it from.
import { execFileSync, spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import sharp from "sharp";
import { drawHeatMap } from "./heat-map.mjs";

const path = (relative) => fileURLToPath(new URL(relative, import.meta.url));
const site = path("../");
const ui = path("../../ui/");
const data = process.env.OCB_PREVIEW_DATA ?? join(ui, "public/mock");
const REPORT = "analyze-BeforeUpgrade.ocb-E7D91IMS.HI0.json";
const EXAMPLES = ["P-Core Turbo Ratio Offset Value", "E-Core Turbo Ratio Offset Value", "P-Core Ratio Apply Mode"];
const APP_PORT = 5190, SITE_PORT = 5191;

if (!existsSync(join(data, REPORT))) throw new Error(`No preview data in ${data}. Set OCB_PREVIEW_DATA to its folder.`);
if (!existsSync(join(ui, "node_modules/vite"))) throw new Error("Run `pnpm install` in ui/ first.");

const servers = [];
/** Starts a server and waits until it answers. */
async function serve(args, cwd, port, env) {
  const server = spawn(process.execPath, args, { cwd, env: { ...process.env, ...env }, stdio: ["ignore", "ignore", "inherit"] });
  servers.push(server);
  const url = `http://127.0.0.1:${port}/`;
  for (let i = 0; i < 100; i++) {
    if (server.exitCode !== null) throw new Error(`Could not start the server on port ${port}`);
    if (await fetch(url).then((answer) => answer.ok, () => false)) return url;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`Nothing answered on port ${port}`);
}

const save = async (name, picture) => {
  await writeFile(join(site, "src", name), picture);
  console.log(`Wrote src/${name}`);
};
const crop = (shot, left, top, width, height) =>
  sharp(shot).extract({ left, top, width, height }).webp({ quality: 88, effort: 6 }).toBuffer();

/** Waits until nothing on the page has changed for half a second. */
const settle = (page) =>
  page.evaluate(
    () =>
      new Promise((resolve) => {
        let timer = setTimeout(resolve, 500);
        new MutationObserver(() => {
          clearTimeout(timer);
          timer = setTimeout(resolve, 500);
        }).observe(document.body, { attributes: true, characterData: true, childList: true, subtree: true });
      }),
  );

/** Opens the app in dark mode, does `steps`, and takes a picture at twice the size. */
async function photograph(browser, url, viewport, steps) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 2 });
  await page.addInitScript(() => localStorage.setItem("ocb.theme", "dark"));
  await page.route("**/mock/*.json", (route) => {
    const file = join(data, basename(new URL(route.request().url()).pathname));
    return existsSync(file) ? route.fulfill({ path: file, contentType: "application/json" }) : route.fulfill({ status: 404 });
  });
  await page.goto(url);
  // Without its version the picture stays right until the app looks different.
  const version = page.locator("header div:has(> button[title*='About OCB Inspector'])");
  await version.waitFor();
  await version.evaluate((element) => element.remove());

  const press = async (text) => {
    await page.locator("button, label, a, tr, [role=radio], [role=treeitem], [role=row]")
      .filter({ visible: true, hasText: new RegExp(`^\\s*(BIOS image|OC profile)?\\s*${text}`) })
      .first()
      .click({ timeout: 15_000 });
    await settle(page);
  };
  await steps(press);
  await page.evaluate(() => document.fonts.ready);
  const shot = await page.screenshot({ animations: "disabled" });
  await page.close();
  return shot;
}

const browser = await chromium.launch({ channel: "chrome" });
try {
  const heatMap = await drawHeatMap(JSON.parse(await readFile(join(data, REPORT), "utf8")), EXAMPLES);
  await save("assets/heat-map.webp", heatMap.picture);
  await save("data/heat-map.json", `${JSON.stringify(heatMap.numbers, null, 2)}\n`);

  const app = await serve(["node_modules/vite/bin/vite.js", "--port", APP_PORT, "--strictPort", "--host", "127.0.0.1"], ui, APP_PORT);
  const wide = { width: 1440, height: 880 };
  const [inspect, compare, browse] = await Promise.all([
    photograph(browser, app, wide, async (press) => {
      await press("Choose BIOS image");
      await press("Choose OC profile");
      await press("Overclocking");
      await press("P-Core Ratio Apply Mode");
    }),
    photograph(browser, app, { width: 1000, height: 700 }, async (press) => {
      await press("Compare");
      for (const _side of ["left", "right"]) {
        await press("Choose BIOS image");
        await press("Choose OC profile");
      }
      await press("Reviewed");
    }),
    photograph(browser, app, wide, async (press) => {
      await press("Browse BIOS"); // Also asks for the BIOS image.
      await press("Overclocking");
    }),
  ]);
  await save("assets/inspect.webp", await crop(inspect, 0, 0, 2880, 1760));
  await save("assets/inspect-phone.webp", await crop(inspect, 478, 530, 1400, 1180));
  await save("assets/compare.webp", await crop(compare, 0, 386, 1640, 1014));
  await save("assets/browse.webp", await crop(browse, 478, 366, 1640, 1014));

  // The link-preview card is the top of the finished page.
  execFileSync(process.execPath, ["node_modules/astro/bin/astro.mjs", "build"], { cwd: site, stdio: ["ignore", "ignore", "inherit"] });
  const url = await serve(["serve.mjs"], site, SITE_PORT, { PORT: SITE_PORT });
  const card = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: "reduce" });
  await card.goto(url);
  await card.focus("tbody tr:nth-child(2) button"); // Moves the glass clear of the edge.
  await card.evaluate(() => {
    for (const part of document.querySelectorAll("table, figcaption, header a:last-child, .small, .wide, .pair, .facts, footer")) part.remove();
    document.querySelector(".top").style.paddingTop = "10px";
  });
  await card.waitForTimeout(500);
  await writeFile(join(site, "public/og.png"), await card.screenshot());
  console.log("Wrote public/og.png");
} finally {
  await browser.close();
  for (const server of servers) server.kill();
}
