// Final render for the Petrov micro-documentary: 1080x1920, 30 fps, 1800 frames (60.0 s).
// usage: node scripts/petrov-video.mjs [outPath] [scale] [range]
//   outPath  default out/petrov/petrov.mp4
//   scale    default 1 (full 1080x1920; use 0.5 for quick drafts)
//   range    optional frame range, e.g. "0-60" (inclusive start, exclusive end)
// Environment overrides (useful in CI):
//   PETROV_SCALE   overrides scale (e.g. 0.5 on CPU-only runners)
//   PETROV_RANGE   overrides range (e.g. 0-300)
//   PETROV_GL      default angle-egl (GPU in Google Colab / Linux CI); use swangle for a software fallback
//   PETROV_ENTRY   entry point, default src/index.ts
import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";

if (process.env.REMOTION_TMP) {
  fs.mkdirSync(process.env.REMOTION_TMP, { recursive: true });
  process.env.TEMP = process.env.TMP = process.env.REMOTION_TMP;
}

const outPath = process.argv[2] || "out/petrov/petrov.mp4";
const scale = Number(process.env.PETROV_SCALE || process.argv[3] || "1");
const rangeArg = process.env.PETROV_RANGE || process.argv[4];
const frameRange = rangeArg ? rangeArg.split("-").map(Number) : undefined;

fs.mkdirSync(path.dirname(outPath), { recursive: true });

const browserExecutable = null;
const chromiumOptions = { gl: process.env.PETROV_GL || "angle-egl" };

const serveUrl = await bundle({
  entryPoint: path.resolve(process.env.PETROV_ENTRY || "src/index.ts"),
  publicDir: path.resolve("public"),
});

const composition = await selectComposition({
  serveUrl,
  id: "Petrov",
  browserExecutable,
  chromiumOptions,
});

console.log(`Composición: ${composition.width}x${composition.height}, ${composition.durationInFrames} frames @ ${composition.fps}fps (gl=${chromiumOptions.gl})`);
const t0 = Date.now();
let lastLog = -1;

await renderMedia({
  composition,
  serveUrl,
  codec: "h264",
  crf: 20,
  scale,
  concurrency: 2,
  frameRange,
  outputLocation: outPath,
  browserExecutable,
  chromiumOptions,
  timeoutInMilliseconds: 180000,
  onProgress: ({ renderedFrames, encodedFrames, progress }) => {
    const pct = Math.round(progress * 100);
    if (pct !== lastLog && (pct % 5 === 0 || renderedFrames === 1)) {
      lastLog = pct;
      const secs = ((Date.now() - t0) / 1000).toFixed(1);
      console.log(`[${secs}s] Progreso: ${pct}% | renderizados: ${renderedFrames} | codificados: ${encodedFrames}`);
    }
  },
});

console.log("Video listo en", ((Date.now() - t0) / 1000).toFixed(1) + "s ->", outPath);
