# Claude Animated Shorts

The free Claude skill from the video **"How to Make Viral Animated Shorts Using Claude (Full Workflow)"**.

It makes 55-70 s vertical animated story shorts: 2D characters in a colourful 3D world, with ink outlines, a painted town, lens blur, gliding cameras, a march score and sound effects. Everything is rendered with three.js inside Remotion on your own PC, with no AI video generator.

Proven on **The Bridge That Fell for a Song**, a 67 s short about the 1831 Broughton bridge.

## Current short: `Petrov` (60.0 s, 1080x1920, 30 fps)

*“Petrov: la noche en que no respondió la máquina”* — 26 September 1983, Serpukhov-15: the Soviet duty officer who
decided the five “incoming US missiles” on the Oko screen were a false alarm. Eight continuous scenes
(1800 frames = 60.0 s), one reused bunker world + an orbit diagram, all in `src/videos/petrov/`:

| File | What it does |
|---|---|
| `story.ts` | Scene spans, Spanish captions (the VO script word for word), cut points, easing helpers |
| `textures.ts` | Canvas-generated radar (`LANZAMIENTO: n`), ground radar, countdown, wall sign, phone label, hand |
| `bunker.ts` | Bunker set, lights, Petrov (`ToonActor` with uniform + cap), phone, radar screens, hand props |
| `orbit.ts` | Scene 7b: Sun → clouds → satellite reflection diagram |
| `fonts.ts` | `FontFace` loader for the bundled fonts in `public/fonts/` |
| `Overlays.tsx` | Subtitles, `1983 / SERPUKHOV-15` label, `5` vs `CIENTOS` overlay, final question card |
| `Petrov.tsx` | Composition: per-frame staging, lighting mix, post chain (Ink, DOF, Bloom, Tone, Grade) |

Commands: `npm run dev` (Studio), `npm run render:stills` (17 key frames), `npm run render:video` (full 1080p via
`angle-egl`, e.g. in Google Colab), `npm run render:video:draft` (first 2 s at 0.5x). See `RENDER_CONFIG.md`.

## What's inside
| Path | What it is |
|---|---|
| `SKILL.md` | The skill: the full pipeline, every rule, every fix, and the final look values |
| `templates/bridge/` | The full source of the bridge short: world, characters, ink, lens blur, grade, story/camera |
| `templates/audio/` | The synthesized sound: SFX, march music, the mix with ducking and loudness |
| `templates/scripts/` | Stills, side-by-side sheets, shot merge and frame-by-frame QA helpers |
| `references/STYLE_BIBLE.md` | The script and visual formula measured from 20 reference shorts |
| `references/reports/` | Seven measured reports: motion, depth, textures, characters, lighting, outlines, grade |
| `references/frames/` | 38 full-size reference frames (540x960) to compare your frames against |
| `references/sheets/` | 20 contact sheets, one per reference short, 60 frames each (1,200 frames) |

## Install
1. Copy this folder to `~/.claude/skills/cartoon-3d-short/` (clone it there, or download the ZIP).
2. You need [Remotion](https://www.remotion.dev/) with `@remotion/three`, plus Node, Python 3 and ffmpeg. Render is configured for 1080x1920 (not 2K) with `--concurrency 1` for low laptop load.
3. In Claude Code, say: *"Use the cartoon short skill and make a short about …"*.

Claude then follows `SKILL.md`: topic and facts, then script, then voice, then the shot plan in `story.ts`, then stills, then renders. Agents check your frames against the reports and the frames, and you get the final 1080x1920 render and sound mix.

## Notes
- Set `REMOTION_TMP` to a folder on a big drive. Every Remotion bundle copies `public/` (~1.3 GB) into the temp folder.
- Story, characters and voice should always be your own. Use the references for the look, not the content.

## License
The code and docs are MIT (see `LICENSE`). The reference frames are included for style study only.
