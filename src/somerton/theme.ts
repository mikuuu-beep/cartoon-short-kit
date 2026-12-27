// Shared palette + typography for the Somerton noir documentary. Fonts are the bundled faces in public/fonts
// (loaded in fonts.ts with the same FontFace pattern as src/videos/petrov/fonts.ts). Typewriter text uses the
// system monospace stack (Courier New / Liberation Mono / DejaVu Sans Mono) for the police-file look.
export const COLORS = {
  black: "#04070c",
  navy: "#07111c",
  navy2: "#0c1c2c",
  navy3: "#12293d",
  sea: "#0d2133",
  seaHi: "#1f4059",
  dawn: "#d99a5b",
  dawnHi: "#f3bd7a",
  amber: "#ffb45c",
  amberHot: "#ffd590",
  amberDim: "#a86a2c",
  lead: "#5d6878",
  leadHi: "#93a0b2",
  leadDim: "#39424f",
  uv: "#6a74ff",
  uvHi: "#a98bff",
  uvDeep: "#2d2b8f",
  red: "#9b1c1c",
  redHi: "#d23a2e",
  redDeep: "#5a0f12",
  paper: "#e9e0cc",
  paperDim: "#bdb29a",
  ivory: "#f4eee2",
  ink: "#16140f",
  skin: "#b89a80",
} as const;

export const FONT_TITLE = '"SomertonSans", "Arial Narrow", Arial, sans-serif';
export const FONT_BLACK = '"SomertonBlack", "Arial Black", Arial, sans-serif';
export const FONT_NARROW = '"SomertonNarrow", "Arial Narrow", Arial, sans-serif';
export const FONT_UI = '"SomertonUI", "Segoe UI", Arial, sans-serif';
export const FONT_DISPLAY = '"SomertonAnton", Impact, "Arial Black", sans-serif';
export const FONT_TYPE = '"Courier New", "Liberation Mono", "DejaVu Sans Mono", Consolas, monospace';

/** Canvas font strings for in-world textures (3D labels, tickets, reports). */
export const canvasFont = (weight: number | string, px: number, family: string) => `${weight} ${px}px ${family}`;

export const TYPEWRITER = { fontFamily: FONT_TYPE, fontWeight: 700 } as const;
