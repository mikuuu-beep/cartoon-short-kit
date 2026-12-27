// Chapter 2 world — "Un hombre sin etiquetas": the cold forensic table with the personal effects (train ticket, bus
// ticket, US aluminium comb, chewing gum, matches, swapped cigarette pack), the autopsy / toxicology sheets, the
// brown suitcase at Adelaide station, the open suitcase with clothes and the orange waxed thread, and the tie
// labelled "T. KEANE" (with "KEANE" / "KEAN" variants). Four sets live at x = 0 / 60 / 120 / 180.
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
  docTexture,
  gradientTexture,
  makeCanvasTexture,
  makeDeskLamp,
  makeDust,
  makeInvestigator,
  makeMagnifier,
  std,
  textCardTexture,
  type DeskLamp,
  type Dust,
  type Investigator,
} from "./kit";
import { COLORS } from "./theme";

export const CH2_OFFSETS = { table: 0, station: 60, suitcase: 120, tie: 180 } as const;

export type Ch2World = {
  root: THREE.Group;
  table: {
    group: THREE.Group;
    items: THREE.Group;
    autopsy: THREE.Mesh;
    tox: THREE.Mesh;
    investigator: Investigator;
    lamp: DeskLamp;
    dust: Dust;
  };
  station: { group: THREE.Group; clockHand: THREE.Mesh; lampGlow: THREE.Sprite };
  suitcase: { group: THREE.Group; spool: THREE.Mesh; thread: THREE.Mesh; spoolGlow: THREE.Sprite };
  tie: { group: THREE.Group; label: THREE.Mesh; lamp: DeskLamp; mag: THREE.Group };
};

// ------------------------------------------------------------------------------------------------ textures
function evidenceTagTexture(n: string): THREE.CanvasTexture {
  return makeCanvasTexture(192, 128, (ctx, w, h) => {
    ctx.fillStyle = "#e7dcc4";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(20,18,14,0.55)";
    ctx.lineWidth = 5;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = "#1a1712";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = '700 74px "Courier New", monospace';
    ctx.fillText(n, w / 2, h / 2 + 4);
  });
}

function brickTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(1024, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#1a222e");
    g.addColorStop(1, "#0d131c");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    let s = 7;
    const rnd = () => {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
    const bh = 28;
    const bw = 82;
    for (let r = 0; r * bh < h; r++) {
      for (let x = -(r % 2) * (bw / 2); x < w; x += bw) {
        const v = 22 + rnd() * 20;
        ctx.fillStyle = `rgb(${v + 8},${v + 12},${v + 22})`;
        ctx.fillRect(x + 2, r * bh + 2, bw - 4, bh - 4);
      }
    }
    // two dark arched openings (blind arches of the old station)
    for (const cx of [w * 0.22, w * 0.74]) {
      ctx.fillStyle = "#050910";
      ctx.beginPath();
      ctx.moveTo(cx - 90, h);
      ctx.lineTo(cx - 90, h * 0.42);
      ctx.quadraticCurveTo(cx, h * 0.1, cx + 90, h * 0.42);
      ctx.lineTo(cx + 90, h);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(120,140,170,0.22)";
      ctx.lineWidth = 8;
      ctx.stroke();
    }
    // grime
    for (let i = 0; i < 140; i++) {
      ctx.fillStyle = `rgba(0,0,0,${0.04 + rnd() * 0.07})`;
      ctx.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 5, 20 + rnd() * 90);
    }
  });
}

function clockTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#0c121a";
    ctx.fillRect(0, 0, w, h);
    ctx.beginPath();
    ctx.arc(128, 128, 108, 0, Math.PI * 2);
    ctx.fillStyle = "#e6dcc6";
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = "#232c38";
    ctx.stroke();
    ctx.fillStyle = "#16130f";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = '700 30px "Courier New", monospace';
    for (let i = 1; i <= 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      ctx.fillText(String(i), 128 + Math.cos(a) * 82, 128 + Math.sin(a) * 82);
    }
    // 6:40
    ctx.strokeStyle = "#11100d";
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.lineTo(128 + Math.cos((6.67 / 12) * Math.PI * 2 - Math.PI / 2) * 48, 128 + Math.sin((6.67 / 12) * Math.PI * 2 - Math.PI / 2) * 48);
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.lineTo(128 + Math.cos((40 / 60) * Math.PI * 2 - Math.PI / 2) * 76, 128 + Math.sin((40 / 60) * Math.PI * 2 - Math.PI / 2) * 76);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(128, 128, 8, 0, Math.PI * 2);
    ctx.fill();
  });
}

