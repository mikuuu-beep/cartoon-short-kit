// Lightweight Three.js building kit for the Somerton documentary.
// Everything is low-poly primitives + canvas textures + a handful of lights: no shadow maps, no heavy shaders, so a
// Tesla T4 in Colab renders 1080p comfortably. Sets are built once per chapter and toggled with `group.visible`.
import * as THREE from "three";
import { COLORS } from "./theme";

export type Vec3 = [number, number, number];

// ------------------------------------------------------------------------------------------------ canvas textures
export function makeCanvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function setSpacing(ctx: CanvasRenderingContext2D, px: number) {
  try {
    (ctx as unknown as { letterSpacing: string }).letterSpacing = `${px}px`;
  } catch {
    /* older Chromium: ignore */
  }
}

export function fitFont(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, startPx: number, family: string, weight: number | string = 700, minPx = 12): number {
  let px = startPx;
  ctx.font = `${weight} ${px}px ${family}`;
  while (px > minPx && ctx.measureText(text).width > maxWidth) {
    px -= Math.max(1, Math.round(px * 0.045));
    ctx.font = `${weight} ${px}px ${family}`;
  }
  return px;
}

function noise(ctx: CanvasRenderingContext2D, w: number, h: number, count: number, alpha = 0.05, seed = 7) {
  let s = seed;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  for (let i = 0; i < count; i++) {
    const v = rnd() > 0.5 ? 255 : 0;
    ctx.fillStyle = `rgba(${v},${v},${v},${alpha * rnd()})`;
    ctx.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2.2, 1 + rnd() * 2.2);
  }
}

export type TextCardOpts = {
  w?: number;
  h?: number;
  bg?: string;
  fg?: string;
  size?: number;
  family?: string;
  weight?: number | string;
  border?: string | null;
  padding?: number;
  align?: CanvasTextAlign;
  spacing?: number;
  sub?: string;
  subColor?: string;
  subSize?: number;
  stamp?: string;
  stampColor?: string;
  paperNoise?: boolean;
};

/** Flat card / evidence label / paper slip with one main line + optional subtitle + optional stamp. */
export function textCardTexture(text: string, o: TextCardOpts = {}): THREE.CanvasTexture {
  const w = o.w ?? 512;
  const h = o.h ?? 256;
  return makeCanvasTexture(w, h, (ctx) => {
    ctx.fillStyle = o.bg ?? COLORS.paper;
    ctx.fillRect(0, 0, w, h);
    if (o.paperNoise !== false) {
      noise(ctx, w, h, 320, 0.06, text.length * 7 + 3);
      // faint ruled lines for the police-file feel
      ctx.strokeStyle = "rgba(40,34,24,0.07)";
      ctx.lineWidth = 2;
      for (let y = h * 0.2; y < h; y += h * 0.14) {
        ctx.beginPath();
        ctx.moveTo(w * 0.06, y);
        ctx.lineTo(w * 0.94, y);
        ctx.stroke();
      }
    }
    if (o.border !== null) {
      ctx.strokeStyle = o.border ?? "rgba(40,34,24,0.35)";
      ctx.lineWidth = Math.max(3, w * 0.008);
      ctx.strokeRect(w * 0.02, h * 0.03, w * 0.96, h * 0.94);
    }
    const pad = o.padding ?? w * 0.08;
    const family = o.family ?? "SomertonNarrow, Arial Narrow, Arial, sans-serif";
    const weight = o.weight ?? 700;
    const mainSize = o.size ?? h * 0.3;
    const hasSub = Boolean(o.sub);
    ctx.textAlign = o.align ?? "center";
    ctx.textBaseline = "middle";
    setSpacing(ctx, o.spacing ?? 0);
    const px = fitFont(ctx, text, w - pad * 2, mainSize, family, weight);
    ctx.font = `${weight} ${px}px ${family}`;
    ctx.fillStyle = o.fg ?? COLORS.ink;
    const mainY = hasSub ? h * 0.42 : h * 0.52;
    ctx.fillText(text, ctx.textAlign === "center" ? w / 2 : pad, mainY);
    if (hasSub) {
      const sSize = o.subSize ?? Math.min(px * 0.46, h * 0.13);
      const sPx = fitFont(ctx, o.sub!, w - pad * 2, sSize, family, 700);
      ctx.font = `700 ${sPx}px ${family}`;
      ctx.fillStyle = o.subColor ?? o.fg ?? COLORS.ink;
      ctx.fillText(o.sub!, ctx.textAlign === "center" ? w / 2 : pad, h * 0.72);
    }
    if (o.stamp) {
      ctx.save();
      ctx.translate(w * 0.76, h * 0.2);
      ctx.rotate(-0.16);
      const sp = fitFont(ctx, o.stamp, w * 0.5, h * 0.16, "Courier New, monospace", 700);
      ctx.font = `700 ${sp}px "Courier New", monospace`;
      ctx.strokeStyle = o.stampColor ?? COLORS.red;
      ctx.fillStyle = o.stampColor ?? COLORS.red;
      ctx.lineWidth = Math.max(2, sp * 0.08);
      ctx.strokeRect(-ctx.measureText(o.stamp).width / 2 - 10, -sp * 0.7, ctx.measureText(o.stamp).width + 20, sp * 1.4);
      ctx.fillText(o.stamp, 0, 0);
      ctx.restore();
    }
    setSpacing(ctx, 0);
  });
}

