// usage: node scripts/petrov-stills.mjs <outPrefix> <frame,frame,...> [scale]   (bundles once, renders jpeg stills)
// PETROV_GL=swangle|angle-egl|angle ... picks the Chromium GL backend (default swangle locally, angle-egl in CI/Colab).
// PETROV_ENTRY overrides the entry point (default src/index.ts).
import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";

if (process.env.REMOTION_TMP) {
  fs.mkdirSync(process.env.REMOTION_TMP, { recursive: true });
  process.env.TEMP = process.env.TMP = process.env.REMOTION_TMP;
}

const [prefix, frames, scale = "0.5"] = process.argv.slice(2);
if (!prefix || !frames) {
  console.error("usage: node scripts/petrov-stills.mjs <outPrefix> <frame,frame,...> [scale]");
  process.exit(1);
}
const browserExecutable = null;
const chromiumOptions = { gl: process.env.PETROV_GL || "swangle" };
const serveUrl = await bundle({
  entryPoint: path.resolve(process.env.PETROV_ENTRY || "src/index.ts"),
  publicDir: path.resolve("public"),
});
const composition = await selectComposition({ serveUrl, id: "Petrov", browserExecutable, chromiumOptions });
console.log(`Petrov: ${composition.width}x${composition.height}, ${composition.durationInFrames} f @ ${composition.fps} fps, gl=${chromiumOptions.gl}`);
const onBrowserLog = (l) => {
  if (l.type === "error" || l.type === "warning") console.log(`[${l.type}]`, l.text.slice(0, 400));
};
for (const f of frames.split(",").map(Number)) {
  const t0 = Date.now();
  await renderStill({
    composition,
    serveUrl,
    frame: f,
    output: `${prefix}${f}.jpg`,
    imageFormat: "jpeg",
    jpegQuality: 88,
    scale: Number(scale),
    browserExecutable,
    chromiumOptions,
    timeoutInMilliseconds: 180000,
    onBrowserLog,
  });
  console.log("still", f, ((Date.now() - t0) / 1000).toFixed(1) + "s");
}
