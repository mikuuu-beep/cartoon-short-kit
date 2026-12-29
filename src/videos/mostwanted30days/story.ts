// Guion final, fases, frames exactos, marcador fijo (HUD) y recorridos de cámara
// para "MostWanted30Days" (1920x1080, 30 fps, 8:40 = 15600 frames).
import type { CameraStop } from "../shared/cameraKit";

export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;
export const TOTAL_FRAMES = 15600; // 8:40 exactos

export type PhaseId = "intro" | "ch1" | "ch2" | "ch3" | "ch4" | "ch5" | "ch6" | "outro";
export type StatusColor = "red" | "amber" | "yellow" | "cold";

export type PhaseSpan = {
  id: PhaseId;
  label: string;
  title: string;
  from: number;
  to: number;
  durationInFrames: number;
  day: number;
  cash: number;
  captureChance: number;
  statusColor: StatusColor;
};

export const PHASES: PhaseSpan[] = [
  {
    id: "intro",
    label: "INTRO",
    title: "ALERTA GLOBAL",
    from: 0,
    to: 1500, // 0:00–0:50 (1500f)
    durationInFrames: 1500,
    day: 1,
    cash: 40,
    captureChance: 92,
    statusColor: "red",
  },
  {
    id: "ch1",
    label: "CAPÍTULO 1 · DÍA 1",
    title: "DÍA 1 · LA TRAMPA",
    from: 1500,
    to: 3600, // 0:50–2:00 (2100f)
    durationInFrames: 2100,
    day: 1,
    cash: 40,
    captureChance: 92,
    statusColor: "red",
  },
  {
    id: "ch2",
    label: "CAPÍTULO 2 · DÍA 3",
    title: "DÍA 3 · CAZA SILENCIOSA",
    from: 3600,
    to: 5700, // 2:00–3:10 (2100f)
    durationInFrames: 2100,
    day: 3,
    cash: 12,
    captureChance: 78,
    statusColor: "red",
  },
  {
    id: "ch3",
    label: "CAPÍTULO 3 · DÍA 7",
    title: "DÍA 7 · TODOS TE BUSCAN",
    from: 5700,
    to: 7950, // 3:10–4:25 (2250f)
    durationInFrames: 2250,
    day: 7,
    cash: 6,
    captureChance: 84,
    statusColor: "red",
  },
  {
    id: "ch4",
    label: "CAPÍTULO 4 · DÍA 14",
    title: "DÍA 14 · FUERA DE LA RED",
    from: 7950,
    to: 10050, // 4:25–5:35 (2100f)
    durationInFrames: 2100,
    day: 14,
    cash: 3,
    captureChance: 41,
    statusColor: "cold",
  },
  {
    id: "ch5",
    label: "CAPÍTULO 5 · DÍA 21",
    title: "DÍA 21 · UN REFUGIO",
    from: 10050,
    to: 12600, // 5:35–7:00 (2550f)
    durationInFrames: 2550,
    day: 21,
    cash: 0,
    captureChance: 37,
    statusColor: "amber",
  },
  {
    id: "ch6",
    label: "CAPÍTULO 6 · DÍA 30",
    title: "DÍA 30 · LA PROMESA",
    from: 12600,
    to: 14850, // 7:00–8:15 (2250f)
    durationInFrames: 2250,
    day: 30,
    cash: 0,
    captureChance: 9,
    statusColor: "cold",
  },
  {
    id: "outro",
    label: "CIERRE",
    title: "¿HABRÍAS LLAMADO?",
    from: 14850,
    to: 15600, // 8:15–8:40 (750f)
    durationInFrames: 750,
    day: 30,
    cash: 0,
    captureChance: 100,
    statusColor: "red",
  },
];

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const ramp = (v: number, a: number, b: number) => clamp01((v - a) / (b - a));
export const smooth = (v: number, a: number, b: number) => {
  const c = ramp(v, a, b);
  return c * c * (3 - 2 * c);
};

export function phaseAt(frame: number): PhaseSpan {
  for (const p of PHASES) {
    if (frame >= p.from && frame < p.to) return p;
  }
  return PHASES[PHASES.length - 1];
}

// ---------------------------------------------------------------------------
// Eventos clave (frames globales)
// ---------------------------------------------------------------------------
// Intro: overlay breve de mensaje -> respuesta
export const INTRO_MSG_FROM = 420;
export const INTRO_REPLY_FROM = 720;
export const INTRO_MSG_TO = 1040;
export const INTRO_MSG_TEXT = "¿Eres tú? Dime que vas a estar en mi cumpleaños";
export const INTRO_REPLY_TEXT = "Lo prometo";