export type DocOpts = {
  w?: number;
  h?: number;
  header: string;
  meta?: string;
  lines?: string[];
  footer?: string;
  stamp?: string;
  stampColor?: string;
  bg?: string;
  fg?: string;
  accent?: string;
  highlight?: { line: number; text: string; color?: string };
};

/** A typed police / autopsy / forensic report sheet. */
export function docTexture(o: DocOpts): THREE.CanvasTexture {
  const w = o.w ?? 640;
  const h = o.h ?? 860;
  return makeCanvasTexture(w, h, (ctx) => {
    const bg = o.bg ?? COLORS.paper;
    const fg = o.fg ?? "#1d1a14";
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    noise(ctx, w, h, 480, 0.07, 11);
    ctx.strokeStyle = "rgba(40,34,24,0.12)";
    ctx.lineWidth = 2;
    for (let y = h * 0.06; y < h * 0.95; y += h * 0.035) {
      ctx.beginPath();
      ctx.moveTo(w * 0.06, y);
      ctx.lineTo(w * 0.94, y);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(40,34,24,0.35)";
    ctx.lineWidth = 4;
    ctx.strokeRect(w * 0.035, h * 0.025, w * 0.93, h * 0.95);
    // accent margin line
    const accent = o.accent ?? COLORS.red;
    ctx.fillStyle = accent;
    ctx.fillRect(w * 0.035, h * 0.025, 14, h * 0.95);

    const left = w * 0.11;
    const right = w * 0.9;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    // header
    ctx.fillStyle = fg;
    const hp = fitFont(ctx, o.header, right - left, h * 0.062, "SomertonSans, Arial Narrow, sans-serif", 800);
    ctx.font = `800 ${hp}px "SomertonSans", "Arial Narrow", Arial, sans-serif`;
    ctx.fillText(o.header, left, h * 0.1);
    ctx.fillStyle = accent;
    ctx.fillRect(left, h * 0.145, right - left, 5);
    if (o.meta) {
      ctx.fillStyle = "rgba(29,26,20,0.72)";
      const mp = fitFont(ctx, o.meta, right - left, h * 0.03, "Courier New, monospace", 700);
      ctx.font = `700 ${mp}px "Courier New", monospace`;
      ctx.fillText(o.meta, left, h * 0.185);
    }
    // body lines (typewriter)
    let y = h * 0.255;
    const bodySize = h * 0.032;
    const step = h * 0.06;
    (o.lines ?? []).forEach((line, i) => {
      const hl = o.highlight && o.highlight.line === i;
      ctx.fillStyle = hl ? (o.highlight!.color ?? COLORS.red) : "rgba(29,26,20,0.9)";
      const p = fitFont(ctx, line, right - left, hl ? bodySize * 1.2 : bodySize, "Courier New, monospace", 700);
      ctx.font = `700 ${p}px "Courier New", monospace`;
      ctx.fillText(line, left, y);
      y += step;
    });
    if (o.stamp) {
      const p = fitFont(ctx, o.stamp, w * 0.56, h * 0.085, "Courier New, monospace", 700);
      ctx.save();
      ctx.translate(w * 0.58, h * 0.78);
      ctx.rotate(-0.14);
      ctx.font = `700 ${p}px "Courier New", monospace`;
      ctx.strokeStyle = o.stampColor ?? COLORS.red;
      ctx.fillStyle = o.stampColor ?? COLORS.red;
      ctx.lineWidth = Math.max(4, p * 0.09);
      const tw = ctx.measureText(o.stamp).width;
      ctx.strokeRect(-tw / 2 - 18, -p * 0.72, tw + 36, p * 1.44);
      ctx.textAlign = "center";
      ctx.fillText(o.stamp, 0, 0);
      ctx.restore();
    }
    if (o.footer) {
      ctx.fillStyle = "rgba(29,26,20,0.6)";
      ctx.font = `700 ${h * 0.024}px "Courier New", monospace`;
      ctx.textAlign = "left";
      ctx.fillText(o.footer, left, h * 0.925);
    }
  });
}

export function gradientTexture(stops: Array<[number, string]>, horizontal = false): THREE.CanvasTexture {
  const w = horizontal ? 512 : 16;
  const h = horizontal ? 16 : 512;
  return makeCanvasTexture(w, h, (ctx) => {
    const g = horizontal ? ctx.createLinearGradient(0, 0, w, 0) : ctx.createLinearGradient(0, 0, 0, h);
    for (const [off, col] of stops) g.addColorStop(off, col);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

const radialCache = new Map<string, THREE.CanvasTexture>();
/** Soft radial glow (white-hot core fading to transparent), tinted at use time through SpriteMaterial.color. */
export function radialTexture(): THREE.CanvasTexture {
  const hit = radialCache.get("glow");
  if (hit) return hit;
  const tex = makeCanvasTexture(256, 256, (ctx) => {
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.22, "rgba(255,255,255,0.72)");
    g.addColorStop(0.55, "rgba(255,255,255,0.22)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  });
  radialCache.set("glow", tex);
  return tex;
}

// ------------------------------------------------------------------------------------------------ materials / meshes
export type StdOpts = {
  roughness?: number;
  metalness?: number;
  emissive?: string;
  emissiveIntensity?: number;
  transparent?: boolean;
  opacity?: number;
  map?: THREE.Texture | null;
  side?: THREE.Side;
  flat?: boolean;
};

export function std(color: string | number, o: StdOpts = {}): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: o.roughness ?? 0.82,
    metalness: o.metalness ?? 0.0,
    emissive: o.emissive ?? "#000000",
    emissiveIntensity: o.emissiveIntensity ?? 0,
    transparent: o.transparent ?? false,
    opacity: o.opacity ?? 1,
    map: o.map ?? null,
    side: o.side ?? THREE.FrontSide,
    flatShading: o.flat ?? false,
  });
}

export function basic(color: string | number, o: { transparent?: boolean; opacity?: number; map?: THREE.Texture | null; additive?: boolean; side?: THREE.Side; depthWrite?: boolean; fog?: boolean } = {}): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    color,
    transparent: o.transparent ?? false,
    opacity: o.opacity ?? 1,
    map: o.map ?? null,
    blending: o.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    side: o.side ?? THREE.FrontSide,
    depthWrite: o.depthWrite ?? true,
    fog: o.fog ?? true,
  });
}

