// Render del Short "Hawking" (1080x1920, 30 fps): 3 bloques -> 966 frames (32.200 s).
// usage: node scripts/hawking-video.mjs [outDir] [scale] [range] [--gl=swangle] [--comp=all|HawkingBlock1|...]
//   outDir   default out/hawking/video  (un .mp4 por composición)
//   scale    default 1 (full 1080x1920; 0.5 para borradores)
//   range    optional "start-end" (inclusive start, exclusive end)
//   --gl     backend GL de Chromium (default swangle en Windows; angle-egl en Linux/Colab)
//   --comp   all (default) | HawkingBlock1 | HawkingBlock2 | HawkingBlock3
// Environment overrides: HAWKING_SCALE, HAWKING_RANGE, HAWKING_GL, HAWKING_COMP, HAWKING_ENTRY
import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";

if (process.env.REMOTION_TMP) {
  fs.mkdirSync(process.env.REMOTION_TMP, { recursive: true });
  process.env.TEMP = process.env.TMP = process.env.REMOTION_TMP;
}

const ALL_COMPS = ["HawkingBlock1", "HawkingBlock2", "HawkingBlock3"];

const positional = [];
let gl = process.env.HAWKING_GL || "swangle";
let comp = process.env.HAWKING_COMP || "all";
for (const a of process.argv.slice(2)) {
  if (a.startsWith("--gl=")) gl = a.slice("--gl=".length);
  else if (a.startsWith("--comp=")) comp = a.slice("--comp=".length);
  else positional.push(a);
}

const comps = comp === "all" ? ALL_COMPS : [comp];
const outArg = positional[0];
const scale = Number(process.env.HAWKING_SCALE || positional[1] || "1");
const rangeArg = process.env.HAWKING_RANGE || positional[2];
const frameRange =
  rangeArg && rangeArg !== "full" ? rangeArg.split("-").map(Number) : undefined;

const browserExecutable = null;
const chromiumOptions = { gl };

const serveUrl = await bundle({
  entryPoint: path.resolve(process.env.HAWKING_ENTRY || "src/index.ts"),
  publicDir: path.resolve("public"),
});

for (const id of comps) {
  const outDir = outArg || "out/hawking/video";
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, `${id}.mp4`);

  const composition = await selectComposition({
    serveUrl,
    id,
    browserExecutable,
    chromiumOptions,
  });

  console.log(
    `Composición ${id}: ${composition.width}x${composition.height}, ${composition.durationInFrames} frames @ ${composition.fps}fps (gl=${chromiumOptions.gl}, scale=${scale})`
  );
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
        console.log(
          `[${secs}s] ${id} Progreso: ${pct}% | renderizados: ${renderedFrames} | codificados: ${encodedFrames}`
        );
      }
    },
  });

  console.log(
    `Video listo en ${((Date.now() - t0) / 1000).toFixed(1)}s -> ${outPath}`
  );
}
