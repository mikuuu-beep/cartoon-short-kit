// Chapter 4 world — "La enfermera y el espía": overhead map table (beach <-> Jessica Thomson house, red line
// "400 METROS"), the plaster bust in penumbra with a subtle heartbeat pulse, Alf Boxall's intact Rubaiyat, the
// investigation board (red threads, cards, South Australia map, Cold War silhouette), and the unnamed grave with
// fresh flowers. Sets live at x = 0 / 60 / 120 / 180 / 240.
import * as THREE from "three";
import {
  addBlobShadow,
  addBox,
  addGlow,
  addPlane,
  addSphere,
  basic,
  makeCanvasTexture,
  makeDeskLamp,
  makeDust,
  makePlasterBust,
  std,
  type DeskLamp,
  type Dust,
  type PlasterBust,
} from "./kit";
import { COLORS } from "./theme";

export const CH4_OFFSETS = { map: 0, bust: 60, boxall: 120, board: 180, grave: 240 } as const;

export type Ch4World = {
  root: THREE.Group;
  map: {
    group: THREE.Group;
    table: THREE.Group;
    mapMat: THREE.MeshStandardMaterial;
    beachDot: THREE.Mesh;
    houseDot: THREE.Mesh;
    beachGlow: THREE.Sprite;
    houseGlow: THREE.Sprite;
    redLine: THREE.Mesh;
    redLineMat: THREE.MeshBasicMaterial;
    lamp: DeskLamp;
    dust: Dust;
  };
  bust: {
    group: THREE.Group;
    bust: PlasterBust;
    lamp: DeskLamp;
    fill: THREE.PointLight;
    heartLight: THREE.PointLight;
    dust: Dust;
  };
  boxall: {
    group: THREE.Group;
    book: THREE.Group;
    lamp: DeskLamp;
    dust: Dust;
  };
  board: {
    group: THREE.Group;
    board: THREE.Group;
    mapSA: THREE.Mesh;
    silhouette: THREE.Group;
    threads: THREE.Group;
    dust: Dust;
  };
  grave: {
    group: THREE.Group;
    headstone: THREE.Group;
    flowers: THREE.Group;
    lamp: DeskLamp;
    dust: Dust;
  };
};

// ------------------------------------------------------------------------------------------------ textures
function mapTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(1024, 768, (ctx, w, h) => {
    ctx.fillStyle = "#0e2336";
    ctx.fillRect(0, 0, w, h);
    // coast outline fragments (abstract shoreline, not a real map)
    ctx.strokeStyle = "rgba(130,170,200,0.35)";
    ctx.lineWidth = 4;
    let s = 11;
    const rr = () => {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      const x = rr() * w * 0.9 + w * 0.05;
      const y = rr() * h * 0.9 + h * 0.05;
      ctx.moveTo(x, y);
      for (let j = 1; j <= 8; j++) ctx.lineTo(x + (rr() - 0.5) * 140, y + (rr() - 0.5) * 100);
      ctx.stroke();
    }
    // depth soundings labels (abstract, illegible)
    ctx.fillStyle = "rgba(150,185,215,0.45)";
    ctx.font = '700 14px "Courier New", monospace';
    ctx.textAlign = "center";
    for (let i = 0; i < 12; i++) {
      ctx.fillText("≋", w * (0.18 + 0.64 * rr()), h * (0.2 + 0.6 * rr()));
    }
    // beach marker (left) + house marker (right)
    const glow = ctx.createRadialGradient(w * 0.16, h * 0.62, 2, w * 0.16, h * 0.62, 90);
    glow.addColorStop(0, "rgba(255,180,92,0.7)");
    glow.addColorStop(1, "rgba(255,180,92,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(w * 0.16, h * 0.62, 90, 0, Math.PI * 2);
    ctx.fill();
    const houseGlow = ctx.createRadialGradient(w * 0.81, h * 0.55, 2, w * 0.81, h * 0.55, 80);
    houseGlow.addColorStop(0, "rgba(170,150,255,0.5)");
    houseGlow.addColorStop(1, "rgba(170,150,255,0)");
    ctx.fillStyle = houseGlow;
    ctx.beginPath();
    ctx.arc(w * 0.81, h * 0.55, 80, 0, Math.PI * 2);
    ctx.fill();
    // border frame
    ctx.strokeStyle = "rgba(233,224,204,0.25)";
    ctx.lineWidth = 5;
    ctx.strokeRect(24, 24, w - 48, h - 48);
    ctx.strokeStyle = "rgba(120,40,34,0.8)";
    ctx.lineWidth = 3;
    ctx.strokeRect(30, 30, w - 60, h - 60);
  });
}

function houseTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(420, 320, (ctx, w, h) => {
    ctx.fillStyle = "#141c28";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#2a3748";
    ctx.fillRect(20, 60, w - 40, h - 90);
    ctx.fillStyle = "#1a222e";
    ctx.fillRect(110, 10, w - 130, 54); // roof
    ctx.fillStyle = "#e8ddc4";
    ctx.fillRect(130, 116, 32, 42); // door
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = "rgba(255,210,130,0.55)";
      ctx.fillRect(70 + i * 82, 140, 36, 28);
      ctx.fillStyle = "rgba(60,70,85,0.7)";
      ctx.fillRect(70 + i * 82 + 4, 144, 12, 20);
    }
    ctx.strokeStyle = "rgba(233,224,204,0.3)";
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.fillStyle = "rgba(170,150,255,0.55)";
    ctx.font = '700 15px "Courier New", monospace';
    ctx.textAlign = "center";
    ctx.fillText("J. THOMSON · 400 M", w / 2, h - 26);
  });
}

function boardTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(1100, 800, (ctx, w, h) => {
    ctx.fillStyle = "#16202c";
    ctx.fillRect(0, 0, w, h);
    let s = 3;
    const rr = () => {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
    // pin holes + faint smudges
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = `rgba(120,95,60,${0.03 + rr() * 0.06})`;
      ctx.beginPath();
      ctx.arc(rr() * w, rr() * h, 8 + rr() * 16, 0, Math.PI * 2);
      ctx.fill();
    }
    // South Australia silhouette (abstract coastline, grey-blue)
    ctx.fillStyle = "rgba(90,120,150,0.5)";
    ctx.beginPath();
    ctx.moveTo(w * 0.12, h * 0.72);
    for (let i = 1; i <= 10; i++) ctx.lineTo(w * (0.12 + 0.76 * i / 10 + (rr() - 0.5) * 0.04), h * (0.72 + (rr() - 0.5) * 0.18));
    ctx.lineTo(w * 0.88, h * 0.62);
    ctx.lineTo(w * 0.55, h * 0.34);
    ctx.lineTo(w * 0.3, h * 0.44);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(170,200,225,0.45)";
    ctx.lineWidth = 3;
    ctx.stroke();
    // red cross "X" at the find site + label
    ctx.strokeStyle = "rgba(210,58,46,0.95)";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(w * 0.34, h * 0.58);
    ctx.lineTo(w * 0.34 + 34, h * 0.58 - 34);
    ctx.moveTo(w * 0.34 + 34, h * 0.58);
    ctx.lineTo(w * 0.34, h * 0.58 - 34);
    ctx.stroke();
    ctx.fillStyle = "rgba(210,58,46,0.9)";
    ctx.font = '700 17px "Courier New", monospace';
    ctx.textAlign = "center";
    ctx.fillText("SITIO", w * 0.34 + 18, h * 0.58 - 42);
    // pin dots
    ctx.fillStyle = "rgba(233,224,204,0.5)";
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.arc(w * (0.22 + 0.56 * rr()), h * (0.3 + 0.4 * rr()), 6 + rr() * 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = "rgba(233,224,204,0.18)";
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 20, w - 40, h - 40);
  });
}