export function addBox(parent: THREE.Object3D, w: number, h: number, d: number, mat: THREE.Material, pos: Vec3, rot?: Vec3): THREE.Mesh;
export function addBox(parent: THREE.Object3D, size: Vec3, mat: THREE.Material, pos: Vec3, rot?: Vec3): THREE.Mesh;
export function addBox(
  parent: THREE.Object3D,
  a: number | Vec3,
  b: number | THREE.Material,
  c: number | Vec3,
  d?: THREE.Material | Vec3,
  e?: Vec3,
  f?: Vec3
): THREE.Mesh {
  let w: number, h: number, dep: number, mat: THREE.Material, pos: Vec3, rot: Vec3 | undefined;
  if (Array.isArray(a)) {
    [w, h, dep] = a;
    mat = b as THREE.Material;
    pos = c as Vec3;
    rot = d as Vec3 | undefined;
  } else {
    w = a;
    h = b as number;
    dep = c as number;
    mat = d as THREE.Material;
    pos = e as Vec3;
    rot = f;
  }
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, dep), mat);
  m.position.set(pos[0], pos[1], pos[2]);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  parent.add(m);
  return m;
}

export function addCyl(parent: THREE.Object3D, rTop: number, rBot: number, h: number, mat: THREE.Material, pos: Vec3, rot?: Vec3, seg = 16, open = false): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg, 1, open), mat);
  m.position.set(pos[0], pos[1], pos[2]);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  parent.add(m);
  return m;
}