/** Tie silhouette (knot + tapered blade) with diagonal stripes on a transparent 1024x160 canvas. */
function tieTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(1024, 160, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const path = new Path2D();
    // knot
    ctx.beginPath();
    ctx.moveTo(34, 42);
    ctx.lineTo(140, 50);
    ctx.lineTo(140, 114);
    ctx.lineTo(34, 120);
    ctx.quadraticCurveTo(16, 81, 34, 42);
    ctx.closePath();
    // blade
    ctx.moveTo(140, 60);
    ctx.lineTo(946, 8);
    ctx.lineTo(1012, 82);
    ctx.lineTo(946, 152);
    ctx.lineTo(140, 104);
    ctx.closePath();
    ctx.save();
    ctx.clip();
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#1b2b46");
    g.addColorStop(0.5, "#141f33");
    g.addColorStop(1, "#0e1727");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // diagonal burgundy stripes
    ctx.strokeStyle = "rgba(146,34,40,0.92)";
    ctx.lineWidth = 11;
    for (let i = -h; i < w + h; i += 40) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + h, h);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(196,205,225,0.22)";
    ctx.lineWidth = 2.5;
    for (let i = -h; i < w + h; i += 40) {
      ctx.beginPath();
      ctx.moveTo(i + 11, 0);
      ctx.lineTo(i + 11 + h, h);
      ctx.stroke();
    }
    // knot seam
    ctx.strokeStyle = "rgba(6,10,18,0.8)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(142, 56);
    ctx.lineTo(142, 108);
    ctx.stroke();
    ctx.restore();
    void path;
  });
}