// ------------------------------------------------------------------------------------------------ map table
function buildMap(): Ch4World["map"] {
  const g = new THREE.Group();
  g.name = "ch4-map";
  g.position.x = CH4_OFFSETS.map;

  const tableMat = std("#1b2430", { roughness: 0.6, metalness: 0.25 });
  addBlobShadow(g, 5.2, 3.2, [0, 0.962, 0.4], 0.5, 0.04);
  addBox(g, 5.2, 0.14, 3.2, tableMat, [0, 0.9, 0.2]);
  addBox(g, 5.0, 0.85, 0.22, std("#10161f", { roughness: 0.8 }), [0, 0.5, 1.72]);
  const top = new THREE.Group();
  top.position.set(0, 0.975, 0.2);
  const mapMat = new THREE.MeshStandardMaterial({ map: mapTexture(), roughness: 0.72, metalness: 0.05 });
  addPlane(top, 4.2, 3.0, mapMat, [0, 0, 0]);
  const glass = addPlane(top, 4.26, 3.06, new THREE.MeshStandardMaterial({ color: "#0b121c", transparent: true, opacity: 0.35, roughness: 0.15, metalness: 0.4, side: THREE.DoubleSide, depthWrite: false }), [0, 0.006, 0]);
  glass.renderOrder = 2;
  // beach dot (amber) left
  const beachDot = addSphere(top, 0.105, basic(COLORS.amberHot, { fog: false }), [-1.45, 0.008, -0.55]);
  const beachGlow = addGlow(top, COLORS.amber, 1.2, [-1.45, 0.02, -0.55], 0.5);
  const beachLab = addPlane(top, 0.95, 0.3, new THREE.MeshStandardMaterial({ map: makeCanvasTexture(360, 120, (ctx, w, h) => {
    ctx.fillStyle = "#0e2336";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = COLORS.amberHot;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = '700 28px "Courier New", monospace';
    ctx.fillText("PLAYA DE SOMERTON", w / 2, h / 2);
  }), roughness: 0.9 }), [-1.9, 0.01, -0.92]);
  beachLab.rotation.set(-Math.PI / 2, 0, 0);
  // house dot (violet) right
  const houseDot = addSphere(top, 0.095, basic(COLORS.uvHi, { fog: false }), [1.6, 0.008, 0.62]);
  const houseGlow = addGlow(top, COLORS.uv, 1.0, [1.6, 0.02, 0.62], 0.5);
  const houseLab = addPlane(top, 0.85, 0.28, new THREE.MeshStandardMaterial({ map: houseTexture(), roughness: 0.9 }), [2.05, 0.01, 0.55]);
  houseLab.rotation.set(-Math.PI / 2, 0, 0);
  top.add(beachDot, beachGlow, beachLab, houseDot, houseGlow, houseLab);
  g.add(top);
  // red line drawn between the two dots
  const redLineMat = new THREE.MeshBasicMaterial({ color: COLORS.redHi, fog: false, depthWrite: false });
  const redLine = addBox(top, 0.05, 0.006, 3.3, redLineMat, [0.08, 0.009, 0.04]);
  redLine.rotation.z = -0.46;
  redLine.renderOrder = 3;

  const lamp = makeDeskLamp("amber", 36, 10);
  lamp.group.position.set(-1.6, 0.96, -0.85);
  g.add(lamp.group);
  const cool = new THREE.PointLight("#5c84c6", 7, 9, 1.8);
  cool.position.set(2.4, 2.2, -0.6);
  g.add(cool);
  const hemi = new THREE.HemisphereLight("#33507a", "#080a0f", 0.38);
  g.add(hemi);
  const dust = makeDust(52, [3.4, 1.7, 2.0], "#ffd8a2", 0.02, 101);
  dust.points.position.set(0, 1.6, 0.2);
  g.add(dust.points);

  return {
    group: g,
    table: top,
    mapMat,
    beachDot,
    houseDot,
    beachGlow,
    houseGlow,
    redLine,
    redLineMat,
    lamp,
    dust,
  };
}

// ------------------------------------------------------------------------------------------------ plaster bust set
function buildBust(): Ch4World["bust"] {
  const g = new THREE.Group();
  g.name = "ch4-bust";
  g.position.x = CH4_OFFSETS.bust;

  addBox(g, 2.2, 0.9, 1.2, std("#101218", { roughness: 0.9 }), [0, 0.45, -0.1]);
  addBox(g, 2.0, 0.05, 1.05, std("#2a1911", { roughness: 0.85 }), [0, 0.92, -0.04]);
  const bust = makePlasterBust(1.05);
  bust.group.position.set(0, 0.96, -0.08);
  g.add(bust.group);
  addBlobShadow(g, 2.6, 1.5, [0, 0.005, -0.08], 0.55, 0.06);

  const lamp = makeDeskLamp("amber", 34, 9);
  lamp.group.position.set(-1.45, 0.96, -0.75);
  lamp.light.position.set(-1.0, 1.0, -0.2);
  g.add(lamp.group);
  const fill = new THREE.PointLight("#ffcf99", 10, 9, 1.8);
  fill.position.set(1.6, 1.9, 0.4);
  g.add(fill);
  // subtle heartbeat light: warm rim that pulses behind the bust
  const heartLight = new THREE.PointLight("#d23a2e", 0, 11, 1.7);
  heartLight.position.set(0, 1.1, -0.75);
  g.add(heartLight);
  const hemi = new THREE.HemisphereLight("#2f3d52", "#070a0f", 0.34);
  g.add(hemi);
  const dust = makeDust(48, [3.2, 1.7, 1.9], "#eec8a0", 0.022, 111);
  dust.points.position.set(0, 1.5, 0.1);
  g.add(dust.points);

  return { group: g, bust, lamp, fill, heartLight, dust };
}

