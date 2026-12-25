import * as THREE from "three";

export const INK = "#241726";
export const SKIN = "#ffe2c2";

export type ActorView = "front" | "side" | "back";
export type ActorExpression = "neutral" | "smirk" | "happy" | "surprised" | "worried" | "angry";
export type ActorMood = "neutral" | "worried" | "happy";

export type ActorStyle = {
  jacket: string;
  pants: string;
  hair: string;
  scarf?: string;
  mood?: ActorMood;
  /** Gorra de plato opcional (color de la corona). */
  cap?: string;
  /** Bigote estilo Petrov. */
  mustache?: boolean;
  /** Guerrera militar: tablas en el cuello, charreteras y botones en lugar de camisa. */
  uniform?: boolean;
};

function drawCharacterCanvas(
  style: ActorStyle,
  view: ActorView,
  phase: number,
  blink: boolean,
  expression: ActorExpression = "smirk"
): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 400;
  c.height = 680;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, c.width, c.height);

  const ink = "#1e1622";
  const skin = "#fffdf8";
  const shade = "rgba(30, 22, 34, 0.12)";
  const jacket = style.jacket || "#f5c43d";
  const hair = style.hair || "#d96b27";
  const scarf = (style as any).scarf as string | undefined;
  const stepPhase = Math.sin(phase);
  const isTurn = view === "side";

  const drawStick = (x1: number, y1: number, x2: number, y2: number, w = 11, col = ink) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };

  const drawFoot = (x: number, y: number, rx = 18, ry = 8) => {
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  };

  const drawHand = (x: number, y: number, r = 9.5) => {
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };

  const swing = isTurn ? stepPhase * 18 : stepPhase * 10;
  const armSwing = isTurn ? stepPhase * 20 : stepPhase * 14;
  const bob = Math.abs(stepPhase) * 6;
  const torsoTop = 278 - bob;
  const torsoBot = 432 - bob;
  const hipY = torsoBot - 4;
  const torsoW = isTurn ? 98 : 112;
  const cx = 200;

  // --- PIERNAS DELGADAS ---
  const lLift = Math.max(0, swing);
  const rLift = Math.max(0, -swing);
  const legSpreadX = isTurn ? 18 : 22;
  const legFootX = isTurn ? 22 : 26;
  drawStick(cx - legSpreadX, hipY, cx - legFootX, 636 - lLift, 11, isTurn ? "#342a3b" : ink);
  drawStick(cx + legSpreadX, hipY, cx + legFootX, 636 - rLift, 11, ink);
  drawFoot(cx - legFootX - (isTurn ? 2 : 6), 636 - lLift, 17, 8);
  drawFoot(cx + legFootX + (isTurn ? 8 : 6), 636 - rLift, 18, 8);

  // --- TORSO COMPACTO ---
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(cx - torsoW / 2, torsoTop, torsoW, torsoBot - torsoTop, 28);
  ctx.fillStyle = jacket;
  ctx.fill();

  ctx.save();
  ctx.clip();
  ctx.fillStyle = shade;
  ctx.fillRect(cx + torsoW * 0.14, torsoTop, torsoW * 0.45, torsoBot - torsoTop);

  if (view !== "back" && style.uniform) {
    // Guerrera: tablas rojas en el cuello, placket central y botones dorados
    const px = isTurn ? cx + 10 : cx;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(px, torsoTop + 6);
    ctx.lineTo(px, torsoBot - 2);
    ctx.stroke();

    // tablas del cuello
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(px + s * 21, torsoTop + 16);
      ctx.rotate(s * 0.28);
      ctx.fillStyle = "#c62828";
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-11, -15, 22, 30, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#f5c43d";
      ctx.fillRect(-7, -4, 14, 4);
      ctx.restore();
    }
    // botones
    ctx.fillStyle = "#f5c43d";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.5;
    for (let b = 0; b < 3; b++) {
      const by = torsoTop + 62 + b * 28;
      ctx.beginPath();
      ctx.arc(px + 9, by, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (view !== "back") {
    const shirtW = isTurn ? 34 : 42;
    const shirtX = isTurn ? cx - shirtW / 2 + 12 : cx - shirtW / 2;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(shirtX, torsoTop, shirtW, torsoBot - torsoTop);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(shirtX, torsoTop);
    ctx.lineTo(shirtX, torsoBot);
    ctx.moveTo(shirtX + shirtW, torsoTop);
    ctx.lineTo(shirtX + shirtW, torsoBot);
    ctx.stroke();

    ctx.fillStyle = "#22c55e";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(isTurn ? cx + 32 : cx + 28, torsoTop + 48, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // --- CHARRETERAS Y CINTURÓN (guerrera) ---
  if (style.uniform) {
    ctx.save();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4.5;
    for (const s of [-1, 1]) {
      const ex = cx + s * (torsoW / 2 - (s < 0 ? 22 : 16));
      ctx.fillStyle = "#c62828";
      ctx.beginPath();
      ctx.roundRect(ex - 17, torsoTop + 4, 34, 14, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#f5c43d";
      ctx.fillRect(ex - 5, torsoTop + 4, 10, 14);
    }
    ctx.fillStyle = "#2a2018";
    ctx.fillRect(cx - torsoW / 2 + 3, torsoBot - 30, torsoW - 6, 16);
    ctx.strokeRect(cx - torsoW / 2 + 3, torsoBot - 30, torsoW - 6, 16);
    ctx.fillStyle = "#f5c43d";
    ctx.fillRect((isTurn ? cx + 8 : cx) - 11, torsoBot - 33, 22, 22);
    ctx.strokeRect((isTurn ? cx + 8 : cx) - 11, torsoBot - 33, 22, 22);
    ctx.restore();
  }

  ctx.strokeStyle = ink;
  ctx.lineWidth = 7.5;
  ctx.beginPath();
  ctx.roundRect(cx - torsoW / 2, torsoTop, torsoW, torsoBot - torsoTop, 28);
  ctx.stroke();
  ctx.restore();

  // --- BUFANDA OPCIONAL ---
  if (scarf) {
    ctx.fillStyle = scarf;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(cx - torsoW * 0.46, torsoTop - 10, torsoW * 0.92, 26, 12);
    ctx.fill();
    ctx.stroke();
    if (view !== "back") {
      const tx = isTurn ? cx + 8 : cx + 16;
      ctx.beginPath();
      ctx.roundRect(tx, torsoTop + 8, 20, 48, 8);
      ctx.fill();
      ctx.stroke();
    }
  }

  // --- BRAZOS DELGADOS ---
  const lx1 = cx - torsoW / 2 + 4;
  const rx1 = cx + torsoW / 2 - 4;
  const lhy = 436 - bob + armSwing * 0.5;
  const rhy = 436 - bob - armSwing * 0.5;
  drawStick(lx1, torsoTop + 34, lx1 - (isTurn ? 20 : 26), torsoTop + 98, 10.5, isTurn ? "#342a3b" : ink);
  drawStick(lx1 - (isTurn ? 20 : 26), torsoTop + 98, lx1 - (isTurn ? 12 : 18), lhy, 10.5, isTurn ? "#342a3b" : ink);
  drawHand(lx1 - (isTurn ? 12 : 18), lhy, 9.5);

  drawStick(rx1, torsoTop + 34, rx1 + (isTurn ? 24 : 26), torsoTop + 98, 10.5, ink);
  drawStick(rx1 + (isTurn ? 24 : 26), torsoTop + 98, rx1 + (isTurn ? 16 : 18), rhy, 10.5, ink);
  drawHand(rx1 + (isTurn ? 16 : 18), rhy, 9.5);

  // --- CABEZA BLANCA GRANDE ---
  const headY = 178 - bob;
  const headRx = 88;
  const headRy = 86;

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, headY, headRx, headRy, 0, 0, Math.PI * 2);
  ctx.fillStyle = skin;
  ctx.fill();

  ctx.save();
  ctx.clip();
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.ellipse(cx + 22, headY + 14, headRx, headRy, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = ink;
  ctx.lineWidth = 8.5;
  ctx.beginPath();
  ctx.ellipse(cx, headY, headRx, headRy, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // --- PELO ESTILIZADO ---
  ctx.save();
  ctx.fillStyle = hair;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 7;
  ctx.lineJoin = "round";

  if (view === "back") {
    ctx.beginPath();
    ctx.ellipse(cx, headY - 12, headRx + 2, headRy * 0.85, 0, Math.PI * 0.9, Math.PI * 2.1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(cx - headRx + 4, headY - 24);
    ctx.quadraticCurveTo(cx - headRx + 18, headY - headRy - 18, cx - 22, headY - headRy - 6);
    ctx.quadraticCurveTo(cx - 10, headY - headRy - 42, cx + 18, headY - headRy - 10);
    ctx.quadraticCurveTo(cx + 58, headY - headRy - 32, cx + 64, headY - headRy + 10);
    ctx.quadraticCurveTo(cx + headRx + 12, headY - 36, cx + headRx - 2, headY - 16);
    ctx.quadraticCurveTo(cx + 38, headY - 48, cx - 10, headY - 42);
    ctx.quadraticCurveTo(cx - 48, headY - 46, cx - headRx + 4, headY - 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // --- GORRA DE PLATO OPCIONAL ---
  if (style.cap) {
    const capY = headY - headRy + 4;
    ctx.save();
    ctx.strokeStyle = ink;
    ctx.lineJoin = "round";
    // corona
    ctx.fillStyle = style.cap;
    ctx.lineWidth = 7.5;
    ctx.beginPath();
    ctx.roundRect(cx - headRx - 12, headY - headRy - 46, headRx * 2 + 24, 72, 30);
    ctx.fill();
    ctx.stroke();
    // galón rojo
    ctx.fillStyle = "#8f2220";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(cx - headRx - 4, capY - 26, headRx * 2 + 8, 34, 12);
    ctx.fill();
    ctx.stroke();
    if (view === "back") {
      // vista trasera: franja roja y costura, sin visera ni emblema
      ctx.fillStyle = "#8f2220";
      ctx.fillRect(cx - 5, capY - 26, 10, 76);
    } else {
      // emblema dorado
      ctx.fillStyle = "#f5c43d";
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, capY - 9, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // visera
      ctx.fillStyle = "#15121b";
      ctx.strokeStyle = ink;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(cx - headRx + 6, capY + 8);
      ctx.quadraticCurveTo(cx, capY + 44, cx + headRx - 6, capY + 8);
      ctx.quadraticCurveTo(cx, capY + 22, cx - headRx + 6, capY + 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // --- CARA EXPRESIVA ---
  if (view !== "back") {
    const ey = headY + 4;
    if (blink) {
      drawStick(cx - 34, ey, cx - 14, ey, 6, ink);
      drawStick(cx + 14, ey, cx + 34, ey, 6, ink);
    } else if (expression === "surprised") {
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.ellipse(cx - 24, ey, 8.5, 12, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 24, ey, 8.5, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (expression === "happy") {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(cx - 24, ey + 6, 12, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + 24, ey + 6, 12, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else {
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.ellipse(cx - 24, ey + 2, 7.5, 9.5, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 24, ey + 2, 7.5, 9.5, 0, 0, Math.PI * 2);
      ctx.fill();
      if (expression === "smirk" || expression === "angry") {
        ctx.fillStyle = skin;
        ctx.fillRect(cx - 36, ey - 10, 24, 9);
        ctx.fillRect(cx + 12, ey - 10, 24, 9);
        drawStick(cx - 35, ey - 1, cx - 13, ey - 1, 5, ink);
        drawStick(cx + 13, ey - 1, cx + 35, ey - 1, 5, ink);
      }
    }

    if (expression === "angry") {
      drawStick(cx - 36, ey - 28, cx - 14, ey - 18, 6, ink);
      drawStick(cx + 14, ey - 18, cx + 36, ey - 28, 6, ink);
    } else if (expression === "worried") {
      drawStick(cx - 36, ey - 18, cx - 14, ey - 28, 6, ink);
      drawStick(cx + 14, ey - 28, cx + 36, ey - 18, 6, ink);
    } else if (expression === "surprised") {
      drawStick(cx - 36, ey - 32, cx - 14, ey - 36, 6, ink);
      drawStick(cx + 14, ey - 36, cx + 36, ey - 32, 6, ink);
    } else {
      drawStick(cx - 36, ey - 22, cx - 14, ey - 26, 6, ink);
      drawStick(cx + 14, ey - 28, cx + 36, ey - 20, 6, ink);
    }

    if (style.mustache) {
      ctx.strokeStyle = "#3b2416";
      ctx.lineWidth = 10;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cx - 32, ey + 22);
      ctx.quadraticCurveTo(cx - 14, ey + 14, cx, ey + 22);
      ctx.quadraticCurveTo(cx + 14, ey + 14, cx + 32, ey + 22);
      ctx.stroke();
    }

    ctx.strokeStyle = ink;
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    if (expression === "surprised") {
      ctx.beginPath();
      ctx.ellipse(cx, ey + 34, 9, 12, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (expression === "worried" || expression === "angry") {
      ctx.beginPath();
      ctx.arc(cx, ey + 44, 15, Math.PI * 1.2, Math.PI * 1.8);
      ctx.stroke();
    } else if (expression === "neutral") {
      drawStick(cx - 14, ey + 34, cx + 14, ey + 34, 6, ink);
    } else if (expression === "happy") {
      ctx.beginPath();
      ctx.arc(cx, ey + 24, 18, 0.15, Math.PI - 0.15);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(cx + 4, ey + 26, 16, 0.25, Math.PI * 0.85);
      ctx.stroke();
    }
  }

  return c;
}


export class ToonActor {
  mesh: THREE.Mesh;
  private mat: THREE.MeshBasicMaterial;
  private style: ActorStyle;
  private cache = new Map<string, THREE.CanvasTexture>();
  private lastKey = "";

  constructor(style: ActorStyle, width = 2.3, height = 3.9) {
    this.style = style;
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

  private getTex(view: ActorView, bucket: number, blink: boolean, expression: ActorExpression = "smirk") {
    const key = `${view}|${bucket}|${blink ? 1 : 0}|${expression}`;
    let tex = this.cache.get(key);
    if (!tex) {
      const phase = bucket / 2; // valores: -1, -0.5, 0, 0.5, 1
      tex = new THREE.CanvasTexture(drawCharacterCanvas(this.style, view, phase, blink, expression));
      tex.colorSpace = THREE.SRGBColorSpace;
      this.cache.set(key, tex);
    }
    return tex;
  }

  /** Actualiza orientación (front/side/back), espejo horizontal y ciclo de caminata */
  update(opts: {
    view: ActorView;
    facing?: 1 | -1;
    expression?: ActorExpression; // 1 = derecha, -1 = izquierda (en vista side)
    walkPhase?: number; // ángulo en radianes
    blink?: boolean;
    camPos: THREE.Vector3;
  }) {
    const bucket = Math.round(Math.sin(opts.walkPhase ?? 0) * 2); // -2..2 -> pocas texturas cacheadas
    const blink = opts.blink ?? false;
    const expr = opts.expression ?? "smirk";
    const key = `${opts.view}|${bucket}|${blink ? 1 : 0}|${expr}`;
    if (key !== this.lastKey) {
      this.mat.map = this.getTex(opts.view, bucket, blink, expr);
      this.mat.needsUpdate = true;
      this.lastKey = key;
    }
    const sign = opts.view === "side" ? (opts.facing ?? 1) : 1;
    this.mesh.scale.x = sign;
    this.mesh.lookAt(opts.camPos.x, this.mesh.position.y, opts.camPos.z);
  }

  /** Multiplica el dibujo por un color: tinte de la luz de la escena (blanco = sin tinte). */
  setTint(color: THREE.ColorRepresentation) {
    this.mat.color.set(color);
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
