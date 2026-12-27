// Stills for the Somerton documentary (bundles once, renders JPEG frames).
// usage: node scripts/somerton-stills.mjs <compositionId> <outPrefix> <frame,frame,...> [scale]
//   e.g. node scripts/somerton-stills.mjs Somerton-Ch1 out/somerton/stills/ch1_ 1400,2200 0.5
// Environment:
//   SOMERTON_GL=swangle|angle-egl|angle    Chromium GL backend (default swangle locally; angle-egl on GPU/Colab)
//   CHROME_EXECUTABLE                      explicit Chrome/Chromium/Edge binary (optional; Remotion's headless shell otherwise)
//   SOMERTON_ENTRY                         entry point override (default src/index.ts)
//   REMOTION_TMP                           temp folder (big drive recommended)
import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";

if (process.env.REMOTION_TMP) {
  fs.mkdirSync(process.env.REMOTION_TMP, { recursive: true });
  process.env.TEMP = process.env.TMP = process.env.REMOTION_TMP;
}

const [id, prefix, frames, scale = "0.5"] = process.argv.slice(2);
if (!id || !prefix || !frames) {
  console.error("usage: node scripts/somerton-stills.mjs <compositionId> <outPrefix> <frame,frame,...> [scale]");
  process.exit(1);
}

function localBrowser() {
  if (process.env.CHROME_EXECUTABLE) return process.env.CHROME_EXECUTABLE;
  const candidates = [
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  ];
  for (const c of candidates) if (fs.existsSync(c)) return c;
  return null;
}

const browserExecutable = localBrowser();
const chromiumOptions = { gl: process.env.SOMERTON_GL || "swangle" };
fs.mkdirSync(path.dirname(prefix), { recursive: true });

const serveUrl = await bundle({
  entryPoint: path.resolve(process.env.SOMERTON_ENTRY || "src/index.ts"),
  publicDir: path.resolve("public"),
});
const composition = await selectComposition({ serveUrl, id, browserExecutable, chromiumOptions });
console.log(`${id}: ${composition.width}x${composition.height}, ${composition.durationInFrames} f @ ${composition.fps} fps, gl=${chromiumOptions.gl}`);

const onBrowserLog = (l) => {
  if (process.env.SOMERTON_LOG || l.type === "error" || l.type === "warning") console.log(`[${l.type}]`, l.text.slice(0, 600));
};

for (const raw of frames.split(",").map(Number)) {
  const f = Math.max(0, Math.min(composition.durationInFrames - 1, raw));
  const t0 = Date.now();
  const output = `${prefix}${f}.jpg`;
  await renderStill({
    composition,
    serveUrl,
    frame: f,
    output,
    imageFormat: "jpeg",
    jpegQuality: 88,
    scale: Number(scale),
    browserExecutable,
    chromiumOptions,
    timeoutInMilliseconds: 180000,
    onBrowserLog,
  });
  console.log("still", f, "->", output, ((Date.now() - t0) / 1000).toFixed(1) + "s");
}