// ------------------------------------------------------------------------------------------------ Alf Boxall intact copy
function buildBoxall(): Ch4World["boxall"] {
  const g = new THREE.Group();
  g.name = "ch4-boxall";
  g.position.x = CH4_OFFSETS.boxall;

  addBox(g, 4.4, 0.12, 2.6, std("#121822", { roughness: 0.7 }), [0, 0.9, 0.2]);
  addBox(g, 4.2, 0.78, 0.14, std("#0c1018", { roughness: 0.85 }), [0, 0.5, 1.72]);
  addPlane(g, 10, 6, std("#070b13", { roughness: 1 }), [0, 2.4, -1.9]);
  // intact Rubaiyat standing on the shelf
  const book = new THREE.Group();
  book.position.set(0.55, 0.955, 0.2);
  book.rotation.y = 0.18;
  addBox(book, 0.1, 0.9, 1.3, std("#2a1911", { roughness: 0.6 }), [0, 0, 0]);
  addBox(book, 0.08, 0.88, 1.26, std("#4a3524", { roughness: 0.9 }), [0.055, 0, 0]);
  const gold = std("#b08d4f", { metalness: 0.8, roughness: 0.3 });
  addBox(book, 0.09, 0.01, 0.024, gold, [0.055, 0.42, -0.58]);
  addBox(book, 0.09, 0.01, 0.024, gold, [0.055, 0.42, 0.58]);
  addBox(book, 0.09, 0.01, 0.024, gold, [0.055, 0.06, -0.58]);
  addBox(book, 0.09, 0.01, 0.024, gold, [0.055, 0.06, 0.58]);
  addPlane(book, 0.86, 0.68, new THREE.MeshStandardMaterial({ map: makeCanvasTexture(344, 272, (ctx, w, h) => {
    ctx.fillStyle = "#e8ddc4";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#2a2118";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = '700 22px "Courier New", monospace';
    ctx.fillText("RUBAIYAT", w / 2, h / 2 - 24);
    ctx.font = '700 14px "Courier New", monospace';
    ctx.fillText("OMAR KHAYYAM", w / 2, h / 2 + 8);
    ctx.strokeStyle = "rgba(42,33,24,0.85)";
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 24, w - 48, h - 48);
  }), roughness: 0.9 }), [0.055, 0, 0.006], [-Math.PI / 2, 0, 0]);
  g.add(book);
  addBlobShadow(g, 4.6, 2.8, [0, 0.005, 0.2], 0.5, 0.04);

  const lamp = makeDeskLamp("amber", 36, 10);
  lamp.group.position.set(-1.55, 0.96, -0.9);
  g.add(lamp.group);
  const cool = new THREE.PointLight("#5c84c6", 8, 9, 1.8);
  cool.position.set(2.2, 2.3, -0.4);
  g.add(cool);
  const hemi = new THREE.HemisphereLight("#33507a", "#080a0f", 0.36);
  g.add(hemi);
  const dust = makeDust(44, [3.4, 1.6, 1.9], "#ffd8a2", 0.018, 121);
  dust.points.position.set(0, 1.55, 0.15);
  g.add(dust.points);

  return { group: g, book, lamp, dust };
}