// ------------------------------------------------------------------------------------------------ table set
function buildTable(): Ch2World["table"] {
  const g = new THREE.Group();
  g.name = "ch2-table";

  // steel table
  const steel = std("#4a535e", { metalness: 0.7, roughness: 0.38 });
  const steelDark = std("#2a3038", { metalness: 0.6, roughness: 0.5 });
  addBox(g, 6.6, 0.1, 2.9, steel, [0, 0.96, 0]);
  addBox(g, 6.66, 0.05, 2.96, steelDark, [0, 0.9, 0]);
  for (const x of [-3.0, 3.0]) for (const z of [-1.2, 1.2]) addCyl(g, 0.06, 0.07, 0.88, steelDark, [x, 0.44, z], undefined, 12);
  // drawer front
  addBox(g, 1.0, 0.012, 0.016, basic("#0c1118"), [0, 0.9, 1.481]);
  addBox(g, 0.3, 0.03, 0.03, std("#8f7a45", { metalness: 0.6, roughness: 0.4 }), [0, 0.9, 1.49]);

  // room backdrop: dark wall, pipes, shelves
  addPlane(g, 16, 8, std("#070c15", { roughness: 1 }), [0, 2.6, -3.1]);
  for (const x of [-3.7, -2.6, 2.7, 3.9]) addCyl(g, 0.055, 0.055, 6.2, std("#141c27", { roughness: 0.6, metalness: 0.4 }), [x, 3.0, -2.95], undefined, 10);
  addBox(g, 2.2, 0.08, 0.5, std("#101823", { roughness: 0.85 }), [4.1, 2.2, -2.75]);
  addBox(g, 2.2, 0.08, 0.5, std("#101823", { roughness: 0.85 }), [4.1, 3.1, -2.75]);
  for (let i = 0; i < 5; i++) addBox(g, 0.36, 0.34, 0.36, std(i % 2 ? "#1a2532" : "#222c35", { roughness: 0.9 }), [3.25 + i * 0.42, 2.42, -2.72]);
  for (let i = 0; i < 4; i++) addBox(g, 0.36, 0.3, 0.36, std(i % 2 ? "#222c35" : "#18212c", { roughness: 0.9 }), [3.4 + i * 0.44, 3.32, -2.72]);

  // cold lamp + fills
  const lamp = makeDeskLamp("cold", 42, 12);
  lamp.group.position.set(-1.05, 1.01, -1.02);
  g.add(lamp.group);
  const overhead = new THREE.PointLight("#8fb6ff", 26, 12, 1.6);
  overhead.position.set(1.1, 3.6, 0.6);
  g.add(overhead);
  const warmAccent = new THREE.PointLight("#ffae60", 7, 9, 1.8);
  warmAccent.position.set(-2.7, 2.0, 1.6);
  g.add(warmAccent);
  const hemi = new THREE.HemisphereLight("#2c4568", "#06080d", 0.42);
  g.add(hemi);
  const rim = new THREE.DirectionalLight("#4f7db8", 0.55);
  rim.position.set(4, 3, -3);
  g.add(rim);

  // ---------------- items group
  const items = new THREE.Group();
  items.name = "ch2-items";
  g.add(items);
  const y0 = 1.012;
  const tag = (n: string, x: number, z: number, ry: number) => {
    const t = addSheet(items, 0.2, 0.132, evidenceTagTexture(n), [x, y0 + 0.004, z], "#ffffff", [-Math.PI / 2, 0, ry], { roughness: 0.95 });
    t.renderOrder = 1;
  };

  // 01 train ticket
  addSheet(items, 0.7, 0.3, textCardTexture("BILLETE DE TREN", { w: 640, h: 280, sub: "ADELAIDA · SIN USAR", size: 92, subSize: 40, stamp: "NO USADO", stampColor: COLORS.red }), [-2.12, y0, -0.12], "#ffffff", [-Math.PI / 2, 0, 0.14]);
  tag("01", -2.12, 0.26, 0.06);

  // 02 bus ticket
  addSheet(items, 0.52, 0.25, textCardTexture("BOLETO DE AUTOBÚS", { w: 640, h: 300, sub: "SIN FECHA · SIN NOMBRE", size: 92, subSize: 40, bg: "#dcd2b8" }), [-1.44, y0, 0.18], "#ffffff", [-Math.PI / 2, 0, -0.22]);
  tag("02", -1.44, 0.48, -0.1);

  // 03 aluminium comb (US made)
  const comb = new THREE.Group();
  comb.position.set(-0.78, y0 + 0.006, -0.02);
  comb.rotation.y = 0.32;
  const alu = std("#c7d0da", { metalness: 0.94, roughness: 0.2 });
  addBox(comb, 0.66, 0.022, 0.075, alu, [0, 0.02, -0.085]);
  for (let i = 0; i < 17; i++) {
    const x = -0.315 + i * 0.0395;
    const len = i % 5 === 0 ? 0.16 : 0.185;
    addBox(comb, 0.019, 0.02, len, alu, [x, 0.02, -0.0 + len / 2 - 0.04]);
  }
  addBox(comb, 0.66, 0.012, 0.012, std("#8a929c", { metalness: 0.8, roughness: 0.35 }), [0, 0.032, -0.085]);
  items.add(comb);
  addBlobShadow(items, 0.9, 0.5, [-0.78, y0 + 0.001, 0.0], 0.4, 0.32);
  tag("03", -0.78, 0.36, 0.12);

  // 04 chewing gum: wrapped sticks + one flat piece
  const gumMat = std("#d9cdb3", { roughness: 0.9 });
  const gum = new THREE.Group();
  gum.position.set(-0.22, y0 + 0.006, 0.26);
  gum.rotation.y = -0.34;
  addBox(gum, 0.32, 0.06, 0.115, gumMat, [0, 0.03, 0]);
  addBox(gum, 0.03, 0.025, 0.09, std("#b9ad95", { roughness: 0.95 }), [-0.17, 0.03, 0]);
  addBox(gum, 0.03, 0.025, 0.09, std("#b9ad95", { roughness: 0.95 }), [0.17, 0.03, 0]);
  addBox(gum, 0.07, 0.064, 0.12, std("#8f2f2a", { roughness: 0.85 }), [0, 0.03, 0]);
  addBox(gum, 0.24, 0.02, 0.085, std("#cdbfae", { roughness: 0.85 }), [0.06, 0.01, 0.16], [0, 0.4, 0]);
  items.add(gum);
  tag("04", -0.2, 0.56, -0.16);

  // 05 matches: box + loose sticks
  const mbox = new THREE.Group();
  mbox.position.set(0.36, y0 + 0.006, -0.06);
  mbox.rotation.y = 0.26;
  addBox(mbox, 0.38, 0.08, 0.245, std("#6d5a3c", { roughness: 0.88 }), [0, 0.04, 0]);
  const mLabel = addPlane(mbox, 0.36, 0.225, new THREE.MeshStandardMaterial({ map: textCardTexture("FÓSFOROS", { w: 512, h: 320, sub: "PALOS DE FÓSFORO", bg: "#7e2d22", fg: "#f1e5cc", subColor: "#e6c79b", size: 120, subSize: 44 }), roughness: 0.85 }), [0, 0.0815, 0], [-Math.PI / 2, 0, 0]);
  mLabel.renderOrder = 1;
  addBox(mbox, 0.2, 0.05, 0.012, std("#2c231a", { roughness: 1 }), [0.06, 0.04, 0.124]);
  for (let i = 0; i < 5; i++) {
    const st = new THREE.Group();
    addBox(st, 0.2, 0.013, 0.013, std("#d7c9a4", { roughness: 0.95 }), [0, 0.012, 0]);
    addSphere(st, 0.02, std("#a3271f", { roughness: 0.7, emissive: "#5a0f10", emissiveIntensity: 0.4 }), [0.105, 0.014, 0], [1.2, 0.8, 0.9], 8);
    st.position.set(0.32 + (i % 3) * 0.1, y0 + 0.012, 0.26 + i * 0.075);
    st.rotation.y = -0.5 + i * 0.36;
    items.add(st);
  }
  items.add(mbox);
  tag("05", 0.36, 0.48, 0.08);

  // 06 cigarette packet (swapped tobacco)
  const pack = new THREE.Group();
  pack.position.set(0.92, y0 + 0.006, 0.2);
  pack.rotation.y = -0.3;
  addBox(pack, 0.3, 0.11, 0.42, std("#d9cfba", { roughness: 0.85 }), [0, 0.055, 0]);
  const pLabel = addPlane(pack, 0.29, 0.4, new THREE.MeshStandardMaterial({ map: textCardTexture("CIGARRILLOS", { w: 512, h: 680, sub: "TABACO DE OTRA MARCA", size: 96, subSize: 44, stamp: "CAMBIADO", stampColor: COLORS.red }), roughness: 0.85 }), [0, 0.1115, 0], [-Math.PI / 2, 0, 0]);
  pLabel.renderOrder = 1;
  addBox(pack, 0.3, 0.014, 0.11, std("#b8ad95", { roughness: 0.85 }), [0, 0.116, -0.16]);
  // two cigarettes poking out
  for (let i = 0; i < 2; i++) {
    const c = new THREE.Group();
    addCyl(c, 0.018, 0.018, 0.15, std("#efe7d6", { roughness: 0.9 }), [0, 0, 0], undefined, 10);
    addCyl(c, 0.0185, 0.0185, 0.05, std("#c58c4d", { roughness: 0.85 }), [0, 0.06, 0], undefined, 10);
    c.position.set(0.02 + i * 0.07, 0.1, -0.27);
    c.rotation.x = 1.15;
    c.rotation.z = 0.15 - i * 0.3;
    pack.add(c);
  }
  items.add(pack);
  tag("06", 0.95, 0.58, -0.12);

  // ---------------- autopsy / toxicology sheets
  const autopsy = addSheet(
    g,
    1.08,
    1.46,
    docTexture({
      header: "INFORME DE AUTOPSIA",
      meta: "N.º 1548 / 1948 · HOMBRE DESCONOCIDO",
      lines: ["Órganos: congestionados", "Estómago: presencia de sangre", "Muerte: NO natural", "Causa: indeterminada", "Sospecha: ¿veneno?"],
      stamp: "NO NATURAL",
      stampColor: COLORS.red,
      highlight: { line: 4, text: "Sospecha: ¿veneno?", color: COLORS.red },
      footer: "Patólogo: Dr. J. M. Dwyer",
      accent: COLORS.red,
    }),
    [-0.72, y0, 0.14],
    "#ffffff",
    [-Math.PI / 2, 0, 0.05],
    { roughness: 0.95 }
  );
  autopsy.visible = false;
  autopsy.renderOrder = 1;

  const tox = addSheet(
    g,
    1.08,
    1.46,
    docTexture({
      header: "ANÁLISIS TOXICOLÓGICO",
      meta: "MUESTRAS: SANGRE · VÍSCERAS · ORINA",
      lines: ["Alcohol etílico ....... negativo", "Barbitúricos .......... negativo", "Alcaloides ............ negativo", "Metales pesados ....... negativo", "Todas las pruebas ..... negativo"],
      stamp: "SIN RESULTADOS",
      stampColor: "#1d4d2a",
      highlight: { line: 4, text: "Todas las pruebas ..... negativo", color: "#1d4d2a" },
      footer: "Laboratorio de Química Forense · Adelaida",
      accent: "#1d4d2a",
    }),
    [0.86, y0, 0.16],
    "#ffffff",
    [-Math.PI / 2, 0, -0.07],
    { roughness: 0.95 }
  );
  tox.visible = false;
  tox.renderOrder = 1;

  // investigator behind the table (looking down at the evidence)
  const inv = makeInvestigator({ magnifier: true });
  inv.group.position.set(0.18, 0, -1.86);
  inv.group.rotation.y = 0.0;
  inv.head.rotation.x = 0.34;
  inv.head.rotation.y = -0.06;
  g.add(inv.group);

  // floating dust under the cold lamp
  const dust = makeDust(70, [4.6, 2.2, 2.6], "#bcd6ff", 0.02, 21);
  dust.points.position.set(-0.1, 1.8, 0.1);
  g.add(dust.points);

  return { group: g, items, autopsy, tox, investigator: inv, lamp, dust };
}

