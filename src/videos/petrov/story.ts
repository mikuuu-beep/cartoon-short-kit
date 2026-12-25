// Timeline for "Petrov: la noche en que no respondió la máquina" — a 60.0 s vertical micro-documentary
// (1080x1920, 30 fps, 1800 frames). Eight scenes with exact frame boundaries; every subtitle cue lives inside
// its scene and, concatenated, reproduces the voice-over script word for word.

export const FPS = 30;
export const TOTAL_FRAMES = 1800; // 60.0 s exactly

export type SceneId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export type SceneSpan = { id: SceneId; from: number; to: number };

export const SCENES: SceneSpan[] = [
  { id: 1, from: 0, to: 180 }, //  0- 6 s  wide bunker, red wall light, slow zoom to Petrov
  { id: 2, from: 180, to: 390 }, //  6-13 s  retro radar close-up, first arc toward Moscow
  { id: 3, from: 390, to: 630 }, // 13-21 s  Petrov in red light, arcs 1 -> 5, shake on the fifth
  { id: 4, from: 630, to: 870 }, // 21-29 s  hand by the red phone, countdown 00:03:00
  { id: 5, from: 870, to: 1170 }, // 29-39 s  "5" vs "CIENTOS", then Petrov staring at monitors
  { id: 6, from: 1170, to: 1410 }, // 39-47 s  phone: red blink dies, blue light, handset lifted
  { id: 7, from: 1410, to: 1620 }, // 47-54 s  calm silhouette, orbit diagram with sun ray off clouds
  { id: 8, from: 1620, to: 1800 }, // 54-60 s  pull-back, normal light, final card with the question
];

export const VO_LINES: Record<SceneId, string> = {
  1: "26 de septiembre de 1983. Una alarma rompe el silencio en un búnker secreto a las afueras de Moscú.",
  2: "La pantalla gigante marca el peor mensaje posible: un misil nuclear estadounidense se dirige hacia la Unión Soviética.",
  3: "El oficial de guardia es Stanislav Petrov. Segundos después, el sistema confirma un segundo misil… luego un tercero, un cuarto y un quinto.",
  4: "Su orden era clara: reportar el ataque de inmediato. Eso habría desatado una respuesta nuclear casi imposible de detener.",
  5: "Pero algo no cuadraba. Si Estados Unidos empezaba una guerra nuclear, no lanzaría solo cinco misiles: lanzaría cientos. Además, los radares terrestres aún no veían nada.",
  6: "Con apenas minutos para decidir, Petrov desobedeció al sistema. Levantó el teléfono y reportó una falsa alarma.",
  7: "Los siguientes minutos fueron eternos… pero no cayó ningún misil. El satélite había confundido el reflejo del sol en las nubes con el fuego de los cohetes.",
  8: "No recibió medallas, y el caso fue ocultado durante años. Pero su decisión salvó al mundo. ¿Habrías confiado en tu instinto o en la máquina?",
};

export type Caption = {
  /** Global frame range [from, to) at 30 fps. */
  from: number;
  to: number;
  lines: string[];
  scene: SceneId;
  /** Rendered inside the final card (big question + chips) instead of the regular subtitle box. */
  card?: boolean;
};