// Capítulo 1: pausa visual seca de 0.5s (15 frames) al abrir puertas del camión de yogur
export const CH1_TRUCK_OPEN_FROM = 2340;
export const CH1_TRUCK_OPEN_TO = 2400;
export const CH1_YOGURT_PAUSE_FROM = 2400;
export const CH1_YOGURT_PAUSE_TO = 2415; // 15 frames = 0.5 s exactos
export const CH1_YOGURT_CARD_TO = 2640;
export const CH1_YOGURT_TEXT = "UN CAMIÓN LLENO DE YOGUR";
export const CH1_TV_HEADLINE_FROM = 3120;
export const CH1_TV_HEADLINE_TEXT = "El sospechoso no está. Pero encontramos sus fotos";

// Capítulo 2: cajero bloqueado
export const CH2_ATM_FROM = 3720;
export const CH2_ATM_TO = 4450;
export const CH2_ATM_TEXT = "CUENTA BLOQUEADA";

// Capítulo 3: niebla + shake leve + mercado + Fundación Arven
export const CH3_SHAKE_TIMES_SEC = [196, 214, 232, 248];
export const CH3_MARKET_FROM = 6650;
export const CH3_ARVEN_FROM = 7020;
export const CH3_ARVEN_TO = 7620;
export const CH3_ARVEN_TEXT = "FUNDACIÓN ARVEN";

// Capítulo 4: mapa 3D apagándose por zonas + camino rural
export const CH4_ROAD_FROM = 8940;

// Capítulo 5: refugio cálido de Rosa, periódico $100M y calendario "Faltan 4 días"
export const CH5_PAPER_FROM = 10680;
export const CH5_PAPER_TO = 11380;
export const CH5_CALENDAR_FROM = 11700;
export const CH5_CALENDAR_TO = 12360;
export const CH5_CALENDAR_TEXT = "Faltan 4 días";

// Capítulo 6: duda 9% -> 8% amarillo titilando, 2s de silencio (60f), salto a 100% rojo
export const CH6_DOUBT_FROM = 14040; // inicio de duda sobre el calendario con círculo
export const CH6_SILENCE_FROM = 14460; // 2 segundos exactos de silencio antes del 100%
export const CH6_SILENCE_TO = 14520; // 14460 + 60 = 14520
export const CH6_BREACH_FRAME = 14520; // salto a 100% rojo + luces policía + screen shake
export const CH6_BREACH_SEC = CH6_BREACH_FRAME / FPS;
export const OUTRO_FROM = 14850;

// ---------------------------------------------------------------------------
// Estado en vivo del marcador fijo (DÍA X · $XX · XX %)
// ---------------------------------------------------------------------------
export type HudState = {
  day: number;
  cash: number;
  captureChance: number;
  statusColor: StatusColor;
  blink: boolean;
  isDoubt: boolean;
  isBreach: boolean;
  displayText: string;
};

export function hudStateAt(frame: number): HudState {
  const phase = phaseAt(frame);
  let day = phase.day;
  let cash = phase.cash;
  let captureChance = phase.captureChance;
  let statusColor: StatusColor = phase.statusColor;
  let blink = false;
  let isDoubt = false;
  let isBreach = false;

  if (frame >= CH6_DOUBT_FROM && frame < CH6_BREACH_FRAME) {
    // Duda en el Día 30: baja de 9 % a 8 % titilando en amarillo
    captureChance = 8;
    statusColor = "yellow";
    blink = true;
    isDoubt = true;
  } else if (frame >= CH6_BREACH_FRAME) {
    // Salto seco a 100 % rojo (se mantiene hasta el final del cierre)
    day = 30;
    cash = 0;
    captureChance = 100;
    statusColor = "red";
    blink = frame < CH6_BREACH_FRAME + 90;
    isBreach = true;
  }

  return {
    day,
    cash,
    captureChance,
    statusColor,
    blink,
    isDoubt,
    isBreach,
    displayText: `DÍA ${day} · $${cash} · ${captureChance} %`,
  };
}

// ---------------------------------------------------------------------------
// Subtítulos / frases clave (cambios secos, sin fades largos)
// ---------------------------------------------------------------------------
export type CaptionTone = "white" | "yellow" | "red" | "amber";
export type CaptionCue = {
  from: number;
  to: number;
  text: string;
  tone: CaptionTone;
  phase: PhaseId;
};

