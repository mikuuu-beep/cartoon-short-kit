import * as THREE from "three";

export const INK = "#241726";
export const SKIN = "#ffe2c2";

export type ActorView = "front" | "side" | "back";
export type ActorMood = "neutral" | "worried" | "happy";

export type ActorStyle = {
  jacket: string;
  pants: string;
  hair: string;
  scarf?: string;
  mood?: ActorMood;
};

function drawCharacterCanvas(
  style: ActorStyle,
  view: ActorView,
  stepPhase: number, // -1 a 1 para movimiento de piernas/brazos
  blink: boolean
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 400;
  canvas.height = 680;
  const ctx = canvas.getContext("2d")!;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const drawLimb = (x1: number, y1: number, x2: number, y2: number, color: string, w: number) => {
    ctx.strokeStyle = INK;
    ctx.lineWidth = w + 12;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };

  const swing = view === "side" ? stepPhase * 34 : stepPhase * 12;
  const armSwing = view === "side" ? -stepPhase * 36 : stepPhase * 16;

  // Piernas
  if (view === "side") {
    drawLimb(198, 455, 198 - swing, 622, style.pants, 30);
    drawLimb(198, 455, 198 + swing, 622, style.pants, 30);
    ctx.fillStyle = "#2f2438";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 9;
    for (const sx of [198 - swing + 12, 198 + swing + 12]) {
      ctx.beginPath();
      ctx.ellipse(sx, 634, 30, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else {
    drawLimb(170, 455, 162, 622 - Math.max(0, swing), style.pants, 32);
    drawLimb(230, 455, 238, 622 - Math.max(0, -swing), style.pants, 32);
    ctx.fillStyle = "#2f2438";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.ellipse(160, 634 - Math.max(0, swing), 28, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(240, 634 - Math.max(0, -swing), 28, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Brazo trasero (solo en perfil)
  if (view === "side") {
    drawLimb(195, 315, 195 - armSwing, 425, style.jacket, 24);
  } else {
    drawLimb(136, 315, 96, 425 + armSwing, style.jacket, 26);
    drawLimb(264, 315, 304, 425 - armSwing, style.jacket, 26);
    ctx.fillStyle = SKIN;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    for (const [hx, hy] of [[96, 430 + armSwing], [304, 430 - armSwing]]) {
      ctx.beginPath();
      ctx.arc(hx, hy, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Torso
  const torsoW = view === "side" ? 96 : 148;
  const torsoX = 200 - torsoW / 2;
  ctx.fillStyle = style.jacket;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.roundRect(torsoX, 278, torsoW, 200, 48);
  ctx.fill();
  ctx.stroke();

  // Sombra lateral toon
  ctx.fillStyle = "rgba(36, 23, 38, 0.16)";
  ctx.beginPath();
  ctx.roundRect(torsoX + torsoW * 0.62, 290, torsoW * 0.34, 176, 24);
  ctx.fill();

  // Bufanda opcional
  if (style.scarf) {
    ctx.fillStyle = style.scarf;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.roundRect(torsoX + 8, 264, torsoW - 16, 34, 16);
    ctx.fill();
    ctx.stroke();

    const tailX = view === "side" ? torsoX - 18 : view === "back" ? 182 : 216;
    const tailSway = stepPhase * 10;
    ctx.beginPath();
    ctx.roundRect(tailX + tailSway * 0.5, 290, 32, 74, 10);
    ctx.fill();
    ctx.stroke();
  }

  // Brazo delantero (solo en perfil)
  if (view === "side") {
    drawLimb(202, 315, 202 + armSwing, 428, style.jacket, 26);
    ctx.fillStyle = SKIN;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(202 + armSwing, 434, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Cabeza
  const headW = view === "side" ? 68 : 76;
  ctx.fillStyle = SKIN;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.ellipse(200, 175, headW, 86, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (view === "back") {
    // Cabello cubriendo la parte trasera
    ctx.fillStyle = style.hair;
    ctx.beginPath();
    ctx.ellipse(200, 168, 78, 84, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (view === "side") {
    // Pequeña nariz lateral
    ctx.fillStyle = SKIN;
    ctx.beginPath();
    ctx.arc(266, 188, 12, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.fill();
    ctx.stroke();

    // Cabello lateral
    ctx.fillStyle = style.hair;
    ctx.beginPath();
    ctx.arc(194, 152, 74, Math.PI * 0.65, Math.PI * 1.98);
    ctx.quadraticCurveTo(212, 148, 178, 198);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Un ojo de perfil
    if (blink) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(222, 182);
      ctx.lineTo(244, 182);
      ctx.stroke();
    } else {
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.ellipse(234, 182, 8, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Boca lateral
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.beginPath();
    if (style.mood === "happy") {
      ctx.moveTo(238, 222);
      ctx.quadraticCurveTo(250, 228, 258, 216);
    } else if (style.mood === "worried") {
      ctx.moveTo(238, 226);
      ctx.quadraticCurveTo(248, 216, 258, 226);
    } else {
      ctx.moveTo(236, 220);
      ctx.lineTo(256, 220);
    }
    ctx.stroke();
  } else {
    // Vista frontal
    ctx.fillStyle = style.hair;
    ctx.beginPath();
    ctx.arc(200, 152, 78, Math.PI * 1.02, Math.PI * 1.98);
    ctx.quadraticCurveTo(235, 125, 200, 132);
    ctx.quadraticCurveTo(158, 122, 124, 152);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (blink) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(162, 182); ctx.lineTo(186, 182);
      ctx.moveTo(214, 182); ctx.lineTo(238, 182);
      ctx.stroke();
    } else {
      ctx.fillStyle = INK;
      for (const ex of [174, 226]) {
        ctx.beginPath();
        ctx.ellipse(ex, 182, 9, 11, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.beginPath();
    if (style.mood === "worried") {
      ctx.moveTo(158, 164); ctx.lineTo(186, 156);
      ctx.moveTo(214, 156); ctx.lineTo(242, 164);
    } else {
      ctx.moveTo(160, 166); ctx.lineTo(188, 166);
      ctx.moveTo(212, 166); ctx.lineTo(240, 166);
    }
    ctx.stroke();

    ctx.beginPath();
    if (style.mood === "worried") {
      ctx.arc(200, 228, 14, Math.PI * 1.15, Math.PI * 1.85);
    } else if (style.mood === "happy") {
      ctx.arc(200, 212, 16, Math.PI * 0.15, Math.PI * 0.85);
    } else {
      ctx.moveTo(186, 219);
      ctx.lineTo(214, 219);
    }
    ctx.stroke();
  }

  return canvas;
}

export class ToonActor {
  mesh: THREE.Mesh;
  private mat: THREE.MeshBasicMaterial;
  private style: ActorStyle;
  private cache = new Map<string, THREE.CanvasTexture>();
  private lastKey = "";
  private baseW: number;

  constructor(style: ActorStyle, width = 2.3, height = 3.9) {
    this.style = style;
    this.baseW = width;
    const initTex = this.getTex("front", 0, false);
    this.mat = new THREE.MeshBasicMaterial({
      map: initTex,
      transparent: true,
      alphaTest: 0.4,
      side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), this.mat);
    this.mesh.userData.noInk = true;
  }

  private getTex(view: ActorView, bucket: number, blink: boolean) {
    const key = `${view}|${bucket}|${blink ? 1 : 0}`;
    let tex = this.cache.get(key);
    if (!tex) {
      const phase = bucket / 2; // valores: -1, -0.5, 0, 0.5, 1
      tex = new THREE.CanvasTexture(drawCharacterCanvas(this.style, view, phase, blink));
      tex.colorSpace = THREE.SRGBColorSpace;
      this.cache.set(key, tex);
    }
    return tex;
  }

  /** Actualiza orientación (front/side/back), espejo horizontal y ciclo de caminata */
  update(opts: {
    view: ActorView;
    facing?: 1 | -1; // 1 = derecha, -1 = izquierda (en vista side)
    walkPhase?: number; // ángulo en radianes
    blink?: boolean;
    camPos: THREE.Vector3;
  }) {
    const bucket = Math.round(Math.sin(opts.walkPhase ?? 0) * 2); // -2..2 -> pocas texturas cacheadas
    const blink = opts.blink ?? false;
    const key = `${opts.view}|${bucket}|${blink ? 1 : 0}`;
    if (key !== this.lastKey) {
      this.mat.map = this.getTex(opts.view, bucket, blink);
      this.mat.needsUpdate = true;
      this.lastKey = key;
    }
    const sign = opts.view === "side" ? (opts.facing ?? 1) : 1;
    this.mesh.scale.x = sign;
    this.mesh.lookAt(opts.camPos.x, this.mesh.position.y, opts.camPos.z);
  }
}

export function createBadgeTexture(text: string, bg: string, fg: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 170;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.roundRect(22, 24, canvas.width - 36, canvas.height - 40, 28);
  ctx.fill();

  ctx.fillStyle = bg;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.roundRect(14, 14, canvas.width - 36, canvas.height - 40, 28);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = fg;
  ctx.font = "900 66px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, canvas.width / 2 - 4, canvas.height / 2 - 4);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