// ------------------------------------------------------------------------------------------------ station set
function buildStation(): Ch2World["station"] {
  const g = new THREE.Group();
  g.name = "ch2-station";
  g.position.x = CH2_OFFSETS.station;

  // platform
  addBox(g, 18, 0.24, 10, std("#222a34", { roughness: 0.92 }), [0, -0.12, 1.2]);
  addBox(g, 18, 0.02, 0.16, basic("#c9a23a", { transparent: true, opacity: 0.55 }), [0, 0.015, 3.4]);
  addBox(g, 18, 0.014, 0.1, basic("#c9a23a", { transparent: true, opacity: 0.4 }), [0, 0.012, 3.1]);
  // brick back wall + awning + columns
  addPlane(g, 18, 7.2, new THREE.MeshStandardMaterial({ map: brickTexture(), roughness: 0.95 }), [0, 3.6, -4.2]);
  addBox(g, 18, 0.22, 5.6, std("#0f1722", { roughness: 0.9 }), [0, 4.9, -1.7], [0.05, 0, 0]);
  addBox(g, 18, 0.3, 0.28, std("#16202c", { roughness: 0.85 }), [0, 4.36, 0.95]);
  // columns flank the bench (kept off the sight-line to the suitcase)
  for (const x of [-4.9, -1.75, 2.45, 5.3]) {
    addCyl(g, 0.1, 0.13, 4.4, std("#131b26", { roughness: 0.7, metalness: 0.3 }), [x, 2.2, 0.85], undefined, 12);
    addBox(g, 0.3, 0.14, 0.3, std("#1b2531", { roughness: 0.7 }), [x, 0.07, 0.85]);
    // brackets
    addBox(g, 0.08, 0.5, 0.08, std("#131b26", { roughness: 0.7 }), [x + 0.24, 4.16, 0.72], [0.5, 0, 0.7]);
  }

  // station sign (enamel plate), right of the clock, clear of the header chrome
  const sign = addPlane(
    g,
    2.9,
    0.82,
    new THREE.MeshStandardMaterial({
      map: textCardTexture("ADELAIDA", { w: 900, h: 260, bg: "#0d2a24", fg: "#efe6cf", sub: "FERROCARRILES · ANDÉN 3", subColor: "#d8b775", size: 150, subSize: 40, border: "#d8b775", paperNoise: false }),
      roughness: 0.6,
      metalness: 0.1,
      emissive: "#1a2a22",
      emissiveIntensity: 0.35,
    }),
    [1.05, 3.02, -4.12]
  );
  sign.renderOrder = 1;

  // clock on a hanging bracket
  addBox(g, 0.08, 1.1, 0.08, std("#131b26", { roughness: 0.7 }), [-2.25, 3.8, -4.05]);
  addCyl(g, 0.42, 0.42, 0.12, std("#1a222d", { roughness: 0.6, metalness: 0.4 }), [-2.25, 3.1, -4.02], [Math.PI / 2, 0, 0], 28);
  const clockFace = new THREE.Mesh(new THREE.CircleGeometry(0.37, 32), new THREE.MeshStandardMaterial({ map: clockTexture(), roughness: 0.7, emissive: "#5a5540", emissiveIntensity: 0.5 }));
  clockFace.position.set(-2.25, 3.1, -3.95);
  g.add(clockFace);

  // bench + brown suitcase
  const wood = std("#4a3524", { roughness: 0.72 });
  const iron = std("#121821", { roughness: 0.6, metalness: 0.5 });
  const bench = new THREE.Group();
  bench.position.set(-0.35, 0, -2.05);
  for (let i = 0; i < 4; i++) addBox(bench, 2.7, 0.06, 0.15, wood, [0, 0.54, -0.24 + i * 0.19]);
  for (let i = 0; i < 3; i++) addBox(bench, 2.7, 0.15, 0.055, wood, [0, 0.76 + i * 0.18, -0.38 - i * 0.045], [-0.2, 0, 0]);
  for (const x of [-1.05, 1.05]) {
    addBox(bench, 0.08, 0.62, 0.56, iron, [x, 0.31, -0.02]);
    addBox(bench, 0.08, 0.66, 0.07, iron, [x, 0.86, -0.44], [-0.2, 0, 0]);
    addBox(bench, 0.08, 0.56, 0.06, iron, [x, 0.8, 0.24], [0.24, 0, 0]);
    addSphere(bench, 0.07, iron, [x, 1.22, -0.5], undefined, 10);
  }
  g.add(bench);

  const leather = std("#5a3a22", { roughness: 0.72 });
  const leatherDark = std("#3d2616", { roughness: 0.75 });
  const brass = std("#b08d4f", { metalness: 0.8, roughness: 0.3 });
  const sc = new THREE.Group();
  sc.position.set(-0.6, 0.57, -1.86);
  sc.rotation.y = 0.24;
  addBox(sc, 0.96, 0.6, 0.3, leather, [0, 0.3, 0]);
  addBox(sc, 0.98, 0.62, 0.045, leatherDark, [-0.36, 0.3, 0]);
  addBox(sc, 0.98, 0.62, 0.045, leatherDark, [0.36, 0.3, 0]);
  for (const x of [-0.36, 0.36]) {
    addBox(sc, 0.07, 0.05, 0.32, leatherDark, [x, 0.62, 0]);
    addBox(sc, 0.11, 0.075, 0.03, brass, [x, 0.5, 0.155]);
  }
  addBox(sc, 0.24, 0.055, 0.05, leatherDark, [0, 0.64, 0.0]);
  addBox(sc, 0.24, 0.055, 0.05, leatherDark, [0, 0.69, -0.03], [0.3, 0, 0]);
  // luggage tag hanging from the handle
  const ltag = addPlane(sc, 0.24, 0.13, new THREE.MeshStandardMaterial({ map: textCardTexture("SIN RETIRAR", { w: 420, h: 220, bg: "#e6d8b8", fg: "#25201a", sub: "DEPÓSITO DE EQUIPAJE", size: 62, subSize: 30 }), roughness: 0.9 }), [0.2, 0.58, 0.17], [-0.2, 0.15, -0.25]);
  ltag.renderOrder = 1;
  g.add(sc);
  addBlobShadow(g, 1.7, 1.0, [-0.6, 0.005, -1.8], 0.6, 0.1);

  // lights: warm platform lamp + cold moonlight + soft fill on the bench
  const lampPost = new THREE.PointLight("#ffb264", 46, 16, 1.7);
  lampPost.position.set(0.75, 3.45, -1.2);
  g.add(lampPost);
  const lampShade = addGlow(g, "#ffbe7a", 2.8, [0.75, 3.62, -1.2], 0.85);
  addCyl(g, 0.02, 0.02, 0.8, std("#10161f"), [0.75, 4.3, -1.2], undefined, 8);
  addCyl(g, 0.2, 0.38, 0.26, std("#1c2530", { roughness: 0.5, metalness: 0.4, side: THREE.DoubleSide }), [0.75, 3.88, -1.2], undefined, 18);
  // visible bulb inside the shade
  addSphere(g, 0.075, basic("#ffd08a"), [0.75, 3.74, -1.2], undefined, 10);
  const moon = new THREE.DirectionalLight("#5c86c2", 1.15);
  moon.position.set(-5, 6, 4);
  g.add(moon);
  const hemi = new THREE.HemisphereLight("#34547c", "#070b12", 0.75);
  g.add(hemi);
  const fill = new THREE.PointLight("#ffc27d", 26, 9, 1.7);
  fill.position.set(-0.9, 1.9, 0.5);
  g.add(fill);
  const rim = new THREE.PointLight("#7c9ed8", 12, 10, 1.8);
  rim.position.set(-3.2, 2.6, 1.2);
  g.add(rim);

  return { group: g, clockHand: clockFace, lampGlow: lampShade };
}

