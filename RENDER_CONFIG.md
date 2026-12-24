# Render Configuration — cartoon-short-kit

## Output size: 1080x1920 (vertical 9:16)

The project is configured for **1080x1920** output, not 2K (1440x2560). This is set in:

- `src/Root.tsx` — `width={1080}`, `height={1920}`, `fps={30}`
- `src/videos/bridge/Bridge.tsx` — `ThreeCanvas width={1080} height={1920}`
- `src/sandbox_index_example.tsx` — `width={1080} height={1920}`

All pixel-sized post parameters (ink width, DOF CoC, bloom, grain) scale with `output height / 1920`, so stills at `--scale 0.5` match the final at `--scale 1`.

## Concurrency: low (laptop-friendly)

Use `--concurrency 1` for all renders to keep laptop load low:

```bash
npx remotion render src/index.ts BridgeShort out/bridge/video.mp4 --codec h264 --crf 16 --scale 1 --concurrency 1
```

Stills use the bundled `scripts/bridge-stills.mjs` which renders one frame at a time:

```bash
node scripts/bridge-stills.mjs out/bridge/x_ 0,100,400,1000,1500,2000 0.5
```

## Do NOT render the final MP4 yet

Only verify test stills work. The `render:video` and `render:video:2k` scripts exist in `package.json` but should not be run until stills are approved.

## Temp directory

Remotion bundles copy `public/` (~1.3 GB) into the temp folder and never delete it. Set `REMOTION_TMP` to a folder on a big drive (see `.env.example`).

## Dependency verification

Before anything else, verify these are installed:

| Dependency | Check command | Minimum |
|------------|--------------|---------|
| Node.js | `node --version` | >= 18 |
| npm | `npm --version` | >= 9 |
| TypeScript | `npx tsc --version` | >= 5.6 |
| Python | `python3 --version` | >= 3.10 |
| ffmpeg | `ffmpeg -version` | required for QA/audio |

Then install Node dependencies:

```bash
npm install
```

And verify TypeScript compiles:

```bash
npm run tsc
```

## Test stills workflow

1. Install dependencies (`npm install`)
2. Set `REMOTION_TMP` to a big drive (see `.env.example`)
3. Render test stills:
   ```bash
   npm run render:stills
   ```
4. Inspect `out/bridge/x_*.jpg`
5. Optional: render a sandbox copy:
   ```bash
   npm run render:stills:sandbox
   ```
