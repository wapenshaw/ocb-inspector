// What the page says about the app, apart from its sections in src/components.

export const repo = "https://github.com/wapenshaw/ocb-inspector";
export const headline = "See what's inside an MSI overclocking profile";

/** Which boards each part of the app works with. Keep it in step with the README. */
export const boards = {
  browse: "MSI boards with Intel 300 to 800 series or X299 chipsets, and AMD AM4, AM5 and TRX40.",
  inspect: "Tried with a few profiles from Intel 400, 600 and 700 series boards. No AMD profile has been tried yet.",
  compare: "Some Intel 600 and 700 series boards only.",
};

export const systems = {
  windows: "64-bit Windows 10 or 11",
  linux: "64-bit Ubuntu 22.04, Debian 12, Fedora 37 or newer, and others with WebKitGTK 4.1",
  /** For search engines. */
  short: "Windows 10, Windows 11, Linux",
};