// ------------------------------------------------------------------------------------------------ open suitcase set
function buildSuitcase(): Ch2World["suitcase"] {
  const g = new THREE.Group();
  g.name = "ch2-suitcase";
  g.position.x = CH2_OFFSETS.suitcase;

  // trestle table + dark room
  const wood = std("#2b1e14", { roughness: 0.8 });
  addBox(g, 4.4, 0.12, 2.4, wood, [0, 0.82, 0.1]);
  for (const x of [-1.9, 1.9]) for (const z of [-0.85, 1.05]) addBox(g, 0.14, 0.8, 0.14, std("#1a110b", { roughness: 0.85 }), [x, 0.41, z]);
  addPlane(g, 10, 6, std("#070c14", { roughness: 1 }), [0, 2.4, -1.9]);
  for (let i = -2; i <= 2; i++) addBox(g, 1.2, 2.2, 0.08, std("#0d1620", { roughness: 0.9 }), [i * 1.5, 2.0, -1.82]);
  for (let i = -2; i <= 2; i++) addBox(g, 0.28, 0.05, 0.05, std("#8f7a45", { metalness: 0.6, roughness: 0.4 }), [i * 1.5, 1.9, -1.77]);

  // open brown suitcase
  const leather = std("#5b3b23", { roughness: 0.72 });
  const leatherDark = std("#3b2515", { roughness: 0.78 });
  const lining = std("#151b24", { roughness: 0.95 });
  const cs = new THREE.Group();
  cs.position.set(0.0, 0.88, 0.18);
  cs.rotation.y = 0.26;
  // base shell
  addBox(cs, 1.16, 0.26, 0.74, leather, [0, 0.13, 0]);
  addBox(cs, 1.1, 0.03, 0.68, lining, [0, 0.245, 0]);
  // rim
  for (const z of [-0.37, 0.37]) addBox(cs, 1.18, 0.05, 0.04, leatherDark, [0, 0.27, z]);
  for (const x of [-0.58, 0.58]) addBox(cs, 0.04, 0.05, 0.76, leatherDark, [x, 0.27, 0]);
  // lid, hinged at the back, leaning open
  const lid = new THREE.Group();
  lid.position.set(0, 0.27, -0.37);
  lid.rotation.x = -0.98;
  addBox(lid, 1.16, 0.1, 0.74, leather, [0, 0.05, -0.37]);
  addBox(lid, 1.1, 0.02, 0.68, lining, [0, -0.008, -0.37]);
  addBox(lid, 0.8, 0.03, 0.1, leatherDark, [0, 0.1, -0.62]);
  cs.add(lid);

  const yIn = 0.268;
  // folded clothes (unlabelled)
  addBox(cs, 0.44, 0.05, 0.3, std("#6a7686", { roughness: 0.95 }), [-0.3, yIn + 0.025, -0.15], [0, 0.05, 0]);
  addBox(cs, 0.42, 0.045, 0.28, std("#a79c88", { roughness: 0.95 }), [-0.3, yIn + 0.07, -0.16], [0, -0.04, 0]);
  addBox(cs, 0.4, 0.05, 0.26, std("#4a5560", { roughness: 0.95 }), [-0.28, yIn + 0.115, -0.14], [0, 0.08, 0]);
  // slippers (pale)
  for (const dx of [-0.04, 0.2]) addSphere(cs, 0.1, std("#cfc3ad", { roughness: 0.95 }), [dx, yIn + 0.035, -0.2], [0.95, 0.4, 2.0], 14);
  // scissors (folded, flat)
  const met = std("#b9c2cc", { metalness: 0.9, roughness: 0.25 });
  const sci = new THREE.Group();
  sci.position.set(-0.32, yIn + 0.012, 0.14);
  sci.rotation.y = -0.3;
  addBox(sci, 0.34, 0.012, 0.028, met, [0.05, 0.015, 0.03], [0, 0.16, 0]);
  addBox(sci, 0.34, 0.012, 0.028, met, [0.05, 0.015, -0.03], [0, -0.16, 0]);
  const ringMat = std("#1a1f27", { roughness: 0.6 });
  for (const dz of [-0.045, 0.045]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.014, 8, 18), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(-0.16, 0.015, dz);
    sci.add(ring);
  }
  cs.add(sci);
  // shortened knife, tucked along the side (small, non-descriptive)
  addBox(cs, 0.28, 0.02, 0.035, std("#6a6f76", { metalness: 0.6, roughness: 0.4 }), [0.38, yIn + 0.012, -0.24], [0, 0.35, 0]);
  addBox(cs, 0.12, 0.035, 0.045, std("#241811", { roughness: 0.7 }), [0.57, yIn + 0.014, -0.31], [0, 0.35, 0]);

  // orange waxed thread: spool + thread trailing over the rim
  const threadMat = new THREE.MeshStandardMaterial({ color: "#ff7f22", roughness: 0.55, metalness: 0.0, emissive: "#ff5a00", emissiveIntensity: 0.55 });
  const spool = addCyl(cs, 0.068, 0.068, 0.15, threadMat, [0.36, yIn + 0.075, 0.12], [0, 0, 0.1], 20);
  addCyl(cs, 0.09, 0.09, 0.02, std("#2a1c12", { roughness: 0.8 }), [0.36, yIn + 0.012, 0.12], undefined, 20);
  addCyl(cs, 0.09, 0.09, 0.02, std("#2a1c12", { roughness: 0.8 }), [0.43, yIn + 0.14, 0.12], [0, 0, 0.1], 20);
  const spoolGlow = addGlow(cs, "#ff8a2e", 0.85, [0.37, yIn + 0.1, 0.14], 0.5);
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.42, yIn + 0.1, 0.16),
    new THREE.Vector3(0.54, yIn + 0.06, 0.34),
    new THREE.Vector3(0.66, 0.3, 0.48),
    new THREE.Vector3(0.86, 0.2, 0.6),
    new THREE.Vector3(1.08, 0.02, 0.82),
    new THREE.Vector3(1.35, 0.012, 0.7),
    new THREE.Vector3(1.55, 0.012, 0.9),
  ]);
  const thread = new THREE.Mesh(new THREE.TubeGeometry(curve, 44, 0.012, 6, false), threadMat);
  cs.add(thread);
  g.add(cs);
  addBlobShadow(g, 2.0, 1.5, [0.05, 0.765, 0.25], 0.5, 0.2);

  // warm key light + cool fill
  const lamp = makeDeskLamp("amber", 30, 9);
  lamp.group.position.set(-1.45, 0.89, -0.55);
  g.add(lamp.group);
  const cool = new THREE.PointLight("#6d94d6", 10, 9, 1.8);
  cool.position.set(1.9, 2.4, 1.1);
  g.add(cool);
  const hemi = new THREE.HemisphereLight("#324d70", "#080b10", 0.38);
  g.add(hemi);
  return { group: g, spool, thread, spoolGlow };
}

