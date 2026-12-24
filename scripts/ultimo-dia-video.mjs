import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";

const outPath = process.argv[2] || "out/ultimo-dia/video.mp4";
const scale = Number(process.argv[3] || "0.5");
const rangeArg = process.argv[4]; // opcional, ej: "0-60"
const frameRange = rangeArg ? rangeArg.split("-").map(Number) : undefined;

fs.mkdirSync(path.dirname(outPath), { recursive: true });

const browserExecutable = null;
const chromiumOptions = { gl: "angle-egl" };

const serveUrl = await bundle({
  entryPoint: path.resolve(process.env.BRIDGE_ENTRY || "src/index.ts"),
  publicDir: path.resolve("public"),
});

const composition = await selectComposition({
  serveUrl,
  id: "UltimoDia",
  browserExecutable,
  chromiumOptions,
});

console.log(`Composición: ${composition.width}x${composition.height}, ${composition.durationInFrames} frames @ ${composition.fps}fps`);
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
