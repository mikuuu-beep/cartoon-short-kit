// Chapter 5 world — "El giro del ADN": archive shelves, the plaster bust with hairs trapped in the plaster, a dark
// DNA/helix forensic interface, and a lone silhouette by a window. Sets live at x = 0 / 60 / 120 / 180.
import * as THREE from "three";
import {
  addBlobShadow,
  addBox,
  addCyl,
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

export const CH5_OFFSETS = { archive: 0, bust: 60, dna: 120, window: 180 } as const;

export type Ch5World = {
  root: THREE.Group;
  archive: {
    group: THREE.Group;
    shelves: THREE.Group;
    file: THREE.Group;
    lamp: DeskLamp;
    dust: Dust;
  };
  bust: {
    group: THREE.Group;
    bust: PlasterBust;
    hairs: THREE.Group;
    lamp: DeskLamp;
    dust: Dust;
  };
  dna: {
    group: THREE.Group;
    helix: THREE.Group;
    nodes: THREE.Group;
    strands: THREE.Group;
    lamp: DeskLamp;
    dust: Dust;
  };
  window: {
    group: THREE.Group;
    sill: THREE.Group;
    silhouette: THREE.Group;
    lamp: DeskLamp;
    dust: Dust;
  };
};

function fileTabTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(420, 220, (ctx, w, h) => {
    ctx.fillStyle = "#e8ddc4";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#2a2118";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = '700 26px "Courier New", monospace';
    ctx.fillText("CASO SOMERTON", w / 2, h / 2 - 8);
    ctx.font = '700 16px "Courier New", monospace';
    ctx.fillText("EXPEDIENTE · 1948", w / 2, h / 2 + 26);
    ctx.strokeStyle = "rgba(42,33,24,0.7)";
    ctx.lineWidth = 3;
    ctx.strokeRect(14, 14, w - 28, h - 28);
  });
}

// ------------------------------------------------------------------------------------------------ archive shelves
function buildArchive(): Ch5World["archive"] {
  const g = new THREE.Group();
  g.name = "ch5-archive";
  g.position.x = CH5_OFFSETS.archive;

  const shelves = new THREE.Group();
  shelves.position.set(0, 0.9, -0.2);
  for (let r = 0; r < 4; r++) {
    const y = -0.55 + r * 0.95;
    addBox(shelves, 5.6, 0.06, 0.4, std("#1a1e26", { roughness: 0.8 }), [0, y, 0]);
    addBox(shelves, 5.8, 0.9, 0.05, std("#12161f", { roughness: 0.9 }), [0, y + 0.42, 0.37]);
  }
  for (let i = 0; i < 12; i++) {
    const x = -2.5 + i * 0.45;
    const hgt = 0.5 + ((i * 3) % 4) * 0.18;
    addBox(shelves, 0.09, hgt, 0.26, std(["#2a1911", "#1f2c3f", "#2b3326", "#3b2c1b"][i % 4], { roughness: 0.85 }), [x, 0.42 + hgt / 2, 0.05]);
  }
  g.add(shelves);

  // a single file folder pulled out, lying open on the desk
  const file = new THREE.Group();
  file.position.set(0.6, 0.975, 0.2);
  file.rotation.y = 0.12;
  addBox(file, 1.4, 0.05, 1.0, std("#2a1911", { roughness: 0.6 }), [0, 0.025, 0]);
  addBox(file, 1.32, 0.85, 0.03, std("#8a6d3b", { roughness: 0.9 }), [0, 0.025, 0.485]);
  const tab = addPlane(file, 1.1, 0.82, new THREE.MeshStandardMaterial({ map: fileTabTexture(), roughness: 0.9 }), [0, 0.044, 0.006]);
  tab.renderOrder = 1;
  addBox(file, 1.3, 0.015, 0.9, std("#f2e7cf", { roughness: 0.9 }), [0, 0.032, 0.04]);
  g.add(file);
  addBlobShadow(g, 5.8, 3.2, [0, 0.005, 0.3], 0.5, 0.05);

  const lamp = makeDeskLamp("amber", 36, 10);
  lamp.group.position.set(-1.55, 0.96, -0.9);
  g.add(lamp.group);
  const cool = new THREE.PointLight("#5c84c6", 7, 9, 1.8);
  cool.position.set(2.2, 2.3, -0.4);
  g.add(cool);
  const hemi = new THREE.HemisphereLight("#33507a", "#080a0f", 0.36);
  g.add(hemi);
  const dust = makeDust(56, [4.8, 2.2, 1.8], "#eec8a0", 0.02, 151);
  dust.points.position.set(0, 1.7, 0.2);
  g.add(dust.points);

  return { group: g, shelves, file, lamp, dust };
}