// ------------------------------------------------------------------------------------------------ tie set
function buildTie(): Ch2World["tie"] {
  const g = new THREE.Group();
  g.name = "ch2-tie";
  g.position.x = CH2_OFFSETS.tie;

  // dark desk
  const desk = std("#1d150e", { roughness: 0.55 });
  addBox(g, 5.6, 0.12, 2.9, desk, [0, 0.9, 0.1]);
  addBox(g, 5.4, 0.8, 0.14, std("#130d09", { roughness: 0.8 }), [0, 0.48, 1.52]);
  addPlane(g, 10, 6, std("#070b12", { roughness: 1 }), [0, 2.3, -1.9]);
  addBox(g, 3.4, 2.0, 0.1, std("#0c141e", { roughness: 0.92 }), [0, 2.0, -1.8]);
  for (let i = 0; i < 3; i++) addBox(g, 0.05, 1.9, 0.03, std("#182231", { roughness: 0.9 }), [-1.1 + i * 1.1, 2.0, -1.73]);

  // the tie: one textured ribbon (knot + tapered striped blade) with alpha cut-out, lying across the desk
  const tex = tieTexture();
  const tieMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0.05, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide });
  addBlobShadow(g, 3.9, 0.82, [0.3, 0.962, 0.26], 0.5, 0.02);
  const tie = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.6), tieMat);
  tie.position.set(0.3, 0.97, 0.26);
  tie.rotation.set(-Math.PI / 2, 0, 0.055);
  tie.renderOrder = 1;
  g.add(tie);

  // label strips: T. KEANE (main) / KEANE / KEAN
  const y0 = 0.966;
  const label = addSheet(g, 0.58, 0.195, textCardTexture("T. KEANE", { w: 560, h: 190, bg: "#ece3cd", fg: "#17130f", size: 106, stamp: "CORBATA", stampColor: COLORS.red, paperNoise: true }), [0.96, y0, 0.72], "#ffffff", [-Math.PI / 2, 0, -0.05], { roughness: 0.92 });
  label.renderOrder = 2;
  const l2 = addSheet(g, 0.36, 0.14, textCardTexture("KEANE", { w: 460, h: 180, bg: "#ded3ba", fg: "#1b1611", size: 104 }), [0.06, y0, 0.68], "#ffffff", [-Math.PI / 2, 0, -0.1], { roughness: 0.92 });
  l2.renderOrder = 2;
  const l3 = addSheet(g, 0.36, 0.14, textCardTexture("KEAN", { w: 460, h: 180, bg: "#d7cbb0", fg: "#1b1611", size: 104 }), [1.62, y0, 0.66], "#ffffff", [-Math.PI / 2, 0, 0.1], { roughness: 0.92 });
  l3.renderOrder = 2;

  // magnifier resting over the tie, left of the labels
  const mag = makeMagnifier(1.3);
  mag.position.set(-0.42, 1.02, 0.36);
  mag.rotation.set(-Math.PI / 2 + 0.05, 0.0, 0.95);
  g.add(mag);
  addGlow(g, "#ffc27a", 1.0, [-0.32, 1.04, 0.4], 0.25);

  const lamp = makeDeskLamp("amber", 30, 9);
  lamp.group.position.set(-1.65, 0.96, -0.7);
  g.add(lamp.group);
  const cool = new THREE.PointLight("#5d84c6", 9, 9, 1.8);
  cool.position.set(2.0, 2.3, -0.6);
  g.add(cool);
  const hemi = new THREE.HemisphereLight("#33507a", "#080a0f", 0.36);
  g.add(hemi);
  const dust = makeDust(46, [3.6, 1.8, 2.2], "#ffd8a2", 0.02, 33);
  dust.points.position.set(0.4, 1.7, 0.2);
  g.add(dust.points);

  return { group: g, label, lamp, mag };
}