export function addSphere(parent: THREE.Object3D, r: number, mat: THREE.Material, pos: Vec3, scale?: Vec3, seg = 18): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(8, Math.round(seg * 0.65))), mat);
  m.position.set(pos[0], pos[1], pos[2]);
  if (scale) m.scale.set(scale[0], scale[1], scale[2]);
  parent.add(m);
  return m;
}

export function addPlane(parent: THREE.Object3D, w: number, h: number, mat: THREE.Material, pos: Vec3, rot?: Vec3): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(pos[0], pos[1], pos[2]);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  parent.add(m);
  return m;
}

/** Flat paper sheet / label lying on a surface (rotated -PI/2 around X by default). */
export function addSheet(parent: THREE.Object3D, w: number, h: number, tex: THREE.Texture | null, pos: Vec3, color: string | number = "#ffffff", rot?: Vec3, opts: { emissive?: string; emissiveIntensity?: number; roughness?: number } = {}): THREE.Mesh {
  const mat = new THREE.MeshStandardMaterial({
    color,
    map: tex,
    roughness: opts.roughness ?? 0.92,
    metalness: 0,
    side: THREE.DoubleSide,
    emissive: opts.emissive ?? "#000000",
    emissiveIntensity: opts.emissiveIntensity ?? 0,
  });
  return addPlane(parent, w, h, mat, pos, rot ?? [-Math.PI / 2, 0, 0]);
}

/** Soft additive light pool / glow sprite. */
export function addGlow(parent: THREE.Object3D, color: string, size: number, pos: Vec3, opacity = 0.6): THREE.Sprite {
  const mat = new THREE.SpriteMaterial({
    map: radialTexture(),
    color,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(size, size, 1);
  sp.position.set(pos[0], pos[1], pos[2]);
  parent.add(sp);
  return sp;
}

/** Fake soft contact shadow (cheap radial dark decal; no shadow maps needed). */
export function addBlobShadow(parent: THREE.Object3D, w: number, d: number, pos: Vec3, opacity = 0.55, rotY = 0): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    map: radialTexture(),
    color: "#000000",
    transparent: true,
    opacity,
    depthWrite: false,
    fog: false,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
  m.rotation.x = -Math.PI / 2;
  m.rotation.z = rotY;
  m.position.set(pos[0], pos[1], pos[2]);
  parent.add(m);
  return m;
}

// ------------------------------------------------------------------------------------------------ recurring props
export function makeMagnifier(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const brass = std("#b08d4f", { metalness: 0.75, roughness: 0.32 });
  const dark = std("#2a1a12", { roughness: 0.55 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.032, 12, 32), brass);
  g.add(ring);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: "#bcd8ef",
    roughness: 0.08,
    metalness: 0,
    transparent: true,
    opacity: 0.26,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.16, 32), glassMat);
  glass.position.z = 0.004;
  g.add(glass);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.036, 0.5, 12), dark);
  handle.position.set(0, -0.44, 0);
  g.add(handle);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.05, 12), brass);
  collar.position.set(0, -0.19, 0);
  g.add(collar);
  g.scale.setScalar(scale);
  return g;
}

export type LampColor = "amber" | "cold" | "uv" | "red";

const LAMP_HEX: Record<LampColor, { bulb: string; light: string }> = {
  amber: { bulb: "#ffc978", light: "#ffb058" },
  cold: { bulb: "#cfe4ff", light: "#9fc4ff" },
  uv: { bulb: "#9a8cff", light: "#6a6cff" },
  red: { bulb: "#ff8a6e", light: "#d23a2e" },
};

