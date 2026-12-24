import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";

const outPath = process.argv[2] || "out/bridge/video.mp4";
const scale = Number(process.argv[3] || "1");
fs.mkdirSync(path.dirname(outPath), { recursive: true });

const browserExecutable = null;
const chromiumOptions = { gl: "swangle" };

const serveUrl = await bundle({
  entryPoint: path.resolve(process.env.BRIDGE_ENTRY || "src/index.ts"),
  publicDir: path.resolve("public"),
});

const composition = await selectComposition({
  serveUrl,
  id: "BridgeShort",
  browserExecutable,
  chromiumOptions,
});

const t0 = Date.now();
await renderMedia({
  composition,
  serveUrl,
  codec: "h264",
  crf: 16,
  scale,
  concurrency: 1,
  outputLocation: outPath,
  browserExecutable,
  chromiumOptions,
  timeoutInMilliseconds: 180000,
  onProgress: ({ progress }) => {
    const pct = Math.round(progress * 100);
    if (pct % 10 === 0) console.log(`Progreso: ${pct}%`);
  },
});

console.log("Video listo en", ((Date.now() - t0) / 1000).toFixed(1) + "s ->", outPath);