// ------------------------------------------------------------------------------------------------ investigation board
function buildBoard(): Ch4World["board"] {
  const g = new THREE.Group();
  g.name = "ch4-board";
  g.position.x = CH4_OFFSETS.board;

  const board = new THREE.Group();
  board.position.set(0, 0.9, -0.1);
  addBox(board, 5.2, 3.4, 0.06, std("#101218", { roughness: 0.9 }), [0, 0, 0]);
  const mapMat = new THREE.MeshStandardMaterial({ map: boardTexture(), roughness: 0.75 });
  const mapSA = addPlane(board, 4.6, 2.9, mapMat, [0, 0, 0.004]);
  const frame = addBox(board, 4.72, 3.02, 0.03, std("#1a1610", { roughness: 0.7 }), [0, 0, 0.034]);
  frame.renderOrder = 1;
  g.add(board);

  // Cold War silhouette (spy shadow) upper-right
  const silhouette = new THREE.Group();
  silhouette.position.set(1.55, 1.05, 0.07);
  addBox(silhouette, 0.09, 0.95, 0.02, std("#0a0c11", { roughness: 1 }), [0, 0, 0], [0, 0, 0.06]);
  addSphere(silhouette, 0.13, std("#0a0c11", { roughness: 1 }), [0, 0.62, 0]);
  addBox(silhouette, 0.34, 0.05, 0.02, std("#0a0c11", { roughness: 1 }), [0.12, 0.44, 0]); // arm/coat lapel
  addBox(silhouette, 0.34, 0.05, 0.02, std("#0a0c11", { roughness: 1 }), [-0.12, 0.44, 0]);
  addBox(silhouette, 0.14, 0.5, 0.02, std("#0a0c11", { roughness: 1 }), [0.22, 0.24, 0]); // arm
  addBox(silhouette, 0.14, 0.5, 0.02, std("#0a0c11", { roughness: 1 }), [-0.22, 0.24, 0]);
  addSphere(silhouette, 0.075, std("#0a0c11", { roughness: 1 }), [0.22, -0.08, 0]); // hand
  addSphere(silhouette, 0.075, std("#0a0c11", { roughness: 1 }), [-0.22, -0.08, 0]);
  g.add(silhouette);

  // red threads connecting pins (thin stretched boxes)
  const threads = new THREE.Group();
  const threadMat = new THREE.MeshBasicMaterial({ color: COLORS.redHi, transparent: true, opacity: 0.75, depthWrite: false, fog: false });
  const pins = [[-1.45, 0.85], [-0.55, 1.35], [0.5, 0.75], [1.2, 1.1], [0.6, -0.75], [-1.1, -0.95]];
  const center = [0.15, 0.1];
  for (const p of pins) {
    const dx = center[0] - p[0];
    const dy = center[1] - p[1];
    const len = Math.sqrt(dx * dx + dy * dy);
    const seg = addBox(threads, len, 0.018, 0.018, threadMat, [p[0] + dx / 2, p[1] + dy / 2, 0.02]);
    seg.rotation.z = Math.atan2(dy, dx);
    seg.renderOrder = 2;
    const pin = addSphere(threads, 0.05, basic(COLORS.amberHot, { fog: false }), [p[0], p[1], 0.03]);
    pin.renderOrder = 2;
  }
  board.add(threads);
  g.add(board);

  const dust = makeDust(56, [4.6, 2.8, 1.2], "#eec8a0", 0.02, 131);
  dust.points.position.set(0, 2.0, 0.1);
  g.add(dust.points);

  return { group: g, board, mapSA, silhouette, threads, dust };
}

// ------------------------------------------------------------------------------------------------ unnamed grave
function buildGrave(): Ch4World["grave"] {
  const g = new THREE.Group();
  g.name = "ch4-grave";
  g.position.x = CH4_OFFSETS.grave;

  addBox(g, 6.0, 0.1, 3.6, std("#151c26", { roughness: 0.75 }), [0, 0.05, 0.2]);
  addPlane(g, 14, 8, std("#080c14", { roughness: 1 }), [0, 2.4, -2.2]);
  // rough earth mound + simple headstone
  const headstone = new THREE.Group();
  headstone.position.set(0, 0.95, 0.9);
  addBox(headstone, 1.1, 1.35, 0.12, std("#1a1e26", { roughness: 0.85 }), [0, 0, 0]);
  const plaque = addPlane(headstone, 0.86, 0.52, new THREE.MeshStandardMaterial({ map: makeCanvasTexture(344, 208, (ctx, w, h) => {
    ctx.fillStyle = "#12161e";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(130,110,80,0.45)";
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = "rgba(150,140,125,0.6)";
    ctx.font = '700 20px "Courier New", monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("SIN NOMBRE", w / 2, h / 2 - 12);
    ctx.font = '700 13px "Courier New", monospace';
    ctx.fillText("1949 · SOMERTON", w / 2, h / 2 + 22);
  }), roughness: 0.9 }), [0, 0, 0.006]);
  plaque.renderOrder = 1;
  g.add(headstone);
  addBlobShadow(g, 4.2, 2.6, [0, 0.005, 0.4], 0.5, 0.05);

  // fresh flowers on the mound (pink/white dots in a small bunch)
  const flowers = new THREE.Group();
  flowers.position.set(0, 1.55, 1.45);
  const flowerCols = ["#f4c2c2", "#e8ddc4", "#d23a2e", "#c9b27a"];
  for (let i = 0; i < 14; i++) {
    const col = flowerCols[i % flowerCols.length];
    addSphere(flowers, 0.07 + Math.random() * 0.04, basic(col, { fog: false }), [(Math.random() - 0.5) * 0.7, 0.15 + Math.random() * 0.25, (Math.random() - 0.5) * 0.55], undefined, 10);
  }
  g.add(flowers);

  const lamp = makeDeskLamp("amber", 30, 8);
  lamp.group.position.set(-1.35, 0.96, -0.8);
  g.add(lamp.group);
  const moon = new THREE.DirectionalLight("#7aa2c8", 0.85);
  moon.position.set(-6, 7, 4);
  g.add(moon);
  const fill = new THREE.PointLight("#ffcf99", 10, 9, 1.8);
  fill.position.set(1.6, 1.9, 0.4);
  g.add(fill);
  const hemi = new THREE.HemisphereLight("#2f3d52", "#070a0f", 0.34);
  g.add(hemi);
  const dust = makeDust(50, [4.4, 2.0, 2.2], "#eec8a0", 0.022, 141);
  dust.points.position.set(0, 1.7, 0.3);
  g.add(dust.points);

  return { group: g, headstone, flowers, lamp, dust };
}