export type DeskLamp = {
  group: THREE.Group;
  light: THREE.PointLight;
  bulbMat: THREE.MeshBasicMaterial;
  glow: THREE.Sprite;
  shadeMat: THREE.MeshStandardMaterial;
};

/** Articulated desk lamp with its own point light, emissive bulb and additive halo. */
export function makeDeskLamp(kind: LampColor, intensity = 26, distance = 9): DeskLamp {
  const hex = LAMP_HEX[kind];
  const group = new THREE.Group();
  const bodyMat = std("#1a1e26", { metalness: 0.55, roughness: 0.42 });
  const shadeMat = std("#232833", { metalness: 0.35, roughness: 0.5, side: THREE.DoubleSide });
  addCyl(group, 0.24, 0.3, 0.06, bodyMat, [0, 0.03, 0], undefined, 20);
  addCyl(group, 0.03, 0.035, 1.05, bodyMat, [0.0, 0.58, 0], undefined, 10);
  addCyl(group, 0.028, 0.028, 0.52, bodyMat, [0.18, 1.16, 0], [0, 0, -1.02], 10);
  // shade: cone opening downward
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.4, 22, 1, true), shadeMat);
  shade.position.set(0.42, 1.2, 0);
  shade.rotation.z = 0.28;
  group.add(shade);
  const bulbMat = new THREE.MeshBasicMaterial({ color: hex.bulb, fog: false });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 10), bulbMat);
  bulb.position.set(0.44, 1.05, 0);
  group.add(bulb);
  const glow = addGlow(group, hex.light, 1.5, [0.46, 1.0, 0], 0.7);
  const light = new THREE.PointLight(hex.light, intensity, distance, 1.7);
  light.position.set(0.46, 0.95, 0.05);
  group.add(light);
  return { group, light, bulbMat, glow, shadeMat };
}

export type Investigator = {
  group: THREE.Group;
  magnifier: THREE.Group;
  head: THREE.Group;
  armR: THREE.Group;
  coatMat: THREE.MeshStandardMaterial;
  hatMat: THREE.MeshStandardMaterial;
};

/**
 * Minimalist recurring forensic investigator: dark trench coat, fedora, magnifier. Built from low-poly primitives,
 * ~1.95 m tall, facing +Z with the magnifier held in the right hand in front of the chest. No facial features:
 * the fedora brim keeps the face in shadow (noir silhouette, consistent with the repo's minimal 3D/2D look).
 */