export function buildCh2World(): Ch2World {
  const root = new THREE.Group();
  root.name = "somerton-ch2";
  const table = buildTable();
  const station = buildStation();
  const suitcase = buildSuitcase();
  const tie = buildTie();
  station.group.visible = false;
  suitcase.group.visible = false;
  tie.group.visible = false;
  root.add(table.group, station.group, suitcase.group, tie.group);
  return { root, table, station, suitcase, tie };
}

export type Ch2Shot = "tableWide" | "tableTruck" | "tableDetail" | "report" | "tableEmpty" | "autopsy" | "tox" | "station" | "caseDetail" | "caseZoom" | "tie" | "records" | "investigator";

const GRADIENT_VIGNETTE = gradientTexture([
  [0, "rgba(0,0,0,0)"],
  [1, "rgba(0,0,0,0.35)"],
]);

export function applyCh2State(w: Ch2World, shot: Ch2Shot, t: number) {
  const isTable = shot === "tableWide" || shot === "tableTruck" || shot === "tableDetail" || shot === "report" || shot === "tableEmpty" || shot === "autopsy" || shot === "tox" || shot === "investigator";
  w.table.group.visible = isTable;
  w.station.group.visible = shot === "station";
  w.suitcase.group.visible = shot === "caseDetail" || shot === "caseZoom";
  w.tie.group.visible = shot === "tie" || shot === "records";

  const showAutopsy = shot === "autopsy" || shot === "report";
  const showTox = shot === "tox";
  w.table.autopsy.visible = showAutopsy;
  w.table.tox.visible = showTox;
  w.table.items.visible = !(showAutopsy || showTox);
  w.table.investigator.group.visible = shot === "tableWide" || shot === "tableTruck" || shot === "investigator";
  w.table.investigator.head.rotation.x = shot === "investigator" ? 0.44 + 0.03 * Math.sin(t * 0.7) : 0.34;
  w.table.investigator.head.rotation.y = shot === "investigator" ? -0.1 : -0.06;
  w.table.investigator.magnifier.rotation.z = 0.32 + 0.05 * Math.sin(t * 0.9);

  // lamp flicker (very subtle, fluorescent cold)
  w.table.lamp.light.intensity = 42 * (0.97 + 0.03 * Math.sin(t * 11.3));
  w.table.dust.points.rotation.y = t * 0.025;
  w.table.dust.points.position.y = 1.8 + 0.05 * Math.sin(t * 0.5);
  w.tie.lamp.light.intensity = 30 * (0.98 + 0.02 * Math.sin(t * 8.1));
  w.station.lampGlow.material.opacity = 0.82 + 0.05 * Math.sin(t * 1.7);
  const pulse = 0.5 + 0.5 * Math.sin(t * 3.4);
  (w.suitcase.spool.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.42 + 0.22 * pulse;
  w.suitcase.spoolGlow.material.opacity = 0.36 + 0.22 * pulse;
}

// referenced to keep the shared texture helper tree-shaken-friendly (used for paper texture depth)
export const CH2_PAPER_VIGNETTE = GRADIENT_VIGNETTE;
export const CH2_MARKER_RED = COLORS.redHi;