// Cue timings follow a documentary read (~15-17 Spanish characters per second, short breath at each full stop).
// Each cue is one clean two-line block; captions never cross a scene cut.
export const CAPTIONS: Caption[] = [
  // Scene 1 — 0:00-0:06
  { from: 0, to: 54, lines: ["26 de septiembre de 1983."], scene: 1 },
  { from: 58, to: 178, lines: ["Una alarma rompe el silencio", "en un búnker secreto a las afueras de Moscú."], scene: 1 },

  // Scene 2 — 0:06-0:13
  { from: 182, to: 252, lines: ["La pantalla gigante marca", "el peor mensaje posible:"], scene: 2 },
  { from: 256, to: 388, lines: ["un misil nuclear estadounidense", "se dirige hacia la Unión Soviética."], scene: 2 },

  // Scene 3 — 0:13-0:21
  { from: 392, to: 446, lines: ["El oficial de guardia es Stanislav Petrov."], scene: 3 },
  { from: 450, to: 522, lines: ["Segundos después, el sistema confirma", "un segundo misil…"], scene: 3 },
  { from: 526, to: 628, lines: ["luego un tercero, un cuarto y un quinto."], scene: 3 },

  // Scene 4 — 0:21-0:29
  { from: 632, to: 720, lines: ["Su orden era clara:", "reportar el ataque de inmediato."], scene: 4 },
  { from: 724, to: 868, lines: ["Eso habría desatado una respuesta nuclear", "casi imposible de detener."], scene: 4 },

  // Scene 5 — 0:29-0:39
  { from: 872, to: 914, lines: ["Pero algo no cuadraba."], scene: 5 },
  { from: 918, to: 1020, lines: ["Si Estados Unidos empezaba una guerra nuclear,", "no lanzaría solo cinco misiles:"], scene: 5 },
  { from: 1024, to: 1064, lines: ["lanzaría cientos."], scene: 5 },
  { from: 1068, to: 1168, lines: ["Además, los radares terrestres", "aún no veían nada."], scene: 5 },

  // Scene 6 — 0:39-0:47
  { from: 1172, to: 1290, lines: ["Con apenas minutos para decidir,", "Petrov desobedeció al sistema."], scene: 6 },
  { from: 1294, to: 1408, lines: ["Levantó el teléfono", "y reportó una falsa alarma."], scene: 6 },

  // Scene 7 — 0:47-0:54
  { from: 1412, to: 1470, lines: ["Los siguientes minutos fueron eternos…"], scene: 7 },
  { from: 1474, to: 1516, lines: ["pero no cayó ningún misil."], scene: 7 },
  { from: 1520, to: 1618, lines: ["El satélite había confundido el reflejo del sol", "en las nubes con el fuego de los cohetes."], scene: 7 },

  // Scene 8 — 0:54-1:00
  { from: 1622, to: 1688, lines: ["No recibió medallas, y el caso", "fue ocultado durante años."], scene: 8 },
  { from: 1692, to: 1722, lines: ["Pero su decisión salvó al mundo."], scene: 8 },
  { from: 1730, to: 1800, lines: ["¿Habrías confiado en tu instinto", "o en la máquina?"], scene: 8, card: true },
];

export function sceneAt(frame: number): SceneSpan {
  for (const s of SCENES) if (frame >= s.from && frame < s.to) return s;
  return SCENES[SCENES.length - 1];
}

/** Local frame (0-based) inside the scene that owns `frame`. */
export function localFrame(frame: number): number {
  const s = sceneAt(frame);
  return frame - s.from;
}

// ---- scene 3: the five arcs ---------------------------------------------------------------
// Local frames of scene 3 when each arc starts drawing. Arc 1 is already complete (it appeared in scene 2).
export const S3_ARC_AT = [0, 76, 148, 181, 208];
export const S3_SHAKE_AT = 208; // local frame of the fifth arc -> slight camera shake (6.93 s into the scene)
export const S3_ARC_DRAW_FRAMES = 16;
export const S3_TO_RADAR = 76; // local cut: Petrov -> radar close-up (arc 2 starts drawing on the cut)
export const S3_BACK_TO_PETROV = 226; // local cut: radar -> Petrov reaction after the fifth arc

// ---- scene 4: countdown ------------------------------------------------------------------
export const S4_TIMER_START = 180; // 00:03:00 in seconds
export const S4_TIMER_END = 0;

// ---- scene 5: typographic contrast -------------------------------------------------------
export const S5A_END = 198; // local frame of scene 5: "5 vs CIENTOS" ends, hard cut to Petrov + ground radar (frame 1068)

// ---- scene 6: alarm dies, handset lifted ------------------------------------------------
export const S6_RED_OFF = 64; // 2.13 s: red beacon stops blinking
export const S6_BLUE_AT = 84; // 2.80 s: cold blue light takes over
export const S6_PICKUP = 126; // 4.20 s: hand reaches the handset
export const S6_LIFT_END = 150; // 5.00 s: handset at the ear -> cut to Petrov
export const S6_CUT = 150;

// ---- scene 7: orbit diagram --------------------------------------------------------------
export const S7_CUT = 90; // 3.00 s: calm silhouette -> orbit diagram
export const S7_RAY0 = 14; // local frames of the diagram when the sun ray leaves the sun
export const S7_HIT_CLOUD = 44; // sun ray reaches the clouds
export const S7_HIT_SAT = 70; // reflected ray reaches the satellite
export const S7_FALSE_FIRE = 80; // satellite flags the reflection as rocket fire

// ---- scene 8: final card -----------------------------------------------------------------
export const S8_CARD = 1722; // global frame: question card rises in (local 102 = 3.4 s), question text lands at 1728

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => {
  const u = clamp01(x);
  return u * u * (3 - 2 * u);
};
export const easeOut = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
export const ramp = (x: number, a: number, b: number) => clamp01((x - a) / (b - a));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smoothRamp = (x: number, a: number, b: number) => smooth(ramp(x, a, b));