export function makeInvestigator(opts: { magnifier?: boolean; coat?: string; hat?: string; scale?: number } = {}): Investigator {
  const group = new THREE.Group();
  const coatMat = std(opts.coat ?? "#10161f", { roughness: 0.88 });
  const coatHi = std("#1a2330", { roughness: 0.85 });
  const hatMat = std(opts.hat ?? "#0b0f16", { roughness: 0.8 });
  const bandMat = std("#3a1114", { roughness: 0.7 });
  const skinMat = std("#8a7563", { roughness: 0.9 });
  const shoeMat = std("#080b10", { roughness: 0.6 });

  // coat body (flared trench coat) + shoulders
  addCyl(group, 0.27, 0.46, 1.18, coatMat, [0, 0.98, 0], undefined, 12);
  addSphere(group, 0.34, coatHi, [0, 1.52, 0], [1.06, 0.52, 0.72], 14);
  // lapels + belt
  addBox(group, 0.1, 0.42, 0.06, coatHi, [-0.11, 1.38, 0.2], [0.12, 0, 0.24]);
  addBox(group, 0.1, 0.42, 0.06, coatHi, [0.11, 1.38, 0.2], [0.12, 0, -0.24]);
  addBox(group, 0.5, 0.06, 0.34, bandMat, [0, 0.98, 0.04]);
  addBox(group, 0.09, 0.09, 0.03, std("#8f7a45", { metalness: 0.6, roughness: 0.4 }), [0, 0.98, 0.22]);
  // legs + shoes
  addCyl(group, 0.085, 0.075, 0.62, std("#0c1118", { roughness: 0.9 }), [-0.13, 0.33, 0], undefined, 10);
  addCyl(group, 0.085, 0.075, 0.62, std("#0c1118", { roughness: 0.9 }), [0.13, 0.33, 0], undefined, 10);
  addBox(group, 0.16, 0.09, 0.32, shoeMat, [-0.13, 0.045, 0.06]);
  addBox(group, 0.16, 0.09, 0.32, shoeMat, [0.13, 0.045, 0.06]);

  // head group (neck + head + shadowed face + fedora)
  const head = new THREE.Group();
  head.position.set(0, 1.72, 0.02);
  addCyl(head, 0.075, 0.09, 0.14, skinMat, [0, -0.06, 0], undefined, 10);
  addSphere(head, 0.155, skinMat, [0, 0.09, 0.0], [0.94, 1.06, 0.98], 18);
  // shadow band over the eyes under the brim
  addCyl(head, 0.158, 0.158, 0.075, std("#0a0c11", { roughness: 0.95 }), [0, 0.125, 0.005], undefined, 16);
  // fedora: brim + crown + band
  addCyl(head, 0.39, 0.41, 0.032, hatMat, [0, 0.185, 0.01], [0.03, 0, 0.02], 26);
  addCyl(head, 0.165, 0.2, 0.2, hatMat, [0, 0.3, 0.0], [0.02, 0, 0.02], 20);
  addCyl(head, 0.204, 0.204, 0.05, bandMat, [0, 0.225, 0.0], [0.02, 0, 0.02], 20);
  head.rotation.x = 0.05;
  group.add(head);

  // left arm hanging
  const armL = new THREE.Group();
  armL.position.set(-0.33, 1.5, 0.02);
  addCyl(armL, 0.085, 0.07, 0.52, coatHi, [0, -0.24, 0], [0.08, 0, 0.1], 10);
  addCyl(armL, 0.062, 0.055, 0.42, coatHi, [0.02, -0.66, 0.1], [-0.34, 0, 0.02], 10);
  addSphere(armL, 0.06, skinMat, [0.02, -0.88, 0.22], undefined, 10);
  group.add(armL);

  // right arm bent, holding the magnifier forward
  const armR = new THREE.Group();
  armR.position.set(0.33, 1.5, 0.02);
  addCyl(armR, 0.085, 0.07, 0.46, coatHi, [0.02, -0.22, 0.02], [0.12, 0, -0.12], 10);
  addCyl(armR, 0.062, 0.055, 0.42, coatHi, [-0.06, -0.46, 0.26], [-1.08, 0, 0.28], 10);
  group.add(armR);

  const magnifier = makeMagnifier(1.0);
  magnifier.position.set(0.06, 1.22, 0.64);
  magnifier.rotation.set(-0.12, 0.06, 0.32);
  magnifier.visible = opts.magnifier ?? true;
  group.add(magnifier);

  group.scale.setScalar(opts.scale ?? 1);
  return { group, magnifier, head, armR, coatMat, hatMat };
}

// ------------------------------------------------------------------------------------------------ floating dust
export type Dust = { points: THREE.Points; group: THREE.Group };

/** Sparse floating dust motes (Points, 1 draw call) to catch lamp light - cheap atmospheric depth. */
export function makeDust(count: number, area: Vec3, color = "#ffe2b8", size = 0.028, seed = 1): Dust {
  const g = new THREE.BufferGeometry();
  const arr = new Float32Array(count * 3);
  let s = seed * 9301 + 49297;
  const rnd = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  for (let i = 0; i < count; i++) {
    arr[i * 3] = (rnd() - 0.5) * area[0];
    arr[i * 3 + 1] = (rnd() - 0.5) * area[1];
    arr[i * 3 + 2] = (rnd() - 0.5) * area[2];
  }
  g.setAttribute("position", new THREE.BufferAttribute(arr, 3));
  const mat = new THREE.PointsMaterial({
    color,
    size,
    map: radialTexture(),
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
    fog: false,
  });
  const points = new THREE.Points(g, mat);
  return { points, group: points as unknown as THREE.Group };
}

// ------------------------------------------------------------------------------------------------ plaster bust
export type PlasterBust = { group: THREE.Group; material: THREE.MeshStandardMaterial; head: THREE.Group };

