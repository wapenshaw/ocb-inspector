// The release the page offers. A deploy passes its tag in OCB_TAG; otherwise it is the version
// of the last release on this branch.
import manifest from "../../../.release-please-manifest.json";
import { repo } from "./app";

export const tag = process.env.OCB_TAG || `v${manifest["."]}`;
if (!/^v\d+\.\d+\.\d+$/.test(tag)) throw new Error(`Not a release tag: ${tag}`);
export const version = tag.slice(1);

const file = (name: string) => `${repo}/releases/download/${tag}/${name}`;
export const windows = file(`ocb-inspector-${version}-windows-x64.zip`);
export const linux = file(`ocb-inspector-${version}-linux-x64.zip`);
export const checksums = file("SHA256SUMS");
export const notes = `${repo}/releases/tag/${tag}`;
