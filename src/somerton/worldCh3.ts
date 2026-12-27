// Chapter 3 world — "El libro y el código": the hidden watch pocket in the trousers (June 1949), the rolled paper
// slip under the magnifier, the open Rubaiyat (quote / torn last page / fragment fitting back), the Glenelg
// convertible where the book was found, and the back cover of the book under a UV lamp (where the five pencilled
// lines live; the lines themselves are drawn as an exact DOM overlay in Ch3BookCode.tsx).
// Sets live at x = 0 / 40 / 80 / 120 / 160.
import * as THREE from "three";
import {
  addBlobShadow,
  addBox,
  addCyl,
  addGlow,
  addPlane,
  addSheet,
  addSphere,
  basic,
  gradientTexture,
  makeCanvasTexture,
  makeDeskLamp,
  makeDust,
  makeMagnifier,
  rr,
  std,
  type DeskLamp,
  type Dust,
} from "./kit";
import { COLORS } from "./theme";

export const CH3_OFFSETS = { pocket: 0, slip: 40, book: 80, uv: 120, car: 160 } as const;

export type Ch3World = {
  root: THREE.Group;
  pocket: { group: THREE.Group; lamp: DeskLamp; slipGlow: THREE.Sprite; dust: Dust };
  slip: { group: THREE.Group; lamp: DeskLamp; mag: THREE.Group; dust: Dust };
  book: { group: THREE.Group; open: THREE.Group; rightFull: THREE.Mesh; rightTorn: THREE.Mesh; hole: THREE.Mesh; fragment: THREE.Mesh; lamp: DeskLamp; dust: Dust; mag: THREE.Group };
  uv: {
    group: THREE.Group;
    uvLamp: DeskLamp;
    warmLamp: DeskLamp;
    uvFill: THREE.PointLight;
    fill: THREE.PointLight;
    coverMat: THREE.MeshStandardMaterial;
    marks: THREE.Mesh;
    marksMat: THREE.MeshBasicMaterial;
    pencil: THREE.Mesh;
    dustUV: Dust;
    dustWarm: Dust;
    glow: THREE.Sprite;
  };
  car: { group: THREE.Group; bookGlow: THREE.Sprite; lampGlow: THREE.Sprite; car: THREE.Group };
};

// ------------------------------------------------------------------------------------------------ textures
function twillTexture(base = "#2c2f36", line = "rgba(255,255,255,0.055)"): THREE.CanvasTexture {
  return makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = line;
    ctx.lineWidth = 2;
    for (let i = -h; i < w + h; i += 9) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + h * 0.6, h);
      ctx.stroke();
    }
    let s = 31;
    const rnd = () => {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
    for (let i = 0; i < 2600; i++) {
      ctx.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.06)";
      ctx.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 4, 1.5);
    }
  });
}

function slipTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(720, 400, (ctx, w, h) => {
    ctx.fillStyle = "#e7dcc4";
    ctx.fillRect(0, 0, w, h);
    let s = 5;
    const rnd = () => {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = `rgba(120,95,60,${0.03 + rnd() * 0.05})`;
      ctx.beginPath();
      ctx.ellipse(rnd() * w, rnd() * h, 10 + rnd() * 40, 6 + rnd() * 22, rnd() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // torn top and bottom edges
    ctx.strokeStyle = "rgba(70,52,30,0.4)";
    ctx.lineWidth = 4;
    ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.fillStyle = "#231b13";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.direction = "rtl";
    ctx.font = '700 138px Tahoma, "DejaVu Sans", Arial, sans-serif';
    ctx.fillText("تمام شد", w / 2, h * 0.4);
    ctx.direction = "ltr";
    ctx.fillStyle = "#3b2d1e";
    ctx.font = '700 44px "Courier New", monospace';
    ctx.fillText("T A M Á M   S H U D", w / 2, h * 0.74);
  });
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number): number {
  const words = text.split(/\s+/);
  let line = "";
  let yy = y;
  for (const w of words) {
    const test = line ? line + " " + w : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      yy += lineHeight;
      line = w;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, yy);
    yy += lineHeight;
  }
  return yy;
}

