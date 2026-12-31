// Render del Short "Bulbo de proa" (1080x1920, 30 fps): 3 bloques -> 1260 frames (~42 s).
// Mismo patrón que angle-egl usado en Colab.
// usage: node scripts/bulbbow-video.mjs [outPath] [scale] [range] [--gl=angle-egl] [--comp=BulbBowBlock1|all]
//   outPath  default out/bulbbow/<comp>.mp4 (con --comp=all es el directorio de salida, default out/bulbbow)
//   scale    default 1 (full 1080x1920; usa 0.5 para borradores rápidos)
//   range    optional frame range, e.g. "0-60" (inclusive start, exclusive end)
//   --gl     Chromium GL backend override (default angle-egl; swangle como fallback software)
//   --comp   BulbBowBlock1 (default) | BulbBowBlock2 | BulbBowBlock3 | all
// Environment overrides (útiles en CI/Colab):
//   BULBBOW_SCALE   overrides scale (e.g. 0.5)
//   BULBBOW_RANGE   overrides range (e.g. 0-300)
//   BULBBOW_GL      default angle-egl (GPU en Google Colab / Linux CI); use swangle en CPU
//   BULBBOW_COMP    override de composición (o "all")
//   BULBBOW_ENTRY   entry point, default src/index.ts
import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";

if (process.env.REMOTION_TMP) {
  fs.mkdirSync(process.env.REMOTION_TMP, { recursive: true });
  process.env.TEMP = process.env.TMP = process.env.REMOTION_TMP;
}

const ALL_COMPS = ["BulbBowBlock1", "BulbBowBlock2", "BulbBowBlock3"];

const positional = [];
let gl = process.env.BULBBOW_GL || "angle-egl";
let comp = process.env.BULBBOW_COMP || "BulbBowBlock1";
for (const a of process.argv.slice(2)) {
  if (a.startsWith("--gl=")) gl = a.slice("--gl=".length);
  else if (a.startsWith("--comp=")) comp = a.slice("--comp=".length);
  else positional.push(a);
}

const comps = comp === "all" ? ALL_COMPS : [comp];
const outArg = positional[0];
const scale = Number(process.env.BULBBOW_SCALE || positional[1] || "1");
const rangeArg = process.env.BULBBOW_RANGE || positional[2];
const frameRange =
  rangeArg && rangeArg !== "full" ? rangeArg.split("-").map(Number) : undefined;

const browserExecutable = null;
const chromiumOptions = { gl };

const serveUrl = await bundle({
  entryPoint: path.resolve(process.env.BULBBOW_ENTRY || "src/index.ts"),
  publicDir: path.resolve("public"),
});

for (const id of comps) {
  const outPath =
    comps.length > 1
      ? path.join(outArg || "out/bulbbow", `${id}.mp4`)
      : outArg || `out/bulbbow/${id}.mp4`;
  fs.mkdirSync(path.dirname(outPath), { recursive: true });

  const composition = await selectComposition({
    serveUrl,
    id,
    browserExecutable,
    chromiumOptions,
  });

  console.log(
    `Composición ${id}: ${composition.width}x${composition.height}, ${composition.durationInFrames} frames @ ${composition.fps}fps (gl=${chromiumOptions.gl})`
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
