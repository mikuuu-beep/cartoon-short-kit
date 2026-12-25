# Render Configuration — cartoon-short-kit

Current main composition: **`Petrov`** — *"Petrov: la noche en que no respondió la máquina"*, a 60.0 s vertical
micro-documentary (Stanislav Petrov, 26 September 1983).

## Output size: 1080x1920 (vertical 9:16), 30 fps, 1800 frames

Set in:

- `src/Root.tsx` — composition `Petrov`: `durationInFrames={1800}`, `fps={30}`, `width={1080}`, `height={1920}`
  (`BridgeShort` stays registered as the reference short used by the shared look modules)
- `src/videos/petrov/Petrov.tsx` — `ThreeCanvas width={1080} height={1920}`, fov 40, near 0.08, far 400

All pixel-sized post parameters (ink width, DOF CoC, bloom mip chain at 1920, subtle grade) scale with the output
height, so stills at `--scale 0.5` match the final at `--scale 1`.

## Timeline (global frames @ 30 fps)

| Scene | Frames | Time | Content |
|---|---|---|---|
| 1 | 0–180 | 0–6 s | Wide dark bunker, rotating red wall light, `1983 / SERPUKHOV-15`, slow zoom to Petrov |
| 2 | 180–390 | 6–13 s | Retro radar close-up, first red arc towards Moscow, `LANZAMIENTO: 1` |
| 3 | 390–630 | 13–21 s | Red-lit Petrov → radar arcs 2–5 (shake on the fifth at local 208) → Petrov reaction |
| 4 | 630–870 | 21–29 s | Hand by the red emergency phone, countdown `00:03:00` descending above it |
| 5 | 870–1170 | 29–39 s | `5` vs `CIENTOS` typographic contrast → Petrov's back facing the ground-radar monitor (`SIN CONTACTOS`) |
| 6 | 1170–1410 | 39–47 s | Zoom to the phone: red blink dies, cold blue light takes over, handset lifted → Petrov on the line |
| 7 | 1410–1620 | 47–54 s | Calm blue silhouette of Petrov → orbit diagram: sun ray bouncing off clouds into the satellite |
| 8 | 1620–1800 | 54–60 s | Normal lighting, camera pulls back, Petrov alone, final question card |

Single source of truth: `src/videos/petrov/story.ts` (scene spans, captions, cut points, easing helpers).

## GPU: `angle-egl` (Google Colab) / `swangle` locally

`scripts/petrov-video.mjs` and `scripts/petrov-stills.mjs` default to GPU-friendly Chromium options:

- `petrov-video.mjs`: `PETROV_GL` defaults to **`angle-egl`** (hardware GL via ANGLE/EGL, works in Google Colab and
  Linux CI). Override with `PETROV_GL=swangle` for a software fallback.
- `petrov-stills.mjs`: `PETROV_GL` defaults to `swangle` locally (no GPU needed for a few frames); set
  `PETROV_GL=angle-egl` on a GPU machine.

Full final render:

```bash
node scripts/petrov-video.mjs out/petrov/petrov.mp4 1          # 1080x1920, 30 fps, 1800 f, angle-egl
PETROV_SCALE=0.5 node scripts/petrov-video.mjs out/petrov/draft.mp4 0.5 0-300   # quick draft (frames 0-299)
```

In Google Colab (GPU runtime), from the repo folder:

```bash
pip install -r requirements.txt 2>/dev/null || true   # not required for the video itself
npm install
python -m playwright install-deps chromium 2>/dev/null || true   # Remotion downloads its own Chrome Headless Shell
npx remotion browser ensure
node scripts/petrov-video.mjs out/petrov/petrov.mp4 1
```

No custom GL flags are needed beyond `angle-egl`; the post chain is a single `EffectComposer` (multisampling 4) with
`InkPass → LensBlur pre/main → Bloom (mip pinned to 1920, ADD) → ToneMapping (NEUTRAL) → GradeEffect`.

## Concurrency

`petrov-video.mjs` renders with `concurrency: 2` (one browser, two tabs). For a low-memory laptop:

```bash
npx remotion render src/index.ts Petrov out/petrov/petrov.mp4 --codec h264 --crf 20 --scale 1 --concurrency 1
```

## Test stills first

```bash
npm run render:stills          # 17 key frames of Petrov at 0.5x into out/petrov/stills/
npm run render:video:draft     # optional 2 s draft clip
```

## A/B toggles for look debugging

`petrov-stills.mjs` sends no input props, but `Petrov.tsx` reads optional `inputProps.post`:
`{ "post": { "ink": false, "lens": false, "bloom": false, "grade": false, "dpr": 1 } }` (all on by default).

## Temp directory

Remotion bundles copy `public/` into the temp folder. Set `REMOTION_TMP` to a folder on a big drive if needed
(both Petrov scripts honour it and redirect `TEMP`/`TMP`).

## Dependencies

| Dependency | Check command | Minimum |
|---|---|---|
| Node.js | `node --version` | >= 18 |
| npm | `npm --version` | >= 9 |
| TypeScript | `npx tsc --version` | >= 5.6 |
| ffmpeg | `ffmpeg -version` | optional (QA helpers only) |
| Python | `python3 --version` | optional (QA helpers only) |

```bash
npm install
npm run tsc
```

> Note: on Windows PowerShell, `npm.ps1` may be blocked by the execution policy — use `npm.cmd` / `npx.cmd`.

## Audio

There is no audio track baked into the composition: the on-screen Spanish captions follow the voice-over script
word for word (`VO_LINES` in `story.ts`). Add a voice-over with `npx remotion render ... --audio-codec aac` or mux
it afterwards if needed.
