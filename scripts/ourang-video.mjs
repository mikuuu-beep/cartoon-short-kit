// Final render for the Ourang Medan micro-documentary: 1080x1920, 30 fps, 1800 frames (60.0 s).
// usage: node scripts/ourang-video.mjs [outPath] [scale] [range] [--gl=angle-egl]
//   outPath  default out/ourang_medan/ourang_medan_full.mp4
//   scale    default 1 (full 1080x1920; use 0.5 for quick drafts)
//   range    optional frame range, e.g. "0-60" (inclusive start, exclusive end)
//   --gl     Chromium GL backend override (default angle-egl; use swangle for software fallback)
// Environment overrides (useful in CI):
//   OURANG_SCALE   overrides scale (e.g. 0.5 on CPU-only runners)
//   OURANG_RANGE   overrides range (e.g. 0-300)
//   OURANG_GL      default angle-egl (GPU in Google Colab / Linux CI); use swangle for a software fallback
import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";

if (process.env.REMOTION_TMP) {
  fs.mkdirSync(process.env.REMOTION_TMP, { recursive: true });
  process.env.TEMP = process.env.TMP = process.env.REMOTION_TMP;
}

const args = process.argv.slice(2);
const glFlag = args.find((a) => a.startsWith("--gl="));
let gl = process.env.OURANG_GL || "angle-egl";
if (glFlag) {
  gl = glFlag.slice("--gl=".length);
  args.splice(args.indexOf(glFlag), 1);
}

const outPath = args[0] || "out/ourang_medan/ourang_medan_full.mp4";
const scale = Number(process.env.OURANG_SCALE || args[1] || "1");
const rangeArg = process.env.OURANG_RANGE || args[2];
const frameRange = rangeArg && rangeArg !== "full" ? rangeArg.split("-").map(Number) : undefined;

fs.mkdirSync(path.dirname(outPath), { recursive: true });

const browserExecutable = null;
const chromiumOptions = { gl };

const serveUrl = await bundle({
  entryPoint: path.resolve("src/index.ts"),
  publicDir: path.resolve("public"),
});

const composition = await selectComposition({
  serveUrl,
  id: "OurangMedan",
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
