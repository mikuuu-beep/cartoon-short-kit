export const FPS = 30;
export const TOTAL_FRAMES = 1800; // 60.0 s exactly

export type SceneId = 1 | 2 | 3 | 4 | 5 | 6;
export type SceneSpan = { id: SceneId; from: number; to: number };

export const SCENES: SceneSpan[] = [
  { id: 1, from: 0, to: 300 }, // 0-10 s   radio close-up -> reveal ship in fog
  { id: 2, from: 300, to: 600 }, // 10-20 s  wet deck, two rescuers sweep with flashlights
  { id: 3, from: 600, to: 900 }, // 20-30 s  bridge: fallen crew, rescuers stop
  { id: 4, from: 900, to: 1200 }, // 30-40 s calm two-ship tow, pan cable -> hatches
  { id: 5, from: 1200, to: 1500 }, // 40-50 s smoke, rescuers jump, explosion & sinking
  { id: 6, from: 1500, to: 1800 }, // 50-60 s lone hazard barrel, fade to black
];

export const SCENE_LENGTH = 300;

export function sceneAt(frame: number): SceneSpan {
  for (const s of SCENES) if (frame >= s.from && frame < s.to) return s;
  return SCENES[SCENES.length - 1];
}

export function localFrame(frame: number): number {
  const s = sceneAt(frame);
  return frame - s.from;
}

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const ramp = (v: number, a: number, b: number) => clamp01((v - a) / (b - a));
export const smooth = (v: number, a: number, b: number) => {
  const c = ramp(v, a, b);
  return c * c * (3 - 2 * c);
};
export const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

// ---- scene 5 events (local frames) ----
export const S5_SMOKE_START = 0;
export const S5_RUN_START = 10;
export const S5_JUMP_A = 104;
export const S5_JUMP_B = 120;
export const S5_JUMP_DUR = 40;
export const S5_EXPLOSION = 150;
export const S5_SPLIT_END = 299;

// ---- scene 6 ----
export const S6_FADE_START = 1755;