export const CAPTIONS: CaptionCue[] = [
  // Intro (0–1500)
  { from: 30, to: 410, text: "TODOS LOS CELULARES SUENAN A LA VEZ", tone: "red", phase: "intro" },
  { from: 1050, to: 1490, text: "LA GENTE EN LA CALLE YA SABE TU CARA", tone: "white", phase: "intro" },

  // Capítulo 1 · Día 1 (1500–3600)
  { from: 1520, to: 2040, text: "APAGAS EL TELÉFONO. PERO LA SEÑAL SIGUE SALIENDO.", tone: "red", phase: "ch1" },
  { from: 2040, to: 2390, text: "UN CAMIÓN DE REPARTO. TU ÚNICA SALIDA.", tone: "white", phase: "ch1" },
  { from: 2650, to: 3110, text: "NADIE TE VIO SUBIR. NADIE TE VIO BAJAR.", tone: "white", phase: "ch1" },
  { from: 3120, to: 3590, text: "EL SOSPECHOSO NO ESTÁ. PERO ENCONTRAMOS SUS FOTOS", tone: "yellow", phase: "ch1" },

  // Capítulo 2 · Día 3 (3600–5700)
  { from: 3630, to: 4220, text: "TU DINERO DESAPARECE ANTES DE QUE AMANEZCA", tone: "red", phase: "ch2" },
  { from: 4220, to: 4920, text: "UNA CÁMARA BARRE LA ACERA CADA CUATRO SEGUNDOS", tone: "white", phase: "ch2" },
  { from: 4920, to: 5698, text: "CAMBIAS EL PASO. CAMBIAS LA POSTURA. NO MIRES ATRÁS.", tone: "yellow", phase: "ch2" },

  // Capítulo 3 · Día 7 (5700–7950)
  { from: 5730, to: 6640, text: "EN LA NIEBLA, CADA PANTALLA TE ESTÁ GRABANDO", tone: "white", phase: "ch3" },
  { from: 6640, to: 7160, text: "UN MERCADO RUIDOSO. UNA SELFIE EN UN CAFÉ.", tone: "white", phase: "ch3" },
  { from: 7160, to: 7940, text: "LA FUNDACIÓN ARVEN YA PUSO TU NOMBRE EN PORTADA", tone: "red", phase: "ch3" },

  // Capítulo 4 · Día 14 (7950–10050)
  { from: 7980, to: 8940, text: "DOS SEMANAS DESPUÉS, TE APAGAS DEL MAPA", tone: "white", phase: "ch4" },
  { from: 8940, to: 9540, text: "CAMINO RURAL. SIN LUCES. SIN CÁMARAS.", tone: "white", phase: "ch4" },
  { from: 9540, to: 10040, text: "PAN, AGUA Y UN RECORTE DE PERIÓDICO", tone: "amber", phase: "ch4" },

  // Capítulo 5 · Día 21 (10050–12600)
  { from: 10080, to: 10670, text: "AFUERA LLUEVE. ADENTRO, AL FIN, HAY CALOR.", tone: "amber", phase: "ch5" },
  { from: 10670, to: 11380, text: "EL PERIÓDICO SUBE LA RECOMPENSA A $100M", tone: "yellow", phase: "ch5" },
  { from: 11380, to: 12020, text: "UN TELÉFONO VIEJO EN EL MOSTRADOR DE ROSA", tone: "amber", phase: "ch5" },
  { from: 12020, to: 12590, text: "EL CALENDARIO LO DICE CLARO: FALTAN 4 DÍAS", tone: "yellow", phase: "ch5" },

  // Capítulo 6 · Día 30 (12600–14850)
  { from: 12630, to: 13520, text: "SOLO LA PANTALLA ILUMINA TU CARA", tone: "white", phase: "ch6" },
  { from: 13520, to: 14030, text: "MIRAS EL DÍA EN CÍRCULO. QUEDA UN ÚLTIMO NÚMERO.", tone: "white", phase: "ch6" },
  { from: 14040, to: 14455, text: "¿Y SI NO LLAMAS? LA PROBABILIDAD BAJA A 8 %...", tone: "yellow", phase: "ch6" },
  // 14460–14520: 2 segundos de silencio absoluto (sin subtítulo)
  { from: 14520, to: 14845, text: "DEMASIADO TARDE. TE ENCONTRARON.", tone: "red", phase: "ch6" },

  // Cierre (14850–15600)
  { from: 14860, to: 15580, text: "¿HABRÍAS LLAMADO PARA CUMPLIR LA PROMESA?", tone: "red", phase: "outro" },
];

export function captionAt(frame: number): CaptionCue | undefined {
  return CAPTIONS.find((c) => frame >= c.from && frame < c.to);
}

