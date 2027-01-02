// Stills de revisión para el Short "Hawking" (1080x1920 @ 30 fps).
// usage: node scripts/hawking-stills.mjs <outDir> [scale] [--gl=swangle] [--comp=all|HawkingBlock1|...]
// Overrides opcionales: HAWKING_FRAMES_B1 / _B2 / _B3 (lista separada por comas).
import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";

if (process.env.REMOTION_TMP) {
  fs.mkdirSync(process.env.REMOTION_TMP, { recursive: true });
  process.env.TEMP = process.env.TMP = process.env.REMOTION_TMP;
}

const DEFAULT_FRAMES = {
  HawkingBlock1: [0, 15, 30, 60, 90, 120, 150, 180, 210, 243],
  HawkingBlock2: [0, 20, 40, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330, 360, 377],
  HawkingBlock3: [0, 15, 30, 60, 90, 120, 150, 180, 210, 240, 270, 290, 305, 330, 343],
};

const positional = [];
let gl = process.env.HAWKING_GL || "swangle";
let compArg = process.env.HAWKING_COMP || "all";
for (const a of process.argv.slice(2)) {
  if (a.startsWith("--gl=")) gl = a.slice("--gl=".length);
  else if (a.startsWith("--comp=")) compArg = a.slice("--comp=".length);
  else positional.push(a);
}

const outDir = positional[0] || "out/hawking/stills";
const scale = Number(process.env.HAWKING_SCALE || positional[1] || "0.5");
fs.mkdirSync(outDir, { recursive: true });

const ENV_FRAMES = {
  HawkingBlock1: process.env.HAWKING_FRAMES_B1,
  HawkingBlock2: process.env.HAWKING_FRAMES_B2,
  HawkingBlock3: process.env.HAWKING_FRAMES_B3,
};

const allComps = ["HawkingBlock1", "HawkingBlock2", "HawkingBlock3"];
const comps = compArg === "all" ? allComps : [compArg];

const browserExecutable = null;
const chromiumOptions = { gl };

const serveUrl = await bundle({
  entryPoint: path.resolve(process.env.HAWKING_ENTRY || "src/index.ts"),
  publicDir: path.resolve("public"),
});

const onBrowserLog = (l) => {
  if (l.type === "error") console.log(`[error]`, String(l.text).slice(0, 400));
};

for (const id of comps) {
  const frames = ENV_FRAMES[id]
    ? ENV_FRAMES[id].split(",").map(Number)
    : DEFAULT_FRAMES[id];
  const composition = await selectComposition({
    serveUrl,
    id,
    browserExecutable,
    chromiumOptions,
  });
  console.log(
    `${id}: ${composition.width}x${composition.height}, ${composition.durationInFrames} f @ ${composition.fps} fps (gl=${gl}, scale=${scale})`
  );
  for (const f of frames) {
    const t0 = Date.now();
    const safeFrame = Math.min(f, composition.durationInFrames - 1);
    const out = path.join(outDir, `${id}_${String(safeFrame).padStart(4, "0")}.jpg`);
    await renderStill({
      composition,
      serveUrl,
      frame: safeFrame,
      output: out,
      imageFormat: "jpeg",
      jpegQuality: 86,
      scale,
      browserExecutable,
      chromiumOptions,
      timeoutInMilliseconds: 180000,
      onBrowserLog,
    });
    console.log(`  still ${safeFrame} (${((Date.now() - t0) / 1000).toFixed(1)}s) -> ${out}`);
  }
}
