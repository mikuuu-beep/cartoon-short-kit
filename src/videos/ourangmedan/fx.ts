import * as THREE from "three";
import { clamp01, easeOutCubic } from "./story";

// ---------------------------------------------------------------------------
// Texturas procedurales
// ---------------------------------------------------------------------------
export function createGlowTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.25, "rgba(255,255,255,0.75)");
  g.addColorStop(0.6, "rgba(255,255,255,0.22)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSmokeTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, 256, 256);
  const blobs: [number, number, number][] = [
    [128, 128, 108],
    [92, 108, 72],
    [166, 116, 74],
    [120, 172, 70],
    [178, 170, 56],
  ];
  for (const [x, y, r] of blobs) {
    const g = ctx.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, "rgba(255,255,255,0.55)");
    g.addColorStop(0.55, "rgba(255,255,255,0.28)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createHazardBarrelTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext("2d")!;

  // Metal verdoso oscuro con vetas de óxido
  const bg = ctx.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0, "#3a4736");
  bg.addColorStop(0.5, "#465440");
  bg.addColorStop(1, "#2f3a2d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 256);

  for (let i = 0; i < 40; i++) {
    const x = (i * 97) % 512;
    const w = 6 + (i % 5) * 9;
    ctx.fillStyle = i % 3 === 0 ? "rgba(96, 58, 32, 0.28)" : "rgba(20, 26, 20, 0.22)";
    ctx.fillRect(x, 0, w, 256);
  }
  for (let i = 0; i < 26; i++) {
    const x = (i * 173) % 512;
    const y = (i * 89) % 256;
    ctx.fillStyle = "rgba(110, 62, 30, 0.25)";
    ctx.beginPath();
    ctx.ellipse(x, y, 14 + (i % 4) * 8, 8 + (i % 3) * 5, i * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Símbolo de peligro químico casi borroso (rombo con signo de exclamación)
  ctx.save();
  ctx.translate(256, 128);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = "rgba(196, 154, 52, 0.55)";
  ctx.fillRect(-58, -58, 116, 116);
  ctx.strokeStyle = "rgba(22, 20, 16, 0.55)";
  ctx.lineWidth = 8;
  ctx.strokeRect(-58, -58, 116, 116);
  ctx.restore();

  ctx.fillStyle = "rgba(20, 18, 14, 0.55)";
  ctx.font = "900 92px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("!", 256, 124);

  // Desgaste y desconchones que borran parcialmente el símbolo
  for (let i = 0; i < 38; i++) {
    const x = (i * 131) % 512;
    const y = (i * 71) % 256;
    ctx.fillStyle = i % 2 === 0 ? "rgba(58, 72, 56, 0.55)" : "rgba(84, 54, 30, 0.35)";
    ctx.beginPath();
    ctx.ellipse(x, y, 8 + (i % 5) * 7, 4 + (i % 4) * 4, i * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
  // Franja de suciedad superior/inferior
  const grime = ctx.createLinearGradient(0, 0, 0, 256);
  grime.addColorStop(0, "rgba(10, 16, 12, 0.45)");
  grime.addColorStop(0.2, "rgba(10, 16, 12, 0)");
  grime.addColorStop(0.8, "rgba(10, 16, 12, 0)");
  grime.addColorStop(1, "rgba(10, 16, 12, 0.5)");
  ctx.fillStyle = grime;
  ctx.fillRect(0, 0, 512, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

// ---------------------------------------------------------------------------
// Ritmo Morse para la radio (SOS repetido, en frames a 30 fps)
// ---------------------------------------------------------------------------
const MORSE_UNITS: { on: boolean; len: number }[] = (() => {
  const out: { on: boolean; len: number }[] = [];
  const dot = 3;
  const dash = 8;
  const gap = 3;
  const letterGap = 7;
  const wordGap = 16;
  const push = (len: number, on = true) => out.push({ on, len });
  // S O S
  for (let i = 0; i < 3; i++) {
    push(dot);
    push(gap, false);
  }
  push(wordGap, false);
  for (let i = 0; i < 3; i++) {
    push(dash);
    push(gap, false);
  }
  push(wordGap, false);
  for (let i = 0; i < 3; i++) {
    push(dot);
    push(gap, false);
  }
  push(wordGap, false);
  push(letterGap, false);
  return out;
})();

const MORSE_CYCLE = MORSE_UNITS.reduce((a, b) => a + b.len, 0);

/** 1 durante punto/raya encendida, 0 en pausa. */
export function morsePulse(frame: number): number {
  const m = ((Math.floor(frame) % MORSE_CYCLE) + MORSE_CYCLE) % MORSE_CYCLE;
  let acc = 0;
  for (const u of MORSE_UNITS) {
    if (m < acc + u.len) return u.on ? 1 : 0;
    acc += u.len;
  }
  return 0;
}

// ---------------------------------------------------------------------------
// Chispas leves de la radio
// ---------------------------------------------------------------------------
export class RadioSparks {
  group = new THREE.Group();
  private sprites: { spr: THREE.Sprite; mat: THREE.SpriteMaterial; frame: number; ox: number; oy: number; oz: number }[] = [];

  constructor(origin: [number, number, number], glowTex: THREE.Texture) {
    this.group.userData.noInk = true;
    // Más chispas en los primeros 90 frames (gancho de la radio) y luego cadencia constante.
    const frames = [5, 14, 24, 35, 46, 58, 70, 80, 96, 112, 131, 148, 167, 190, 208, 226, 244, 262, 281];
    frames.forEach((fr, i) => {
      const mat = new THREE.SpriteMaterial({
        map: glowTex,
        color: i % 2 === 0 ? "#ffe6a8" : "#ffb055",
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      });
      const spr = new THREE.Sprite(mat);
      spr.visible = false;
      this.group.add(spr);
      this.sprites.push({
        spr,
        mat,
        frame: fr,
        ox: origin[0] + 0.28 + (i % 3) * 0.12,
        oy: origin[1] + 0.24 + (i % 2) * 0.12,
        oz: origin[2] + 0.25,
      });
    });
  }

  update(localFrame: number) {
    for (const s of this.sprites) {
      const dt = localFrame - s.frame;
      if (dt < 0 || dt > 5) {
        s.spr.visible = false;
        continue;
      }
      const k = 1 - dt / 5;
      s.spr.visible = true;
      s.mat.opacity = k;
      s.mat.rotation = dt * 0.5;
      s.spr.scale.setScalar(0.16 + 0.3 * k);
      s.spr.position.set(s.ox + dt * 0.02, s.oy + dt * 0.018, s.oz);
    }
  }
}

// ---------------------------------------------------------------------------
// Bancos de niebla (sprites grandes y suaves)
// ---------------------------------------------------------------------------
export class FogBanks {
  group = new THREE.Group();
  private items: {
    spr: THREE.Sprite;
    mat: THREE.SpriteMaterial;
    bx: number;
    bz: number;
    y: number;
    ph: number;
    sp: number;
    baseOp: number;
  }[] = [];

  constructor(smokeTex: THREE.Texture) {
    this.group.userData.noInk = true;
    const defs: [number, number, number, number, number][] = [
      [-22, -12, 5.5, 38, 12],
      [20, -15, 6.5, 42, 13],
      [2, -26, 8.0, 50, 14],
      [-30, 4, 5.0, 34, 11],
      [28, 2, 5.5, 36, 12],
      [-12, 12, 4.0, 30, 9],
      [14, 14, 4.5, 32, 10],
      [-4, -34, 9.0, 46, 13],
      [36, -28, 7.5, 44, 13],
      [-38, -24, 7.0, 40, 12],
    ];
    defs.forEach(([bx, bz, y, w, h], i) => {
      const mat = new THREE.SpriteMaterial({
        map: smokeTex,
        color: "#6c859d",
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
        fog: false,
      });
      const spr = new THREE.Sprite(mat);
      spr.scale.set(w, h, 1);
      spr.position.set(bx, y, bz);
      this.group.add(spr);
      this.items.push({
        spr,
        mat,
        bx,
        bz,
        y,
        ph: i * 1.7,
        sp: 0.12 + (i % 4) * 0.03,
        baseOp: 0.1 + (i % 3) * 0.025,
      });
    });
  }

  update(timeSec: number, intensity: number) {
    this.group.visible = intensity > 0.01;
    if (!this.group.visible) return;
    for (const it of this.items) {
      it.spr.position.x = it.bx + Math.sin(timeSec * it.sp + it.ph) * 2.4;
      it.spr.position.z = it.bz + Math.cos(timeSec * it.sp * 0.7 + it.ph) * 1.4;
      it.mat.opacity = it.baseOp * intensity * (0.78 + 0.22 * Math.sin(timeSec * 0.35 + it.ph));
    }
  }
}

// ---------------------------------------------------------------------------
// Columna de humo
// ---------------------------------------------------------------------------
export class SmokeColumn {
  group = new THREE.Group();
  private puffs: {
    spr: THREE.Sprite;
    mat: THREE.SpriteMaterial;
    seed: number;
    speed: number;
    rise: number;
    spread: number;
  }[] = [];

  constructor(origin: [number, number, number], smokeTex: THREE.Texture, count = 28) {
    this.group.userData.noInk = true;
    this.group.position.set(origin[0], origin[1], origin[2]);
    for (let i = 0; i < count; i++) {
      const mat = new THREE.SpriteMaterial({
        map: smokeTex,
        color: i % 4 === 0 ? "#68747f" : i % 3 === 0 ? "#404a54" : "#525d68",
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const spr = new THREE.Sprite(mat);
      this.group.add(spr);
      const seed = (i * 0.618033 + 0.13) % 1;
      this.puffs.push({
        spr,
        mat,
        seed,
        speed: 0.055 + (i % 5) * 0.008,
        rise: 8.5 + (i % 4) * 1.2,
        spread: 0.35 + (i % 3) * 0.25,
      });
    }
  }

  update(timeSec: number, intensity: number, wind = 1.0) {
    this.group.visible = intensity > 0.005;
    if (!this.group.visible) return;
    for (const p of this.puffs) {
      const u = ((timeSec * p.speed + p.seed) % 1 + 1) % 1;
      const fade = Math.sin(Math.PI * Math.min(1, u));
      p.spr.position.set(
        Math.sin(p.seed * 17 + u * 5.2) * (p.spread + u * 1.5) * 1.15 + u * wind * 2.5,
        0.3 + u * p.rise,
        Math.cos(p.seed * 11 + u * 4.4) * (0.25 + u * 1.15)
      );
      const s = 1.3 + u * 6.0;
      p.spr.scale.set(s, s, 1);
      p.mat.opacity = intensity * 0.58 * Math.pow(fade, 0.75);
      p.mat.rotation = p.seed * 6 + u * 1.2;
    }
  }
}

// ---------------------------------------------------------------------------
// Explosión: bola de fuego, chispas, luz y fuego persistente en el agua
// ---------------------------------------------------------------------------
export class ExplosionFx {
  group = new THREE.Group();
  private fireballs: {
    spr: THREE.Sprite;
    mat: THREE.SpriteMaterial;
    dir: THREE.Vector3;
    delay: number;
    size: number;
    life: number;
  }[] = [];
  private core: THREE.Sprite;
  private coreMat: THREE.SpriteMaterial;
  private flashLight: THREE.PointLight;
  private waterLight: THREE.PointLight;
  private sparks: THREE.Points;
  private sparkMat: THREE.PointsMaterial;
  private sparkVel: THREE.Vector3[] = [];
  private waterFire: { spr: THREE.Sprite; mat: THREE.SpriteMaterial; x: number; z: number; ph: number; s: number }[] = [];
  private origin: THREE.Vector3;

  constructor(origin: [number, number, number], glowTex: THREE.Texture) {
    this.group.userData.noInk = true;
    this.origin = new THREE.Vector3(...origin);

    const cols = ["#fff3bf", "#ffc45c", "#ff8a2a", "#e2481c", "#a82b12"];
    for (let i = 0; i < 22; i++) {
      const mat = new THREE.SpriteMaterial({
        map: glowTex,
        color: cols[i % cols.length],
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      });
      const spr = new THREE.Sprite(mat);
      spr.visible = false;
      this.group.add(spr);
      const a = (i / 22) * Math.PI * 2;
      const up = 0.15 + ((i * 37) % 10) / 13;
      const dir = new THREE.Vector3(Math.cos(a) * (0.4 + (i % 3) * 0.25), up, Math.sin(a) * (0.4 + (i % 4) * 0.2)).normalize();
      this.fireballs.push({
        spr,
        mat,
        dir,
        delay: (i % 5) * 0.025,
        size: 2.5 + (i % 4) * 0.85,
        life: 1.7 + (i % 3) * 0.4,
      });
    }

    this.coreMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: "#fffbe6",
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    });
    this.core = new THREE.Sprite(this.coreMat);
    this.core.visible = false;
    this.group.add(this.core);

    this.flashLight = new THREE.PointLight("#ff9a4a", 0, 70, 2);
    this.flashLight.position.set(this.origin.x, this.origin.y + 1.5, this.origin.z);
    this.group.add(this.flashLight);

    this.waterLight = new THREE.PointLight("#ff7a2e", 0, 40, 2);
    this.waterLight.position.set(this.origin.x, 1.4, this.origin.z);
    this.group.add(this.waterLight);

    // Chispas
    const N = 110;
    const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const a = (i * 2.3999) % (Math.PI * 2);
      const up = 0.28 + ((i * 53) % 100) / 58;
      const sp = 6 + (i % 11) * 1.4;
      this.sparkVel.push(new THREE.Vector3(Math.cos(a) * sp, up * sp, Math.sin(a) * sp * 0.7));
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    this.sparkMat = new THREE.PointsMaterial({
      map: glowTex,
      color: "#ffd27a",
      size: 0.62,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
      fog: false,
    });
    this.sparks = new THREE.Points(geo, this.sparkMat);
    this.sparks.visible = false;
    this.group.add(this.sparks);

    // Fuego persistente sobre el agua
    for (let i = 0; i < 11; i++) {
      const mat = new THREE.SpriteMaterial({
        map: glowTex,
        color: i % 2 === 0 ? "#ffa23a" : "#ff6a24",
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      });
      const spr = new THREE.Sprite(mat);
      spr.visible = false;
      this.group.add(spr);
      const a = i * 1.7;
      this.waterFire.push({
        spr,
        mat,
        x: this.origin.x + Math.cos(a) * (1.4 + (i % 3) * 1.5),
        z: this.origin.z + Math.sin(a) * (1.0 + (i % 4) * 0.8),
        ph: i * 1.3,
        s: 2.0 + (i % 4) * 0.8,
      });
    }
  }

  /** localFrame = frame dentro de la escena 5; explosionFrame = frame local de la explosión. */
  update(localFrame: number, explosionFrame: number, timeSec: number) {
    const age = (localFrame - explosionFrame) / 30;
    if (age < 0) {
      this.group.visible = false;
      this.flashLight.intensity = 0;
      this.waterLight.intensity = 0;
      return;
    }
    this.group.visible = true;

    // Bola de fuego
    this.core.visible = age < 0.85;
    if (this.core.visible) {
      const k = clamp01(age / 0.7);
      this.core.position.copy(this.origin).add(new THREE.Vector3(0, 1.2 + k * 1.6, 0));
      this.core.scale.setScalar(5 + k * 20);
      this.coreMat.opacity = Math.pow(1 - k, 1.35);
    }

    for (const f of this.fireballs) {
      const a = clamp01((age - f.delay) / f.life);
      const visible = a > 0 && a < 1;
      f.spr.visible = visible;
      if (!visible) continue;
      const d = easeOutCubic(a) * (4.5 + f.size * 1.0);
      f.spr.position.set(
        this.origin.x + f.dir.x * d,
        this.origin.y + 1.0 + f.dir.y * d,
        this.origin.z + f.dir.z * d
      );
      const s = f.size * (0.8 + a * 3.2);
      f.spr.scale.set(s, s, 1);
      f.mat.opacity = Math.pow(1 - a, 1.25);
      f.mat.rotation = a * 1.4 + f.size;
    }

    // Luz del fogonazo
    this.flashLight.intensity = 320 * Math.exp(-age * 3.0) + 55 * Math.exp(-age * 0.45);
    const wf = age > 0.25 ? clamp01((age - 0.25) / 0.5) : 0;
    this.waterLight.intensity = wf * (18 + 5 * Math.sin(timeSec * 11));

    // Chispas balísticas
    const sparkLife = 2.8;
    if (age < sparkLife) {
      this.sparks.visible = true;
      const arr = (this.sparks.geometry.getAttribute("position") as THREE.BufferAttribute).array as Float32Array;
      for (let i = 0; i < this.sparkVel.length; i++) {
        const v = this.sparkVel[i];
        const y = 0.15 + v.y * age - 4.9 * age * age;
        arr[i * 3] = this.origin.x + v.x * age;
        arr[i * 3 + 1] = Math.max(0.05, y);
        arr[i * 3 + 2] = this.origin.z + v.z * age;
      }
      (this.sparks.geometry.getAttribute("position") as THREE.BufferAttribute).needsUpdate = true;
      this.sparkMat.opacity = Math.pow(1 - age / sparkLife, 1.3);
    } else {
      this.sparks.visible = false;
    }

    // Fuego persistente en el agua
    for (const w of this.waterFire) {
      const vis = age > 0.25;
      w.spr.visible = vis;
      if (!vis) continue;
      const flick = 0.7 + 0.3 * Math.sin(timeSec * 12 + w.ph);
      w.spr.position.set(w.x, 0.35, w.z);
      w.spr.scale.set(w.s * flick, w.s * 0.8 * flick, 1);
      const fadeOut = clamp01(1 - (age - 4.6) / 1.8);
      w.mat.opacity = clamp01((age - 0.25) / 0.4) * 0.95 * flick * fadeOut;
    }
  }
}

// ---------------------------------------------------------------------------
// Linterna con cono volumétrico suave
// ---------------------------------------------------------------------------
const coneGeoCache = new Map<string, THREE.BufferGeometry>();
function getBeamGeo(radius: number, length: number): THREE.BufferGeometry {
  const key = `${radius}|${length}`;
  let g = coneGeoCache.get(key);
  if (!g) {
    g = new THREE.ConeGeometry(radius, length, 16, 1, true);
    g.translate(0, -length / 2, 0); // ápice en el origen, base en -Y
    g.rotateX(-Math.PI / 2); // base hacia +Z
    coneGeoCache.set(key, g);
  }
  return g;
}

export class Flashlight {
  group = new THREE.Group();
  private coneMat: THREE.MeshBasicMaterial;
  private haloMat: THREE.SpriteMaterial;
  private light: THREE.PointLight;

  constructor(glowTex: THREE.Texture, color = "#cfe4ff", radius = 1.5, length = 7.5) {
    this.group.userData.noInk = true;
    this.group.rotation.order = "YXZ";
    this.coneMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.055,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      fog: false,
    });
    const cone = new THREE.Mesh(getBeamGeo(radius, length), this.coneMat);
    cone.renderOrder = 5;
    this.group.add(cone);

    this.haloMat = new THREE.SpriteMaterial({
      map: glowTex,
      color,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    });
    const halo = new THREE.Sprite(this.haloMat);
    halo.scale.setScalar(0.55);
    halo.position.set(0, 0, 0.08);
    this.group.add(halo);

    this.light = new THREE.PointLight(color, 0, 13, 2);
    this.light.position.set(0, 0, 0.35);
    this.group.add(this.light);
  }

  setPose(pos: THREE.Vector3 | [number, number, number], yaw: number, pitch: number, intensity = 1) {
    if (Array.isArray(pos)) this.group.position.set(pos[0], pos[1], pos[2]);
    else this.group.position.copy(pos);
    this.group.rotation.y = yaw;
    this.group.rotation.x = pitch;
    this.group.visible = intensity > 0.01;
    this.coneMat.opacity = 0.055 * intensity;
    this.haloMat.opacity = 0.8 * intensity;
    this.light.intensity = 7.5 * intensity;
  }
}