function bookPageTexture(kind: "left" | "quote" | "torn"): THREE.CanvasTexture {
  const W = 720;
  const H = 1000;
  const tex = makeCanvasTexture(W, H, (ctx, w, h) => {
    ctx.fillStyle = "#e8ddc4";
    ctx.fillRect(0, 0, w, h);
    // gutter shadow on the spine side
    const g = ctx.createLinearGradient(kind === "left" ? w : 0, 0, kind === "left" ? w - 100 : 100, 0);
    g.addColorStop(0, "rgba(40,28,16,0.4)");
    g.addColorStop(1, "rgba(40,28,16,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    let s = kind.length * 13 + 3;
    const rnd = () => {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
    for (let i = 0; i < 70; i++) {
      ctx.fillStyle = `rgba(120,95,60,${0.02 + rnd() * 0.04})`;
      ctx.beginPath();
      ctx.ellipse(rnd() * w, rnd() * h, 12 + rnd() * 50, 8 + rnd() * 26, rnd() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (kind === "left") {
      ctx.fillStyle = "#2a2118";
      ctx.font = '700 38px Georgia, "Times New Roman", serif';
      ctx.fillText("THE RUBAIYAT", w / 2, 268);
      ctx.fillText("OF", w / 2, 316);
      ctx.font = '700 88px Georgia, "Times New Roman", serif';
      ctx.fillText("OMAR", w / 2, 420);
      ctx.fillText("KHAYYÁM", w / 2, 510);
      ctx.font = '700 30px Georgia, "Times New Roman", serif';
      ctx.fillStyle = "rgba(42,33,24,0.75)";
      ctx.fillText("Translated into English Verse", w / 2, 612);
      ctx.fillText("EDWARD FITZGERALD", w / 2, 652);
      // ornament
      ctx.strokeStyle = "rgba(120,40,34,0.75)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(w / 2 - 90, 716);
      ctx.lineTo(w / 2 + 90, 716);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(w / 2, 716, 12, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(120,40,34,0.75)";
      ctx.fill();
      // inner frame
      ctx.strokeStyle = "rgba(60,44,28,0.35)";
      ctx.lineWidth = 3;
      ctx.strokeRect(26, 26, w - 52, h - 52);
      void rr;
      return;
    }
    // quote / torn right page
    ctx.fillStyle = "#2a2118";
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.font = 'italic 700 42px Georgia, "Times New Roman", serif';
    ctx.fillText("XXXI", 92, 122);
    const lines = [
      "And this delightful Herb whose tender Green",
      "Fledges the River's Lip on which we lean—",
      "Ah, lean upon it lightly! for who knows",
      "From what once lovely Lip it springs unseen!",
    ];
    // fit the widest verse line inside the text column (x = 90 .. w - 86)
    const colX = 90;
    const colW = w - 86 - colX;
    ctx.font = 'italic 700 40px Georgia, "Times New Roman", serif';
    let maxLine = 0;
    for (const l of lines) maxLine = Math.max(maxLine, ctx.measureText(l).width);
    const size = Math.min(40, Math.floor((40 * colW) / maxLine));
    ctx.font = `italic 700 ${size}px Georgia, "Times New Roman", serif`;
    let y = 214;
    for (const l of lines) {
      ctx.fillText(l, colX, y);
      y += Math.round(size * 1.56);
    }
    ctx.font = 'italic 700 33px Georgia, "Times New Roman", serif';
    ctx.fillStyle = "rgba(42,33,24,0.62)";
    y += 30;
    y = wrapText(ctx, "And this delightful Herb... the last line of the quatrain is the one the librarians recognised at once.", colX + 4, y, colW - 8, 50) + 20;
    ctx.textAlign = "right";
    ctx.font = '700 32px Georgia, "Times New Roman", serif';
    ctx.fillStyle = "#2a2118";
    ctx.fillText("— 61 —", w - 92, h - 76);
    if (kind === "torn") {
      // ragged torn corner (bottom-right): erase and shade the tear
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      ctx.beginPath();
      ctx.moveTo(w + 10, h * 0.62);
      ctx.lineTo(w * 0.58, h + 10);
      const steps = 10;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = w * 0.58 + t * (w * 0.42);
        const yy = h + 10 - t * (h * 0.38);
        ctx.lineTo(x - 8 + (rnd() - 0.5) * 30, yy - 8 + (rnd() - 0.5) * 30);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = "rgba(236,226,202,0.85)";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(w + 4, h * 0.62);
      ctx.lineTo(w * 0.58, h + 4);
      ctx.stroke();
      ctx.strokeStyle = "rgba(60,42,26,0.55)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(w - 2, h * 0.62 + 8);
      ctx.lineTo(w * 0.58 + 8, h - 2);
      ctx.stroke();
    }
  });
  return tex;
}

/** The torn corner itself: a small paper triangle whose right angle sits bottom-right; ragged hypotenuse upper-left. */
function fragmentTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(480, 614, (ctx, w, h) => {
    ctx.fillStyle = "#ece2ca";
    ctx.fillRect(0, 0, w, h);
    let s = 77;
    const rnd = () => {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
    for (let i = 0; i < 46; i++) {
      ctx.fillStyle = `rgba(120,95,60,${0.025 + rnd() * 0.045})`;
      ctx.beginPath();
      ctx.ellipse(rnd() * w, rnd() * h, 12 + rnd() * 46, 8 + rnd() * 24, rnd() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // fade-in of the page toward the spine side (top-left of the fragment is brighter)
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, "rgba(40,28,16,0.26)");
    g.addColorStop(0.45, "rgba(40,28,16,0.05)");
    g.addColorStop(1, "rgba(40,28,16,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // tail of the last italic line + page number near the outer corner
    ctx.fillStyle = "rgba(42,33,24,0.72)";
    ctx.textAlign = "right";
    ctx.font = 'italic 700 36px Georgia, "Times New Roman", serif';
    ctx.fillText("unseen!", w - 46, 300);
    ctx.font = '700 42px Georgia, "Times New Roman", serif';
    ctx.fillText("— 61 —", w - 54, h - 50);
    // erase the upper-left half, ragged along the hypotenuse from top-right to bottom-left
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.moveTo(w + 10, -10);
    ctx.lineTo(-10, -10);
    ctx.lineTo(-10, h + 10);
    const steps = 11;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      ctx.lineTo(t * w + (rnd() - 0.5) * 26, h - t * h + (rnd() - 0.5) * 26);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // fibrous torn edge
    ctx.strokeStyle = "rgba(236,226,202,0.9)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(w, 0);
    ctx.lineTo(0, h);
    ctx.stroke();
    ctx.strokeStyle = "rgba(70,50,30,0.5)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w - 6, 8);
    ctx.lineTo(8, h - 6);
    ctx.stroke();
  });
}

/** Faint pencil marks (illegible smudges arranged like short rows) for the UV shot. */
function uvMarksTexture(): THREE.CanvasTexture {
  const W = 900;
  const H = 560;
  return makeCanvasTexture(W, H, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    let s = 41;
    const rnd = () => {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
    ctx.lineCap = "round";
    // 5 rows of smudged strokes: abstract pencil traces (the exact letters are the DOM overlay's job)
    const rows = 5;
    for (let r = 0; r < rows; r++) {
      const y = h * 0.2 + r * (h * 0.14);
      const x0 = w * 0.16 + (r % 2) * 24;
      const n = 22;
      for (let i = 0; i < n; i++) {
        const x = x0 + i * 26 + (rnd() - 0.5) * 5;
        const len = r > 0 ? 22 + rnd() * 28 : 20;
        ctx.strokeStyle = `rgba(214,205,255,${0.22 + rnd() * 0.3})`;
        ctx.lineWidth = 3.4 + rnd() * 1.6;
        ctx.beginPath();
        ctx.moveTo(x, y - len / 2 + (rnd() - 0.5) * 4);
        ctx.bezierCurveTo(x + (rnd() - 0.5) * 18, y - len / 4, x + (rnd() - 0.5) * 18, y + len / 4, x + (rnd() - 0.5) * 6, y + len / 2 + (rnd() - 0.5) * 4);
        ctx.stroke();
      }
    }
  });
}

/** Pencil scribble on a paper note (abstract handwriting loops, no invented digits). */
function pencilNoteTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(900, 360, (ctx, w, h) => {
    ctx.fillStyle = "#ddd2b8";
    ctx.fillRect(0, 0, w, h);
    let s = 13;
    const rnd = () => {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = `rgba(120,95,60,${0.03 + rnd() * 0.05})`;
      ctx.beginPath();
      ctx.ellipse(rnd() * w, rnd() * h, 10 + rnd() * 50, 6 + rnd() * 24, rnd() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // pencil loops
    ctx.strokeStyle = "rgba(48,44,40,0.78)";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    let x = 110;
    const y = 170;
    ctx.moveTo(x, y);
    for (let i = 0; i < 7; i++) {
      const nx = x + 54 + rnd() * 16;
      ctx.bezierCurveTo(x + 18, y - 62, x + 44, y - 62, nx - 12, y + 6);
      ctx.bezierCurveTo(nx - 2, y + 42, nx + 16, y + 6, nx, y);
      x = nx;
    }
    ctx.stroke();
    // gap + second group
    ctx.beginPath();
    let x2 = 560;
    ctx.moveTo(x2, y);
    for (let i = 0; i < 4; i++) {
      const nx = x2 + 56 + rnd() * 14;
      ctx.bezierCurveTo(x2 + 16, y - 58, x2 + 42, y - 58, nx - 12, y + 4);
      ctx.bezierCurveTo(nx - 2, y + 38, nx + 14, y + 6, nx, y);
      x2 = nx;
    }
    ctx.stroke();
    // pencil underline
    ctx.strokeStyle = "rgba(48,44,40,0.6)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(96, 250);
    ctx.quadraticCurveTo(430, 262, 790, 244);
    ctx.stroke();
    // faint paper edge
    ctx.strokeStyle = "rgba(70,52,30,0.35)";
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, w - 20, h - 20);
  });
}

// ------------------------------------------------------------------------------------------------ pocket set
function buildPocket(): Ch3World["pocket"] {
  const g = new THREE.Group();
  g.name = "ch3-pocket";

  const wood = std("#2a1c12", { roughness: 0.62 });
  addBox(g, 5.4, 0.12, 3.0, wood, [0, 0.9, 0.3]);
  addBox(g, 5.2, 0.78, 0.16, std("#150e09", { roughness: 0.8 }), [0, 0.5, 1.72]);
  addPlane(g, 12, 6, std("#070b13", { roughness: 1 }), [0, 2.4, -2.2]);
  addBox(g, 3.2, 2.0, 0.1, std("#0b131d", { roughness: 0.92 }), [0, 2.0, -2.05]);
  for (let i = -1; i <= 1; i++) addBox(g, 0.04, 1.9, 0.03, std("#172231", { roughness: 0.9 }), [i * 1.05, 2.0, -1.99]);

  // folded trousers in grey-blue twill: waistband along the back, legs folded toward the camera
  const twill = new THREE.MeshStandardMaterial({ map: twillTexture("#3b4252"), roughness: 0.95 });
  const twillLeg = new THREE.MeshStandardMaterial({ map: twillTexture("#454d5f"), roughness: 0.95 });
  const waistMat = new THREE.MeshStandardMaterial({ map: twillTexture("#343b4b"), roughness: 0.95 });
  const trimMat = new THREE.MeshStandardMaterial({ map: twillTexture("#2b313e"), roughness: 0.95 });
  addBlobShadow(g, 3.9, 2.1, [0, 0.962, 0.44], 0.55, 0.03);
  addBox(g, 3.3, 0.14, 1.5, twill, [0, 1.03, 0.44]);
  // folded leg layer on top (soft stacked silhouette)
  addBox(g, 3.22, 0.045, 0.74, twillLeg, [0.02, 1.1225, 0.82]);
  addBox(g, 3.22, 0.03, 0.56, twillLeg, [-0.03, 1.16, 0.9], [0, 0.012, 0]);
  // waistband (raised strip across the back)
  addBox(g, 3.3, 0.085, 0.32, waistMat, [0, 1.125, -0.21]);
  // belt loops
  for (const x of [-1.45, -0.82, 0.98, 1.5]) addBox(g, 0.075, 0.1, 0.335, trimMat, [x, 1.128, -0.21]);
  // button + fly seam
  addCyl(g, 0.03, 0.03, 0.018, std("#4a3822", { roughness: 0.45 }), [-0.28, 1.128, -0.048], [Math.PI / 2, 0, 0], 16);
  addBox(g, 0.012, 0.085, 0.01, trimMat, [-0.28, 1.125, -0.05]);
  // waistband stitching rows (matte thread)
  for (const y of [1.154, 1.097]) addBox(g, 3.24, 0.006, 0.008, std("#a8946a", { roughness: 0.9 }), [0, y, -0.047]);
  // the hidden watch pocket: a welt slit cut into the camera-facing side of the waistband
  addBox(g, 0.46, 0.03, 0.03, std("#06080c", { roughness: 1 }), [0.66, 1.126, -0.046]);
  addBox(g, 0.54, 0.028, 0.034, trimMat, [0.66, 1.152, -0.043]);
  addBox(g, 0.54, 0.028, 0.034, trimMat, [0.66, 1.1, -0.043]);
  addBox(g, 0.03, 0.085, 0.034, trimMat, [0.39, 1.126, -0.043]);
  addBox(g, 0.03, 0.085, 0.034, trimMat, [0.93, 1.126, -0.043]);
  for (let i = 0; i < 10; i++) addBox(g, 0.03, 0.008, 0.012, std("#e0cb92", { roughness: 0.85 }), [0.42 + i * 0.053, 1.166, -0.04]);
  for (let i = 0; i < 10; i++) addBox(g, 0.03, 0.008, 0.012, std("#d4bf88", { roughness: 0.85 }), [0.42 + i * 0.053, 1.087, -0.04]);
  // rolled paper slip poking out of the slit toward the camera
  const slipMat = std("#f3e9d2", { roughness: 0.88, emissive: "#8a7350", emissiveIntensity: 0.42 });
  const slip = addCyl(g, 0.028, 0.028, 0.26, slipMat, [0.7, 1.122, 0.02], [0.66, 0.2, -0.42], 14);
  slip.renderOrder = 2;
  addCyl(g, 0.01, 0.01, 0.262, std("#8a7350", { roughness: 0.9 }), [0.7, 1.122, 0.02], [0.66, 0.2, -0.42], 8);
  const slipGlow = addGlow(g, "#ffd28a", 0.62, [0.75, 1.2, 0.08], 0.42);

  const lamp = makeDeskLamp("amber", 34, 9);
  lamp.group.position.set(-1.55, 0.96, -0.95);
  g.add(lamp.group);
  const cool = new THREE.PointLight("#5c84c6", 5, 9, 1.8);
  cool.position.set(2.5, 2.5, -0.8);
  g.add(cool);
  const hemi = new THREE.HemisphereLight("#33507a", "#080a0f", 0.42);
  g.add(hemi);
  const dust = makeDust(50, [3.6, 1.8, 2.0], "#ffd8a2", 0.02, 51);
  dust.points.position.set(0.4, 1.7, 0.2);
  g.add(dust.points);

  return { group: g, lamp, slipGlow, dust };
}

// ------------------------------------------------------------------------------------------------ slip set
function buildSlip(): Ch3World["slip"] {
  const g = new THREE.Group();
  g.name = "ch3-slip";
  g.position.x = CH3_OFFSETS.slip;

  addBox(g, 5.0, 0.12, 2.8, std("#231710", { roughness: 0.58 }), [0, 0.9, 0.2]);
  addPlane(g, 10, 6, std("#070b13", { roughness: 1 }), [0, 2.3, -1.9]);

  // a dark desk pad under the slip for contrast
  addSheet(g, 0.92, 0.6, null, [0.0, 0.962, 0.12], "#0e141c", [-Math.PI / 2, 0, 0.05], { roughness: 0.98 });
  const sheet = addSheet(g, 0.66, 0.37, slipTexture(), [0.02, 0.9685, 0.1], "#ffffff", [-Math.PI / 2, 0, 0.14], { roughness: 0.95 });
  sheet.renderOrder = 1;

  // magnifier resting on the desk pad at the slip's lower-right corner, handle toward the camera-left
  const mag = makeMagnifier(1.05);
  mag.position.set(0.52, 1.012, 0.36);
  mag.rotation.set(-Math.PI / 2 + 0.08, 0, 0.55);
  g.add(mag);
  addGlow(g, "#ffc27a", 1.0, [0.06, 1.02, 0.14], 0.32);

  const lamp = makeDeskLamp("amber", 32, 9);
  lamp.group.position.set(-1.35, 0.96, -0.65);
  g.add(lamp.group);
  const cool = new THREE.PointLight("#5c84c6", 9, 9, 1.8);
  cool.position.set(1.9, 2.2, 0.2);
  g.add(cool);
  const hemi = new THREE.HemisphereLight("#33507a", "#080a0f", 0.36);
  g.add(hemi);
  const dust = makeDust(44, [3.0, 1.6, 1.8], "#ffd8a2", 0.018, 61);
  dust.points.position.set(0, 1.6, 0.2);
  g.add(dust.points);
  return { group: g, lamp, mag, dust };
}

// ------------------------------------------------------------------------------------------------ open book set
function buildBook(): Ch3World["book"] {
  const g = new THREE.Group();
  g.name = "ch3-book";
  g.position.x = CH3_OFFSETS.book;

  addBox(g, 5.4, 0.12, 3.0, std("#22160f", { roughness: 0.58 }), [0, 0.9, 0.2]);
  addBox(g, 5.2, 0.78, 0.16, std("#140d08", { roughness: 0.8 }), [0, 0.5, 1.72]);
  addPlane(g, 12, 6, std("#070b13", { roughness: 1 }), [0, 2.4, -2.0]);
  // shelves with book spines behind
  addBox(g, 4.4, 0.08, 0.42, std("#101823", { roughness: 0.9 }), [0, 2.2, -1.85]);
  addBox(g, 4.4, 0.08, 0.42, std("#101823", { roughness: 0.9 }), [0, 3.2, -1.85]);
  for (let i = 0; i < 16; i++) {
    const hgt = 0.34 + ((i * 7) % 5) * 0.035;
    addBox(g, 0.085, hgt, 0.26, std(["#3a1f1c", "#1f2c3f", "#2b3326", "#3b2c1b"][i % 4], { roughness: 0.85 }), [-1.75 + i * 0.225, 2.24 + hgt / 2, -1.84]);
  }

  const open = new THREE.Group();
  open.position.set(0.62, 0.96, 0.2);
  open.rotation.y = 0.1;

  // leather cover + gold rules
  addBox(open, 2.0, 0.045, 1.42, std("#2a1911", { roughness: 0.62 }), [0, 0.024, 0]);
  const gold = std("#b08d4f", { metalness: 0.8, roughness: 0.3 });
  addBox(open, 1.9, 0.01, 0.022, gold, [0, 0.05, -0.63]);
  addBox(open, 1.9, 0.01, 0.022, gold, [0, 0.05, 0.63]);
  // page blocks (the right block is a touch lower so the torn corner reads as a dark hole)
  const pageEdge = std("#d9cfb6", { roughness: 0.95 });
  addBox(open, 0.93, 0.042, 1.3, pageEdge, [-0.485, 0.0695, 0]);
  addBox(open, 0.93, 0.036, 1.3, pageEdge, [0.485, 0.066, 0]);
  // dark recess under the torn corner (only seen through the missing triangle)
  const hole = addPlane(open, 0.46, 0.54, basic("#080503", { fog: false }), [0.746, 0.088, 0.3935]);
  hole.rotation.set(-Math.PI / 2, 0, 0);
  hole.renderOrder = 0;
  // page planes
  const lTex = bookPageTexture("left");
  const qTex = bookPageTexture("quote");
  const tTex = bookPageTexture("torn");
  const rightFull = addPlane(open, 0.9, 1.27, new THREE.MeshStandardMaterial({ map: qTex, roughness: 0.93, side: THREE.DoubleSide }), [0.485, 0.0905, 0]);
  rightFull.rotation.set(-Math.PI / 2, 0, 0);
  rightFull.renderOrder = 1;
  const rightTorn = addPlane(open, 0.9, 1.27, new THREE.MeshStandardMaterial({ map: tTex, roughness: 0.93, side: THREE.DoubleSide, transparent: true, alphaTest: 0.4 }), [0.485, 0.0908, 0]);
  rightTorn.rotation.set(-Math.PI / 2, 0, 0);
  rightTorn.renderOrder = 2;
  rightTorn.visible = false;
  const leftPage = addPlane(open, 0.9, 1.27, new THREE.MeshStandardMaterial({ map: lTex, roughness: 0.93, side: THREE.DoubleSide }), [-0.485, 0.0905, 0]);
  leftPage.rotation.set(-Math.PI / 2, 0, 0);
  leftPage.renderOrder = 1;
  // gutter shadow strip at the spine
  addBox(open, 0.05, 0.008, 1.26, basic("#0a0705"), [0, 0.094, 0]);

  // the torn fragment (the missing corner itself, ragged hypotenuse toward the spine)
  const fragment = addPlane(open, 0.378, 0.483, new THREE.MeshStandardMaterial({ map: fragmentTexture(), roughness: 0.94, side: THREE.DoubleSide, transparent: true, alphaTest: 0.4, emissive: "#3a3324", emissiveIntensity: 0.25 }), [0.746, 0.0915, 0.3935]);
  fragment.rotation.set(-Math.PI / 2, 0, 0);
  fragment.renderOrder = 3;
  fragment.visible = false;
  g.add(open);

  // magnifier resting on the desk to the left of the book
  const mag = makeMagnifier(1.35);
  mag.position.set(-1.42, 1.02, 0.72);
  mag.rotation.set(-Math.PI / 2 + 0.06, 0, 2.35);
  g.add(mag);

  const lamp = makeDeskLamp("amber", 36, 10);
  lamp.group.position.set(-1.45, 0.96, -1.0);
  g.add(lamp.group);
  const cool = new THREE.PointLight("#5c84c6", 9, 9, 1.8);
  cool.position.set(2.2, 2.4, -0.4);
  g.add(cool);
  const hemi = new THREE.HemisphereLight("#33507a", "#080a0f", 0.36);
  g.add(hemi);
  const dust = makeDust(64, [4.0, 1.9, 2.2], "#ffd8a2", 0.02, 71);
  dust.points.position.set(0.4, 1.7, 0.2);
  g.add(dust.points);

  return { group: g, open, rightFull, rightTorn, hole, fragment, lamp, dust, mag };
}

// ------------------------------------------------------------------------------------------------ UV back-cover set
function buildUV(): Ch3World["uv"] {
  const g = new THREE.Group();
  g.name = "ch3-uv";
  g.position.x = CH3_OFFSETS.uv;

  addBox(g, 5.4, 0.12, 3.0, std("#131019", { roughness: 0.55 }), [0, 0.9, 0.2]);
  addBox(g, 5.2, 0.78, 0.16, std("#0a0810", { roughness: 0.85 }), [0, 0.5, 1.72]);
  addPlane(g, 12, 6, std("#05060c", { roughness: 1 }), [0, 2.4, -2.0]);
  for (let i = -2; i <= 2; i++) addBox(g, 1.3, 2.4, 0.08, std("#0c1019", { roughness: 0.92 }), [i * 1.6, 2.0, -1.85]);

  // closed book, back cover up
  const coverMat = new THREE.MeshStandardMaterial({ color: "#2a2438", roughness: 0.52, metalness: 0.05, emissive: "#1a1550", emissiveIntensity: 0.15 });
  const leatherDark = std("#1a1524", { roughness: 0.6 });
  const gold = std("#b08d4f", { metalness: 0.8, roughness: 0.3 });
  const bk = new THREE.Group();
  bk.position.set(0.3, 0.96, 0.06);
  bk.rotation.y = -0.08;
  addBox(bk, 1.92, 0.115, 1.36, coverMat, [0, 0.058, 0]);
  addBox(bk, 0.1, 0.12, 1.36, leatherDark, [-0.96, 0.058, 0]);
  for (let i = 0; i < 4; i++) addBox(bk, 0.12, 0.128, 0.035, gold, [-0.96, 0.058, -0.48 + i * 0.32]);
  addBox(bk, 1.84, 0.006, 0.02, gold, [0.02, 0.119, -0.63]);
  addBox(bk, 1.84, 0.006, 0.02, gold, [0.02, 0.119, 0.63]);
  addBox(bk, 0.02, 0.006, 1.26, gold, [-0.86, 0.119, 0]);
  addBox(bk, 0.02, 0.006, 1.26, gold, [0.9, 0.119, 0]);
  // faint UV-visible pencil smudges on the cover (abstract)
  const marksMat = new THREE.MeshBasicMaterial({ map: uvMarksTexture(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const marks = addPlane(bk, 1.36, 0.84, marksMat, [0.06, 0.1255, -0.02]);
  marks.rotation.set(-Math.PI / 2, 0, 0);
  marks.renderOrder = 2;
  // pencil note sheet (phone shot)
  const pencil = addPlane(bk, 1.16, 0.46, new THREE.MeshStandardMaterial({ map: pencilNoteTexture(), roughness: 0.94, side: THREE.DoubleSide }), [0.02, 0.1245, 0.22]);
  pencil.rotation.set(-Math.PI / 2, 0, 0.05);
  pencil.renderOrder = 3;
  pencil.visible = false;
  g.add(bk);

  const uvLamp = makeDeskLamp("uv", 40, 11);
  uvLamp.group.position.set(-1.45, 0.96, -0.55);
  g.add(uvLamp.group);
  const warmLamp = makeDeskLamp("amber", 36, 10);
  warmLamp.group.position.set(1.62, 0.96, -0.85);
  g.add(warmLamp.group);
  const uvFill = new THREE.PointLight("#5c5cff", 10, 9, 1.8);
  uvFill.position.set(0.9, 2.0, 0.9);
  g.add(uvFill);
  const fill = new THREE.PointLight("#ffcf99", 8, 8, 1.8);
  fill.position.set(-0.4, 2.3, 2.0);
  g.add(fill);
  const hemi = new THREE.HemisphereLight("#2a2a66", "#06060c", 0.34);
  g.add(hemi);
  const glow = addGlow(g, "#7a6cff", 2.6, [0.32, 1.2, 0.1], 0.32);
  const dustUV = makeDust(60, [3.6, 1.9, 2.2], "#9a8cff", 0.022, 81);
  dustUV.points.position.set(0.3, 1.7, 0.2);
  g.add(dustUV.points);
  const dustWarm = makeDust(52, [3.6, 1.9, 2.2], "#ffd8a2", 0.02, 83);
  dustWarm.points.position.set(0.3, 1.7, 0.2);
  dustWarm.points.visible = false;
  g.add(dustWarm.points);

  return { group: g, uvLamp, warmLamp, uvFill, fill, coverMat, marks, marksMat, pencil, dustUV, dustWarm, glow };
}

// ------------------------------------------------------------------------------------------------ Glenelg car set
function buildCar(): Ch3World["car"] {
  const g = new THREE.Group();
  g.name = "ch3-car";
  g.position.x = CH3_OFFSETS.car;

  // night sky backdrop + road
  const sky = gradientTexture([
    [0.0, "#050b18"],
    [0.5, "#0c1c33"],
    [0.8, "#1b3049"],
    [1.0, "#2c3d52"],
  ]);
  addPlane(g, 70, 26, basic("#ffffff", { map: sky, fog: false }), [0, 9.5, -21]);
  const moon = addGlow(g, "#cfe2ff", 9, [7.5, 12.5, -20], 0.75);
  void moon;
  addBox(g, 60, 0.1, 24, std("#141c28", { roughness: 0.72, metalness: 0.25 }), [0, -0.05, 2.5]);
  // footpath, kerb and a low wall behind
  addBox(g, 60, 0.22, 4.4, std("#232c38", { roughness: 0.92 }), [0, 0.11, -5.0]);
  addBox(g, 60, 0.2, 0.24, std("#3a4553", { roughness: 0.85 }), [0, 0.1, -2.75]);
  addBox(g, 60, 0.02, 0.12, basic("#c9a23a", { transparent: true, opacity: 0.5, fog: false }), [0, 0.012, -2.58]);
  // building silhouettes with a few dim lit windows
  const bldMat = std("#0b131f", { roughness: 0.95 });
  for (let i = 0; i < 5; i++) {
    const hgt = 6.5 + ((i * 5) % 3) * 1.4;
    addBox(g, 7.0, hgt, 3.2, bldMat, [-13 + i * 6.6, hgt / 2, -9.5]);
    for (let r = 0; r < 2; r++) {
      const wx = -13 + i * 6.6 - 1.6 + r * 3.0;
      if ((i + r) % 2 === 0) addPlane(g, 0.9, 1.3, basic("#ffc27d", { transparent: true, opacity: 0.5, fog: false }), [wx, 3.4 + (i % 2) * 1.4, -7.88]);
    }
  }
  // street lamp (close enough to rake the car from behind-left)
  addCyl(g, 0.06, 0.085, 4.6, std("#131b26", { roughness: 0.6, metalness: 0.4 }), [-3.2, 2.3, -3.0], undefined, 12);
  addBox(g, 0.06, 0.06, 0.95, std("#131b26", { roughness: 0.6 }), [-3.2, 4.58, -2.56]);
  addSphere(g, 0.2, basic("#ffd28f"), [-3.2, 4.46, -2.08], [1.2, 0.8, 1.2], 14);
  addCyl(g, 0.22, 0.34, 0.2, std("#1b2531", { roughness: 0.5, metalness: 0.4 }), [-3.2, 4.62, -2.08], undefined, 18);
  const lampGlow = addGlow(g, "#ffbe7a", 3.2, [-3.2, 4.4, -2.08], 0.85);
  const street = new THREE.PointLight("#ffb264", 78, 20, 1.6);
  street.position.set(-2.7, 4.0, -1.5);
  g.add(street);

  // 1930s convertible, parked along the kerb (length along X)
  const car = new THREE.Group();
  car.position.set(0.55, 0, -1.25);
  car.rotation.y = 0.14;
  const paint = new THREE.MeshStandardMaterial({ color: "#1f473c", roughness: 0.28, metalness: 0.55 });
  const paintDark = std("#122a23", { roughness: 0.38, metalness: 0.45 });
  const chrome = std("#c8d2dc", { metalness: 0.92, roughness: 0.18 });
  const rubber = std("#0a0c10", { roughness: 0.85 });
  const leather = std("#5c3024", { roughness: 0.58 });

  addBox(car, 4.3, 0.5, 1.72, paint, [0, 0.74, 0]);
  addBox(car, 2.35, 0.42, 1.58, paint, [-0.78, 1.16, 0]);
  addBox(car, 1.75, 0.14, 1.5, paint, [1.32, 1.02, 0]);
  addBox(car, 0.08, 0.44, 1.02, chrome, [2.14, 0.74, 0]);
  for (let i = 0; i < 5; i++) addBox(car, 0.03, 0.4, 0.04, paintDark, [2.185, 0.74, -0.4 + i * 0.2]);
  addSphere(car, 0.055, chrome, [2.16, 1.11, 0], [1.4, 0.9, 0.9], 10);
  for (const z of [-0.58, 0.58]) {
    addSphere(car, 0.135, basic("#ffe6b4", { fog: false }), [2.12, 0.86, z], [0.6, 1, 1], 16);
    addCyl(car, 0.155, 0.155, 0.05, chrome, [2.08, 0.86, z], [0, 0, Math.PI / 2], 18);
    addGlow(car, "#ffe0a8", 0.85, [2.22, 0.86, z], 0.5);
  }
  // bumpers
  addBox(car, 0.09, 0.08, 1.86, chrome, [2.3, 0.48, 0]);
  addBox(car, 0.09, 0.08, 1.86, chrome, [-2.24, 0.48, 0]);
  // fenders, wheels, running boards
  for (const wx of [-1.38, 1.38]) {
    for (const wz of [-0.86, 0.86]) {
      addSphere(car, 0.5, paintDark, [wx, 0.74, wz], [1.45, 0.5, 0.42], 16);
      addCyl(car, 0.38, 0.38, 0.24, rubber, [wx, 0.38, wz], [Math.PI / 2, 0, 0], 22);
      addCyl(car, 0.2, 0.2, 0.26, chrome, [wx, 0.38, wz], [Math.PI / 2, 0, 0], 16);
      addCyl(car, 0.075, 0.075, 0.28, paintDark, [wx, 0.38, wz], [Math.PI / 2, 0, 0], 12);
    }
    addBox(car, 1.1, 0.055, 0.24, paintDark, [wx > 0 ? -0.0 : 0, 0.44, 1.0]);
    addBox(car, 1.1, 0.055, 0.24, paintDark, [0, 0.44, -1.0]);
  }
  // open cabin: seats, dashboard, steering wheel, folded soft-top at the rear
  addBox(car, 0.72, 0.16, 1.32, leather, [-0.28, 1.28, 0]);
  addBox(car, 0.16, 0.46, 1.32, leather, [-0.78, 1.48, 0], [0, 0, 0.16]);
  addBox(car, 0.34, 0.3, 1.42, paintDark, [0.42, 1.3, 0]);
  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.022, 8, 22), std("#1b130e", { roughness: 0.6 }));
  wheelRim.position.set(0.14, 1.42, -0.36);
  wheelRim.rotation.set(0, Math.PI / 2, 0.42);
  car.add(wheelRim);
  addBox(car, 0.72, 0.16, 1.36, std("#2a2a2e", { roughness: 0.9 }), [-1.72, 1.44, 0], [0, 0, 0.08]);
  // windshield
  for (const z of [-0.68, 0.68]) addBox(car, 0.04, 0.5, 0.04, chrome, [0.38, 1.56, z], [0, 0, -0.22]);
  addBox(car, 0.04, 0.04, 1.4, chrome, [0.33, 1.8, 0], [0, 0, -0.22]);
  const glass = addPlane(car, 1.32, 0.46, new THREE.MeshStandardMaterial({ color: "#9fc2e6", transparent: true, opacity: 0.2, roughness: 0.1, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false }), [0.35, 1.57, 0], [0, Math.PI / 2, -0.22]);
  glass.renderOrder = 2;
  // side body highlight strip
  addBox(car, 4.2, 0.025, 0.02, chrome, [0, 0.93, 0.875]);
  addBox(car, 4.2, 0.025, 0.02, chrome, [0, 0.93, -0.875]);

  // the forgotten Rubaiyat on the passenger seat (catches the eye with a soft warm glow)
  const bk = new THREE.Group();
  bk.position.set(-0.2, 1.39, 0.34);
  bk.rotation.y = 0.3;
  addBox(bk, 0.38, 0.075, 0.27, std("#4a281c", { roughness: 0.6, emissive: "#4a2410", emissiveIntensity: 0.45 }), [0, 0, 0]);
  addBox(bk, 0.36, 0.012, 0.24, std("#f2e7cf", { roughness: 0.85, emissive: "#8a6a3a", emissiveIntensity: 0.5 }), [0.01, 0.0, 0]);
  const tagS = addPlane(bk, 0.3, 0.12, new THREE.MeshStandardMaterial({ map: (() => {
    return makeCanvasTexture(384, 160, (ctx, w, h) => {
      ctx.fillStyle = "#e8ddc4";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#2a2118";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = '700 36px "Courier New", monospace';
      ctx.fillText("RUBAIYAT", w / 2, h / 2);
    });
  })(), roughness: 0.9 }), [0.0, 0.042, 0.09], [-Math.PI / 2, 0, 0]);
  tagS.renderOrder = 2;
  car.add(bk);
  const bookGlow = addGlow(car, "#ffd08c", 0.6, [-0.2, 1.46, 0.36], 0.42);
  // little warm pool over the seat so the book reads in the dark cabin
  const seatGlow = new THREE.PointLight("#ffcf8a", 4.5, 3.0, 1.6);
  seatGlow.position.set(-0.1, 1.98, 0.5);
  car.add(seatGlow);
  addBlobShadow(car, 5.4, 3.0, [0, 0.006, 0], 0.65);
  g.add(car);

  const hemi = new THREE.HemisphereLight("#3f6194", "#0a0f18", 0.95);
  g.add(hemi);
  const rim = new THREE.DirectionalLight("#7fa6e6", 1.35);
  rim.position.set(7, 8, -5);
  g.add(rim);
  const key = new THREE.PointLight("#8fb4ee", 30, 24, 1.5);
  key.position.set(4.8, 3.4, 3.4);
  g.add(key);
  const fill = new THREE.PointLight("#ffc27d", 18, 14, 1.8);
  fill.position.set(2.4, 2.4, 3.6);
  g.add(fill);

  return { group: g, bookGlow, lampGlow, car };
}

export function buildCh3World(): Ch3World {
  const root = new THREE.Group();
  root.name = "somerton-ch3";
  const pocket = buildPocket();
  const slip = buildSlip();
  const book = buildBook();
  const uv = buildUV();
  const car = buildCar();
  for (const s of [pocket.group, slip.group, book.group, uv.group, car.group]) s.visible = false;
  root.add(pocket.group, slip.group, book.group, uv.group, car.group);
  return { root, pocket, slip, book, uv, car };
}

export type Ch3Shot = "pocket" | "slip" | "book" | "torn" | "fit" | "car" | "uv" | "phone";

export function applyCh3State(w: Ch3World, shot: Ch3Shot, t: number, fit = 0) {
  w.pocket.group.visible = shot === "pocket";
  w.slip.group.visible = shot === "slip";
  w.book.group.visible = shot === "book" || shot === "torn" || shot === "fit";
  w.car.group.visible = shot === "car";
  w.uv.group.visible = shot === "uv" || shot === "phone";

  // open book variants
  const torn = shot === "torn" || shot === "fit";
  w.book.rightFull.visible = !torn;
  w.book.rightTorn.visible = torn;
  w.book.fragment.visible = torn;
  // fragment starts on the desk beside the book (fit=0), lifts, turns and settles into the torn corner (fit=1)
  const k = fit * fit * (3 - 2 * fit);
  const fx = 0.746 + (1 - k) * 0.56;
  const fz = 0.3935 + (1 - k) * 0.36;
  const fy = 0.006 + k * 0.0855 + Math.sin(Math.PI * fit) * 0.07;
  w.book.fragment.position.set(fx, fy, fz);
  w.book.fragment.rotation.set(-Math.PI / 2, 0, -(1 - k) * 1.15);
  w.book.hole.visible = torn && k < 0.985;

  // lamps / glows
  w.pocket.lamp.light.intensity = 32 * (0.98 + 0.02 * Math.sin(t * 8.7));
  w.pocket.slipGlow.material.opacity = 0.42 + 0.1 * Math.sin(t * 2.1);
  w.slip.lamp.light.intensity = 32 * (0.98 + 0.02 * Math.sin(t * 7.9));
  w.slip.mag.rotation.z = 0.55 + 0.04 * Math.sin(t * 0.6);
  w.book.lamp.light.intensity = 36 * (0.98 + 0.02 * Math.sin(t * 8.3));
  w.book.mag.rotation.z = 2.35 + 0.05 * Math.sin(t * 0.7);
  for (const d of [w.pocket.dust, w.slip.dust, w.book.dust]) {
    d.points.rotation.y = t * 0.025;
    d.points.position.y = 1.68 + 0.05 * Math.sin(t * 0.45);
  }

  // UV vs warm inspection of the back cover
  const uv = shot === "uv";
  w.uv.uvLamp.group.visible = uv;
  w.uv.warmLamp.group.visible = !uv;
  w.uv.uvFill.intensity = uv ? 10 : 0;
  w.uv.fill.intensity = uv ? 2 : 9;
  w.uv.marks.visible = uv;
  w.uv.marksMat.opacity = uv ? 0.62 + 0.16 * Math.sin(t * 1.3) : 0;
  w.uv.pencil.visible = !uv;
  w.uv.coverMat.color.set(uv ? "#221c3c" : "#2a2438");
  w.uv.coverMat.emissive.set(uv ? "#1b1660" : "#120e2a");
  w.uv.coverMat.emissiveIntensity = uv ? 0.42 + 0.06 * Math.sin(t * 2.2) : 0.1;
  w.uv.glow.material.opacity = uv ? 0.3 + 0.05 * Math.sin(t * 2.2) : 0.06;
  (w.uv.glow.material as THREE.SpriteMaterial).color.set(uv ? "#7a6cff" : "#ffb060");
  w.uv.uvLamp.light.intensity = uv ? 40 * (0.97 + 0.03 * Math.sin(t * 12.1)) : 0;
  w.uv.warmLamp.light.intensity = uv ? 0 : 36 * (0.98 + 0.02 * Math.sin(t * 8.9));
  w.uv.dustUV.points.visible = uv;
  w.uv.dustWarm.points.visible = !uv;
  w.uv.dustUV.points.rotation.y = t * 0.03;
  w.uv.dustWarm.points.rotation.y = t * 0.03;

  // Glenelg night
  w.car.lampGlow.material.opacity = 0.82 + 0.05 * Math.sin(t * 1.9);
  w.car.bookGlow.material.opacity = 0.45 + 0.14 * Math.sin(t * 1.6);
  w.car.car.position.y = 0.004 * Math.sin(t * 1.2);
}

// keep a palette reference for overlays that want the UV hue
export const CH3_UV_COLOR = COLORS.uv;
