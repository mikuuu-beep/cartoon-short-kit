// Chapter / full render for the Somerton documentary (1920x1080, 30 fps, H.264 + AAC).
// usage: node scripts/somerton-video.mjs <compositionId> [outPath] [scale] [range]
//   compositionId  SomertonFull | Somerton-Ch1 ... Somerton-Ch6
//   outPath        default out/somerton/<compositionId>.mp4
//   scale          default 1 (full 1920x1080; use 0.5 for quick drafts)
//   range          optional frame range inside the composition, e.g. "0-300"
// Environment:
//   SOMERTON_GL           default angle-egl (Colab T4 / Linux GPU); use swangle for a software fallback
//   SOMERTON_CONCURRENCY  default 2 (lower to 1 if VRAM/RAM is tight)
//   SOMERTON_CRF          default 20
//   SOMERTON_SCALE / SOMERTON_RANGE   override scale / range
//   CHROME_EXECUTABLE     explicit Chrome/Chromium binary (optional)
//   SOMERTON_ENTRY        entry point override (default src/index.ts)
import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";

if (process.env.REMOTION_TMP) {
  fs.mkdirSync(process.env.REMOTION_TMP, { recursive: true });
  process.env.TEMP = process.env.TMP = process.env.REMOTION_TMP;
}

const id = process.argv[2];
if (!id) {
  console.error("usage: node scripts/somerton-video.mjs <compositionId> [outPath] [scale] [range]");
  process.exit(1);
}
const outPath = process.argv[3] || `out/somerton/${id}.mp4`;
const scale = Number(process.env.SOMERTON_SCALE || process.argv[4] || "1");
const rangeArg = process.env.SOMERTON_RANGE || process.argv[5];
const frameRange = rangeArg ? rangeArg.split("-").map(Number) : undefined;
fs.mkdirSync(path.dirname(outPath), { recursive: true });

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
const chromiumOptions = { gl: process.env.SOMERTON_GL || "angle-egl" };
const concurrency = Number(process.env.SOMERTON_CONCURRENCY || "2");
const crf = Number(process.env.SOMERTON_CRF || "20");

const serveUrl = await bundle({
  entryPoint: path.resolve(process.env.SOMERTON_ENTRY || "src/index.ts"),
  publicDir: path.resolve("public"),
});
const composition = await selectComposition({ serveUrl, id, browserExecutable, chromiumOptions });
console.log(`Composición ${id}: ${composition.width}x${composition.height}, ${composition.durationInFrames} frames @ ${composition.fps} fps (gl=${chromiumOptions.gl}, concurrency=${concurrency})`);
const t0 = Date.now();
let lastLog = -1;

await renderMedia({
  composition,
  serveUrl,
  codec: "h264",
  audioCodec: "aac",
  audioBitrate: "192k",
  crf,
  scale,
  concurrency,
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