// ------------------------------------------------------------------------------------------------ bust with hairs
function buildBustHairs(): Ch5World["bust"] {
  const g = new THREE.Group();
  g.name = "ch5-bust";
  g.position.x = CH5_OFFSETS.bust;

  addBox(g, 2.2, 0.9, 1.2, std("#101218", { roughness: 0.9 }), [0, 0.45, -0.1]);
  addBox(g, 2.0, 0.05, 1.05, std("#2a1911", { roughness: 0.85 }), [0, 0.92, -0.04]);
  const bust = makePlasterBust(1.05);
  bust.group.position.set(0, 0.96, -0.08);
  g.add(bust.group);
  addBlobShadow(g, 2.6, 1.5, [0, 0.005, -0.08], 0.55, 0.06);

  // hairs trapped in the plaster: fine dark fibers around the head / temples
  const hairs = new THREE.Group();
  const hairMat = std("#14120e", { roughness: 0.9 });
  const hairLocs = [
    [-0.22, 1.08, 0.18], [0.22, 1.08, 0.18], [-0.18, 1.22, 0.22], [0.18, 1.22, 0.22],
    [-0.12, 1.14, 0.26], [0.12, 1.14, 0.26], [-0.26, 1.0, 0.14], [0.26, 1.0, 0.14],
  ];
  for (const [x, y, z] of hairLocs) {
    const len = 0.14 + Math.random() * 0.12;
    const h = addCyl(hairs, 0.005, 0.003, len, hairMat, [x, y, z], [(Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 1.2, 0], 6);
    h.renderOrder = 2;
    addGlow(hairs, "#5d4a3a", 0.14, [x, y, z], 0.35);
  }
  g.add(hairs);

  const lamp = makeDeskLamp("amber", 34, 9);
  lamp.group.position.set(-1.45, 0.96, -0.75);
  g.add(lamp.group);
  const fill = new THREE.PointLight("#ffcf99", 10, 9, 1.8);
  fill.position.set(1.6, 1.9, 0.4);
  g.add(fill);
  const hemi = new THREE.HemisphereLight("#2f3d52", "#070a0f", 0.34);
  g.add(hemi);
  const dust = makeDust(48, [3.2, 1.7, 1.9], "#eec8a0", 0.022, 161);
  dust.points.position.set(0, 1.5, 0.1);
  g.add(dust.points);

  return { group: g, bust, hairs, lamp, dust };
}

// ------------------------------------------------------------------------------------------------ DNA / helix interface
function buildDna(): Ch5World["dna"] {
  const g = new THREE.Group();
  g.name = "ch5-dna";
  g.position.x = CH5_OFFSETS.dna;

  addBox(g, 5.4, 0.12, 3.0, std("#0c0f18", { roughness: 0.7 }), [0, 0.9, 0.2]);
  addPlane(g, 12, 6, std("#06080e", { roughness: 1 }), [0, 2.4, -2.0]);

  const helix = new THREE.Group();
  helix.position.set(0.5, 0.98, 0.1);
  const strandMat = new THREE.MeshStandardMaterial({ color: COLORS.uv, emissive: COLORS.uvDeep, emissiveIntensity: 0.35, roughness: 0.6 });
  const nodeMat = basic("#9a8cff", { fog: false });
  for (let turn = 0; turn < 6; turn++) {
    const a = turn * (Math.PI * 2 / 3);
    for (const side of [-1, 1]) {
      const x = Math.cos(a) * 0.55 * side;
      const z = Math.sin(a) * 0.45 * side;
      const y = 0.32 * turn - 0.9;
      addCyl(helix, 0.018, 0.018, 0.028, strandMat, [x, y, z]);
    }
    // rungs between the two strands
    const x1 = Math.cos(a) * 0.55;
    const z1 = Math.sin(a) * 0.45;
    const x2 = -x1;
    const z2 = -z1;
    const y = 0.32 * turn - 0.9;
    addCyl(helix, 0.012, 0.012, Math.hypot(x1 - x2, z1 - z2), strandMat, [(x1 + x2) / 2, y, (z1 + z2) / 2], [0, 0, Math.atan2(z2 - z1, x2 - x1)]);
    const n1 = addSphere(helix, 0.06, nodeMat, [x1, y, z1], undefined, 10);
    const n2 = addSphere(helix, 0.06, nodeMat, [x2, y, z2], undefined, 10);
    n1.renderOrder = 2;
    n2.renderOrder = 2;
  }
  g.add(helix);

  const nodes = new THREE.Group();
  nodes.position.set(0.5, 0.98, 0.1);
  // data nodes floating around the helix
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 4;
    const r = 1.1 + 0.35 * Math.sin(i);
    addSphere(nodes, 0.045, basic("#d6cdff", { fog: false }), [Math.cos(a) * r, 0.4 * i - 1.0, Math.sin(a) * r], undefined, 10);
    addGlow(nodes, COLORS.uvHi, 0.45, [Math.cos(a) * r, 0.4 * i - 1.0, Math.sin(a) * r], 0.5);
  }
  g.add(nodes);

  const strands = new THREE.Group();
  strands.position.set(0.5, 0.98, 0.1);
  // scanning data lines
  for (let i = 0; i < 6; i++) {
    const y = -0.8 + i * 0.34;
    addBox(strands, 1.6, 0.01, 0.01, new THREE.MeshBasicMaterial({ color: COLORS.uv, transparent: true, opacity: 0.5, fog: false }), [0, y, 0.6]);
  }
  g.add(strands);

  const lamp = makeDeskLamp("uv", 40, 11);
  lamp.group.position.set(-1.45, 0.96, -0.55);
  g.add(lamp.group);
  const fill = new THREE.PointLight("#ffcf99", 8, 9, 1.8);
  fill.position.set(-0.4, 2.2, 2.0);
  g.add(fill);
  const hemi = new THREE.HemisphereLight("#2a2a66", "#06060c", 0.34);
  g.add(hemi);
  const dust = makeDust(60, [4.4, 1.9, 2.2], "#9a8cff", 0.022, 171);
  dust.points.position.set(0.3, 1.7, 0.2);
  g.add(dust.points);

  return { group: g, helix, nodes, strands, lamp, dust };
}

