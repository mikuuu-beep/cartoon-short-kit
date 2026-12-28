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

// ---- retention overlays: hook (0-90) + subtitulos por escena (90-1800) ----
/** Frames del gancho inicial a pantalla completa (0-3 s). */
export const HOOK_END = 90;
export const HOOK_TEXT = "TODOS LOS OFICIALES ESTÁN MUERTOS... YO MUERO";

export type CaptionTone = "white" | "yellow" | "red";
export type CaptionCue = {
  /** Frame global inclusivo */
  from: number;
  /** Frame global exclusivo */
  to: number;
  /** Texto (usa \n para saltos de linea manuales) */
  text: string;
  tone: CaptionTone;
  scene: SceneId;
};

/**
 * Subtitulos cortos sincronizados con las 6 escenas (300 frames cada una) para retener
 * a quien entra sin audio. El gancho 0-90 vive aparte en HOOK_TEXT.
 */
export const CAPTIONS: CaptionCue[] = [
  // Escena 1 (0-300): radio Morse -> silueta del barco
  { from: 90, to: 190, text: "EL OURANG MEDAN\nLANZA UN SOS", tone: "white", scene: 1 },
  { from: 190, to: 300, text: "DESPUÉS...\nSOLO SILENCIO", tone: "yellow", scene: 1 },

  // Escena 2 (300-600): cubierta mojada, rescatistas con linternas
  { from: 300, to: 455, text: "DOS RESCATISTAS\nSUBEN A CUBIERTA", tone: "white", scene: 2 },
  { from: 455, to: 600, text: "NADIE VIENE\nA RECIBIRLOS", tone: "yellow", scene: 2 },

  // Escena 3 (600-900): puente interior, tripulacion caida
  { from: 600, to: 750, text: "EL PUENTE\nESTÁ VACÍO...", tone: "white", scene: 3 },
  { from: 750, to: 900, text: "TODOS LOS TRIPULANTES,\nCAÍDOS", tone: "yellow", scene: 3 },

  // Escena 4 (900-1200): remolque y bodega central cerrada
  { from: 900, to: 1050, text: "OTRO BARCO LO REMOLCA\nCON UN CABO", tone: "white", scene: 4 },
  { from: 1050, to: 1200, text: "LA BODEGA CENTRAL\nESTÁ CERRADA", tone: "yellow", scene: 4 },

  // Escena 5 (1200-1500): humo, salto, explosion (frame 1200 + S5_EXPLOSION = 1350) y hundimiento
  { from: 1200, to: 1300, text: "UN HUMO ESPESO SALE\nDE LA BODEGA", tone: "white", scene: 5 },
  { from: 1300, to: 1200 + S5_EXPLOSION - 2, text: "¡SALTEN AL AGUA!", tone: "yellow", scene: 5 },
  { from: 1200 + S5_EXPLOSION - 2, to: 1430, text: "EL BARCO\nSE PARTE EN DOS", tone: "red", scene: 5 },
  { from: 1430, to: 1500, text: "SE HUNDE\nEN SEGUNDOS", tone: "white", scene: 5 },

  // Escena 6 (1500-1800): barril con simbolo de peligro, fade final
  { from: 1500, to: 1640, text: "SOLO QUEDA UN BARRIL\nA LA DERIVA", tone: "white", scene: 6 },
  { from: 1640, to: 1800, text: "¿QUÉ LLEVABA\nEN LA BODEGA?", tone: "yellow", scene: 6 },
];

export function captionAt(frame: number): CaptionCue | undefined {
  return CAPTIONS.find((c) => frame >= c.from && frame < c.to);
}

// ---- screen flashes (overlay HTML, nunca dentro del canvas) ----
/** Golpe de luz frio al entrar al puente de mando (escena 3). */
export const S3_FLASH_FROM = 600;
export const S3_FLASH_LEN = 22;
/** Pico de la detonacion en la escena 5 (global = 1200 + S5_EXPLOSION). */
export const S5_BOOM_FRAME = 1200 + S5_EXPLOSION;