/**
 * Plaster bust of the unidentified man (made in 1949 from the death mask / photographs): shoulders, neck, head
 * with simplified brow / nose / lips planes, on a round socle. Pale plaster with a faint warm cast so the side
 * lamp carves the features out of the penumbra. Used by Ch4 (reveal / heartbeat / back view) and Ch5 (hairs).
 */
export function makePlasterBust(scale = 1): PlasterBust {
  const group = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({ color: "#cfc4ad", roughness: 0.94, metalness: 0.0 });
  const darker = new THREE.MeshStandardMaterial({ color: "#9c917c", roughness: 0.96, metalness: 0.0 });
  // socle + shoulders + chest block
  addCyl(group, 0.34, 0.42, 0.14, darker, [0, 0.07, 0], undefined, 28);
  addCyl(group, 0.2, 0.3, 0.16, darker, [0, 0.2, 0], undefined, 24);
  addSphere(group, 0.46, material, [0, 0.58, -0.02], [1.18, 0.52, 0.62], 24);
  addBox(group, 0.86, 0.34, 0.3, material, [0, 0.42, 0.0]);
  // neck
  addCyl(group, 0.15, 0.19, 0.26, material, [0, 0.86, 0.0], undefined, 18);

  // head group (pivot at the base of the skull)
  const head = new THREE.Group();
  head.position.set(0, 0.9, 0.0);
  // cranium + jaw
  addSphere(head, 0.27, material, [0, 0.24, -0.02], [0.86, 1.12, 0.98], 28);
  addSphere(head, 0.2, material, [0, 0.1, 0.07], [0.86, 0.86, 0.86], 22);
  // brow ridge
  addBox(head, 0.32, 0.055, 0.08, material, [0, 0.27, 0.225], [0.12, 0, 0]);
  // eye sockets: shallow dark ovals under the brow
  addSphere(head, 0.046, darker, [-0.088, 0.225, 0.232], [1.1, 0.62, 0.5], 12);
  addSphere(head, 0.046, darker, [0.088, 0.225, 0.232], [1.1, 0.62, 0.5], 12);
  // nose: bridge + tip + wings
  addBox(head, 0.062, 0.17, 0.07, material, [0, 0.17, 0.262], [0.24, 0, 0]);
  addSphere(head, 0.05, material, [0, 0.095, 0.285], [1.0, 0.82, 0.95], 14);
  addSphere(head, 0.036, material, [-0.048, 0.085, 0.255], undefined, 10);
  addSphere(head, 0.036, material, [0.048, 0.085, 0.255], undefined, 10);
  // cheekbones
  addSphere(head, 0.07, material, [-0.13, 0.14, 0.185], [0.9, 0.8, 0.7], 12);
  addSphere(head, 0.07, material, [0.13, 0.14, 0.185], [0.9, 0.8, 0.7], 12);
  // mouth: upper/lower lip + chin
  addBox(head, 0.15, 0.026, 0.05, darker, [0, 0.028, 0.235], [0.1, 0, 0]);
  addSphere(head, 0.052, material, [0, 0.056, 0.228], [1.3, 0.5, 0.7], 12);
  addSphere(head, 0.06, material, [0, -0.02, 0.2], [1.05, 0.62, 0.8], 14);
  // ears
  addSphere(head, 0.062, material, [-0.228, 0.18, -0.01], [0.42, 1.05, 0.72], 12);
  addSphere(head, 0.062, material, [0.228, 0.18, -0.01], [0.42, 1.05, 0.72], 12);
  // hair mass (plaster, slightly darker)
  addSphere(head, 0.265, darker, [0, 0.33, -0.07], [0.88, 0.86, 0.94], 22);
  addSphere(head, 0.12, darker, [-0.12, 0.38, 0.1], [1.1, 0.55, 0.8], 12);
  addSphere(head, 0.12, darker, [0.09, 0.4, 0.08], [1.0, 0.5, 0.8], 12);
  group.add(head);
  group.scale.setScalar(scale);
  return { group, material, head };
}

export function disposeObject(root: THREE.Object3D) {
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    const mat = (mesh as unknown as { material?: THREE.Material | THREE.Material[] }).material;
    if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
    else if (mat) mat.dispose();
  });
}