// ------------------------------------------------------------------------------------------------ lone silhouette by window
function buildWindow(): Ch5World["window"] {
  const g = new THREE.Group();
  g.name = "ch5-window";
  g.position.x = CH5_OFFSETS.window;

  addBox(g, 5.2, 0.12, 2.8, std("#101218", { roughness: 0.7 }), [0, 0.9, 0.2]);
  addPlane(g, 10, 6, std("#070b13", { roughness: 1 }), [0, 2.4, -1.9]);
  // window looking out to a grey sea / dawn
  const sill = new THREE.Group();
  sill.position.set(0, 0.96, -0.05);
  addBox(sill, 3.2, 0.05, 0.5, std("#2a1911", { roughness: 0.7 }), [0, 0, 0]);
  const glass = addPlane(sill, 2.9, 1.7, new THREE.MeshStandardMaterial({ color: "#0b1624", transparent: true, opacity: 0.45, roughness: 0.1, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false }), [0, 0.85, 0.006]);
  glass.renderOrder = 1;
  g.add(sill);

  // lone silhouette by the window (back to camera), minimalist
  const silhouette = new THREE.Group();
  silhouette.position.set(0.45, 0.96, 0.12);
  addCyl(silhouette, 0.22, 0.38, 1.05, std("#0a0c11", { roughness: 0.95 }), [0, 0.55, 0], undefined, 12);
  addSphere(silhouette, 0.15, std("#0a0c11", { roughness: 0.95 }), [0, 1.18, 0], [0.9, 1.0, 0.98], 14);
  addCyl(silhouette, 0.34, 0.36, 0.03, std("#080b10", { roughness: 0.9 }), [0, 1.28, 0], [0.02, 0, 0.02], 24);
  addCyl(silhouette, 0.16, 0.18, 0.16, std("#080b10", { roughness: 0.9 }), [0, 1.4, 0], [0.02, 0, 0.02], 18);
  addBox(silhouette, 0.5, 0.03, 0.28, std("#0a0c11", { roughness: 0.95 }), [0, 0.55, 0.18]); // coat lapel front
  g.add(silhouette);

  const lamp = makeDeskLamp("amber", 30, 8);
  lamp.group.position.set(-1.35, 0.96, -0.8);
  g.add(lamp.group);
  const moon = new THREE.DirectionalLight("#7aa2c8", 0.7);
  moon.position.set(-5, 6, 4);
  g.add(moon);
  const fill = new THREE.PointLight("#ffcf99", 10, 9, 1.8);
  fill.position.set(1.6, 1.9, 0.4);
  g.add(fill);
  const hemi = new THREE.HemisphereLight("#2f3d52", "#070a0f", 0.34);
  g.add(hemi);
  const dust = makeDust(50, [4.0, 1.7, 1.9], "#eec8a0", 0.022, 181);
  dust.points.position.set(0, 1.6, 0.2);
  g.add(dust.points);

  return { group: g, sill, silhouette, lamp, dust };
}