// ---------------------------------------------------------------------------
// Recorrido de cámara 16:9 (usando evalCameraPath de shared/cameraKit.ts)
// ---------------------------------------------------------------------------
export const CAMERA_STOPS: CameraStop[] = [
  // INTRO (0–50s)
  { t: 0, p: [0.4, 1.55, 4.4], look: [0, 1.25, 0], fov: 50, creep: 0.04 },
  { t: 18, p: [1.6, 1.65, 3.6], look: [0, 1.2, 0], fov: 50, move: 10, via: [2.0, 1.8, 2.2] },
  { t: 38, p: [-2.4, 2.1, 6.2], look: [0, 1.35, -0.4], fov: 56, move: 12, creep: -0.05 },

  // CAP 1 · DÍA 1 (50–120s)
  { t: 50, p: [1.8, 1.5, 4.2], look: [0.2, 1.2, 0], fov: 52, move: 0, creep: 0.03 },
  { t: 68, p: [3.4, 2.3, 6.0], look: [0.6, 1.8, -1.6], fov: 54, move: 12 },
  // Camión de reparto abriendo puertas (2340–2415 => 78–80.5s)
  { t: 78, p: [0.3, 1.55, 3.8], look: [0, 1.35, -1.8], fov: 48, move: 0 },
  { t: 88, p: [-0.2, 1.45, 2.6], look: [0, 1.3, -2.0], fov: 46, move: 4 },
  // Frente a pantallas de TV (3120 => 104s)
  { t: 104, p: [0.8, 1.6, 4.0], look: [0, 1.45, -3.5], fov: 50, move: 0, creep: 0.04 },

  // CAP 2 · DÍA 3 (120–190s)
  { t: 120, p: [-2.85, 1.72, 4.35], look: [-1.5, 1.35, -1.25], fov: 52, move: 0, creep: 0.02 },
  { t: 145, p: [1.1, 2.45, 5.95], look: [0.1, 1.25, -0.75], fov: 54, move: 14 },
  { t: 168, p: [2.8, 1.45, 4.2], look: [0, 1.2, 0.2], fov: 50, move: 12, creep: -0.02 },

  // CAP 3 · DÍA 7 (190–265s)
  { t: 190, p: [0.0, 1.7, 6.4], look: [0, 1.25, -0.5], fov: 54, move: 0, creep: 0.03 },
  { t: 222, p: [-3.2, 2.0, 5.6], look: [0.2, 1.2, -1.0], fov: 54, move: 18 },
  { t: 248, p: [2.5, 1.65, 4.4], look: [-0.4, 1.25, -0.8], fov: 50, move: 14 },

  // CAP 4 · DÍA 14 (265–335s)
  { t: 265, p: [0.0, 5.2, 6.8], look: [0, 0.2, 0], fov: 50, move: 0, creep: 0.02 },
  { t: 298, p: [0.8, 1.5, 5.2], look: [0, 1.1, -1.5], fov: 52, move: 0, creep: 0.03 },
  { t: 318, p: [1.55, 1.38, 3.8], look: [0.25, 0.72, -0.3], fov: 46, move: 10 },

  // CAP 5 · DÍA 21 — REFUGIO CÁLIDO DE ROSA (335–420s)
  { t: 335, p: [0.4, 1.65, 4.5], look: [0, 1.35, -1.0], fov: 50, move: 0, creep: 0.02 },
  { t: 362, p: [-1.4, 1.55, 3.2], look: [0.4, 1.2, -1.2], fov: 46, move: 12 },
  // Calendario "Faltan 4 días" + teléfono viejo en el mostrador (protagonista fuera del borde izquierdo)
  { t: 392, p: [1.55, 1.55, 2.25], look: [1.15, 1.38, -1.8], fov: 40, move: 10 },

  // CAP 6 · DÍA 30 — LA PROMESA (420–495s)
  { t: 420, p: [-1.1, 1.45, 2.75], look: [0, 1.32, 0], fov: 46, move: 0, creep: 0.015 },
  // Plano del calendario con el día encerrado en círculo (duda 9% -> 8% amarillo)
  { t: 468, p: [1.78, 1.58, -0.1], look: [1.78, 1.58, -1.98], fov: 36, move: 6 },
  // Golpe de luces policiales rojas y azules en la ventana (14520f = 484s)
  { t: 484, p: [-0.8, 1.55, 3.6], look: [0, 1.35, -1.2], fov: 54, move: 0, creep: -0.04 },

  // CIERRE (495–520s): zoom out lento del actor rodeado de puntos rojos cerrándose
  { t: 495, p: [0.0, 2.6, 5.2], look: [0, 0.9, 0], fov: 52, move: 0 },
  { t: 520, p: [0.0, 8.8, 12.6], look: [0, 0.4, 0], fov: 56, move: 25 },
];