export function buildCh4World(): Ch4World {
  const root = new THREE.Group();
  root.name = "somerton-ch4";
  const map = buildMap();
  const bust = buildBust();
  const boxall = buildBoxall();
  const board = buildBoard();
  const grave = buildGrave();
  for (const s of [map.group, bust.group, boxall.group, board.group, grave.group]) s.visible = false;
  root.add(map.group, bust.group, boxall.group, board.group, grave.group);
  return { root, map, bust, boxall, board, grave };
}

export type Ch4Shot = "map" | "bust" | "heartbeat" | "back" | "boxall" | "board" | "boardColdWar" | "grave";

export function applyCh4State(w: Ch4World, shot: Ch4Shot, t: number) {
  w.map.group.visible = shot === "map";
  w.bust.group.visible = shot === "bust" || shot === "heartbeat";
  w.boxall.group.visible = shot === "boxall";
  w.board.group.visible = shot === "board" || shot === "boardColdWar";
  w.grave.group.visible = shot === "grave";

  const pulse = 0.6 + 0.4 * (0.5 - 0.5 * Math.cos((t * Math.PI * 2) / 1.6));
  w.bust.heartLight.intensity = shot === "heartbeat" ? 14 * pulse : 2;
  w.bust.fill.intensity = shot === "heartbeat" ? 6 : 10;
  w.bust.lamp.light.intensity = 34 * (0.98 + 0.02 * Math.sin(t * 8.1));
  w.bust.bust.head.rotation.x = (shot === "heartbeat" ? 0.02 * Math.sin(t * 6) : 0);
  for (const d of [w.map.dust, w.bust.dust, w.boxall.dust, w.board.dust, w.grave.dust]) {
    d.points.rotation.y = t * 0.025;
    d.points.position.y = 1.62 + 0.05 * Math.sin(t * 0.5);
  }

  (w.map.redLine.material as THREE.MeshBasicMaterial).opacity = shot === "map" ? 0.9 : 0;
  w.map.redLine.visible = shot === "map";
  (w.map.redLine.material as THREE.MeshBasicMaterial).color.set(COLORS.redHi);
  (w.map.beachGlow.material as THREE.SpriteMaterial).opacity = shot === "map" ? 0.5 : 0;
  (w.map.houseGlow.material as THREE.SpriteMaterial).opacity = shot === "map" ? 0.5 : 0;

  w.board.silhouette.visible = shot === "boardColdWar";
  (w.board.mapSA.material as THREE.MeshStandardMaterial).opacity = shot === "boardColdWar" ? 0.55 : 0.85;

  w.boxall.lamp.light.intensity = 36 * (0.98 + 0.02 * Math.sin(t * 7.7));
  w.grave.flowers.position.y = 1.55 + 0.02 * Math.sin(t * 1.4);
  w.grave.lamp.light.intensity = 30 * (0.98 + 0.02 * Math.sin(t * 8.5));
}