export function buildCh5World(): Ch5World {
  const root = new THREE.Group();
  root.name = "somerton-ch5";
  const archive = buildArchive();
  const bust = buildBustHairs();
  const dna = buildDna();
  const window = buildWindow();
  for (const s of [archive.group, bust.group, dna.group, window.group]) s.visible = false;
  root.add(archive.group, bust.group, dna.group, window.group);
  return { root, archive, bust, dna, window };
}

export type Ch5Shot = "archive" | "bustHairs" | "dna" | "window";

export function applyCh5State(w: Ch5World, shot: Ch5Shot, t: number) {
  w.archive.group.visible = shot === "archive";
  w.bust.group.visible = shot === "bustHairs";
  w.dna.group.visible = shot === "dna";
  w.window.group.visible = shot === "window";

  w.dna.helix.rotation.y = t * 0.18;
  w.dna.nodes.rotation.y = -t * 0.12;
  w.dna.strands.position.y = Math.sin(t * 2.5) * 0.06;
  w.dna.strands.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) {
      const mat = m.material as THREE.MeshBasicMaterial | THREE.MeshBasicMaterial[];
      const target = Array.isArray(mat) ? mat[0] : mat;
      target.opacity = 0.35 + 0.25 * Math.sin(t * 4 + m.position.y * 3);
    }
  });
  w.dna.lamp.light.intensity = 40 * (0.97 + 0.03 * Math.sin(t * 11.1));
  w.dna.nodes.children.forEach((c, i) => {
    const sph = c as THREE.Mesh;
    const mat = sph.material as THREE.MeshBasicMaterial | THREE.MeshBasicMaterial[];
    (Array.isArray(mat) ? mat[0] : mat).opacity = 0.5 + 0.5 * Math.sin(t * 2 + i * 0.9);
  });
  for (const d of [w.archive.dust, w.bust.dust, w.dna.dust, w.window.dust]) {
    d.points.rotation.y = t * 0.025;
    d.points.position.y = 1.62 + 0.05 * Math.sin(t * 0.5);
  }
  w.bust.lamp.light.intensity = 34 * (0.98 + 0.02 * Math.sin(t * 8.1));
  w.archive.lamp.light.intensity = 36 * (0.98 + 0.02 * Math.sin(t * 7.7));
  w.window.lamp.light.intensity = 30 * (0.98 + 0.02 * Math.sin(t * 8.5));
  w.window.silhouette.position.y = 0.96 + 0.015 * Math.sin(t * 1.3);
}
