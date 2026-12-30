// Builds ocb.wapenshaw.dev into dist/: src/ with the version filled in, and Oxanium with its license.
import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const path = (relative) => fileURLToPath(new URL(relative, import.meta.url));
const manifest = JSON.parse(await readFile(path("../.release-please-manifest.json"), "utf8"));
// A release passes its tag. Otherwise it is the version of the last release on this branch.
const tag = process.env.OCB_TAG || `v${manifest["."]}`;
if (!/^v\d+\.\d+\.\d+$/.test(tag)) throw new Error(`Not a release tag: ${tag}`);
const version = tag.slice(1);
const file = (name) => `https://github.com/wapenshaw/ocb-inspector/releases/download/${tag}/${name}`;
const values = {
  TAG: tag,
  VERSION: version,
  WINDOWS: file(`ocb-inspector-${version}-windows-x64.zip`),
  LINUX: file(`ocb-inspector-${version}-linux-x64.zip`),
  SUMS: file("SHA256SUMS"),
};

await rm(path("dist"), { recursive: true, force: true });
await cp(path("src"), path("dist"), { recursive: true });
await mkdir(path("dist/fonts"));
const font = path("node_modules/@fontsource-variable/oxanium/");
await cp(`${font}files/oxanium-latin-wght-normal.woff2`, path("dist/fonts/oxanium.woff2"));
await cp(`${font}LICENSE`, path("dist/fonts/Oxanium-OFL.txt"));

for (const name of await readdir(path("dist"))) {
  if (!name.endsWith(".html")) continue;
  const page = (await readFile(path(`dist/${name}`), "utf8")).replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (!values[key]) throw new Error(`${name}: no value for {{${key}}}`);
    return values[key];
  });
  // The Content-Security-Policy in _headers blocks these, and only a browser would show it.
  const inline = page.match(/<style|<script(?! src=| type="application\/ld\+json">)|\sstyle=|\son\w+=|data:/i);
  if (inline) throw new Error(`${name}: the site's Content-Security-Policy blocks "${inline[0].trim()}"`);
  await writeFile(path(`dist/${name}`), page);
}
console.log(`Built ocb.wapenshaw.dev for ${tag}`);
