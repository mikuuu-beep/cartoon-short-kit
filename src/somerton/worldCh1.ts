// Chapter 1 world — "El gancho": dawn beach at Somerton, the reclining silhouette against the seawall, the cigarette
// on the coat collar, the magnifier, and the Persian paper ("Tamám Shud"). Two sets: the beach diorama and a warm
// desk insert where the rolled paper is read under an amber lamp.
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
  fitFont,
  gradientTexture,
  makeCanvasTexture,
  makeDeskLamp,
  makeDust,
  makeInvestigator,
  makeMagnifier,
  rr,
  std,
  type DeskLamp,
  type Dust,
  type Vec3,
} from "./kit";
import { COLORS } from "./theme";

export type Ch1World = {
  root: THREE.Group;
  beach: THREE.Group;
  paper: THREE.Group;
  dawnMat: THREE.MeshBasicMaterial;
  sunGlow: THREE.Sprite;
  glints: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; x0: number; speed: number; phase: number; base: number }>;
  foam: THREE.Mesh;
  emberGlow: THREE.Sprite;
  emberCore: THREE.Mesh;
  paperLamp: DeskLamp;
  dust: Dust;
  beachDust: Dust;
  ambient: THREE.HemisphereLight;
  warmDir: THREE.DirectionalLight;
};

function persianPaperTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(1024, 700, (ctx, w, h) => {
    ctx.fillStyle = COLORS.paper;
    ctx.fillRect(0, 0, w, h);
    // aged paper blotches
    let s = 17;
    const rnd = () => {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = `rgba(120,95,60,${0.025 + rnd() * 0.04})`;
      ctx.beginPath();
      ctx.ellipse(rnd() * w, rnd() * h, 20 + rnd() * 90, 10 + rnd() * 50, rnd() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // torn / worn edge
    ctx.strokeStyle = "rgba(70,52,30,0.4)";
    ctx.lineWidth = 5;
    rr(ctx, 26, 26, w - 52, h - 52, 10);
    ctx.stroke();
    ctx.strokeStyle = "rgba(70,52,30,0.16)";
    ctx.lineWidth = 2;
    rr(ctx, 44, 44, w - 88, h - 88, 6);
    ctx.stroke();

    ctx.fillStyle = "#231b13";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.direction = "rtl";
    ctx.font = '700 205px Tahoma, "DejaVu Sans", Arial, sans-serif';
    ctx.fillText("تمام شد", w / 2, h * 0.4);
    ctx.direction = "ltr";
    ctx.fillStyle = "#3b2d1e";
    ctx.font = '700 62px "Courier New", monospace';
    ctx.fillText("T A M Á M   S H U D", w / 2, h * 0.68);
    ctx.fillStyle = "rgba(59,45,30,0.62)";
    ctx.font = '700 28px "Courier New", monospace';
    ctx.fillText("«SE ACABÓ»  ·  DOS PALABRAS EN PERSA", w / 2, h * 0.8);
    // pencil underline
    ctx.strokeStyle = "rgba(60,50,40,0.55)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(w * 0.32, h * 0.745);
    ctx.quadraticCurveTo(w * 0.5, h * 0.765, w * 0.69, h * 0.74);
    ctx.stroke();
  });
}

function rolledPaperTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = COLORS.paper;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(40,30,20,0.08)";
    for (let x = 0; x < w; x += 22) ctx.fillRect(x, 0, 2, h);
    ctx.fillStyle = "#2a2018";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.direction = "rtl";
    ctx.font = '700 92px Tahoma, "DejaVu Sans", Arial, sans-serif';
    ctx.fillText("تمام شد", w / 2, h * 0.5);
  });
}

function buildBeach(): THREE.Group & { extras: Record<string, unknown> } {
  const g = new THREE.Group();
  g.name = "ch1-beach";

  // --- sky backdrop (two layers: night base + dawn crossfade, stored in extras)
  const skyTex = gradientTexture([
    [0.0, "#03070f"],
    [0.38, "#081627"],
    [0.58, "#0d2238"],
    [0.72, "#152f47"],
    [0.78, "#1b3040"],
    [1.0, "#0c1826"],
  ]);
  addPlane(g, 240, 64, basic("#ffffff", { map: skyTex, fog: false }), [0, 17, -46]);
  const dawnTex = gradientTexture([
    [0.0, "#061226"],
    [0.36, "#102a45"],
    [0.6, "#3c4a63"],
    [0.72, "#b07a56"],
    [0.79, "#e6a262"],
    [0.86, "#7b5a57"],
    [1.0, "#1a2a3d"],
  ]);
  const dawnMat = new THREE.MeshBasicMaterial({ map: dawnTex, transparent: true, opacity: 0, fog: false, depthWrite: false });
  const dawnPlane = addPlane(g, 240, 64, dawnMat, [0, 17, -45.6]);
  dawnPlane.renderOrder = 0;

  // horizon haze band
  const hazeTex = gradientTexture(
    [
      [0.0, "rgba(255,255,255,0)"],
      [0.5, "rgba(255,255,255,0.55)"],
      [1.0, "rgba(255,255,255,0)"],
    ],
    true
  );
  addPlane(g, 200, 2.4, basic("#ffb777", { map: hazeTex, transparent: true, opacity: 0.32, additive: true, depthWrite: false, fog: false }), [0, 1.0, -44.8]);
  const sunGlow = addGlow(g, "#ffbf7a", 30, [11, 2.0, -44.2], 0.0);
  sunGlow.scale.set(38, 15, 1);

  // --- sea: big dark plane + sheen + drifting glints
  const seaMat = std("#0b1f33", { roughness: 0.3, metalness: 0.55 });
  const sea = addPlane(g, 260, 90, seaMat, [0, 0.0, -47], [-Math.PI / 2, 0, 0]);
  sea.position.z = -47;
  const seaSheenTex = gradientTexture([
    [0.0, "#0a1b2d"],
    [0.55, "#12314c"],
    [0.86, "#2c4a63"],
    [1.0, "#b07a55"],
  ]);
  addPlane(g, 220, 42, basic("#ffffff", { map: seaSheenTex, transparent: true, opacity: 0.75, depthWrite: false }), [0, 0.02, -24], [-Math.PI / 2, 0, 0]);

  // sand foreground
  const sandMat = std("#171c24", { roughness: 0.98 });
  addPlane(g, 220, 34, sandMat, [0, 0.025, 14], [-Math.PI / 2, 0, 0]);
  // wet shoreline strip
  addPlane(g, 220, 0.9, basic("#7c99b5", { transparent: true, opacity: 0.16, depthWrite: false }), [0, 0.035, -2.0], [-Math.PI / 2, 0, 0]);
  const foam = addPlane(g, 200, 0.1, basic("#c9dcec", { transparent: true, opacity: 0.2, additive: true, depthWrite: false, fog: false }), [0, 0.045, -2.2], [-Math.PI / 2, 0, 0]);
  addPlane(g, 120, 2.2, basic("#93abc2", { transparent: true, opacity: 0.06, depthWrite: false }), [0, 0.04, -1.2], [-Math.PI / 2, 0, 0]);

  // --- seawall
  const wallMat = std("#28313d", { roughness: 0.95 });
  const wallTop = std("#3a4553", { roughness: 0.9 });
  addBox(g, [120, 1.3, 0.5], wallMat, [0, 0.65, -1.85]);
  addBox(g, [120, 0.09, 0.66], wallTop, [0, 1.34, -1.85]);
  addBox(g, [120, 0.16, 0.6], std("#1c232d", { roughness: 0.95 }), [0, 0.08, -1.85]);
  // expansion joints + damp stains along the wall
  for (let i = -12; i <= 12; i++) {
    addBox(g, [0.035, 1.2, 0.02], std("#161c25", { roughness: 1 }), [i * 2.2, 0.68, -1.59]);
    if (i % 3 === 0) addBox(g, [0.9, 0.36, 0.015], std("#1d2a33", { roughness: 1 }), [i * 2.2 + 0.9, 0.32 + (i % 2 ? 0.12 : 0), -1.588]);
  }
  // faint warm graffiti echo on the wall (abstract, no readable text)
  addBox(g, [1.5, 0.03, 0.012], basic("#8a6a45", { transparent: true, opacity: 0.25 }), [-4.4, 1.0, -1.585], [0, 0, 0.03]);

  // --- reclining silhouette (legs stretched, feet crossed, fedora, cigarette on coat collar)
  const fig = new THREE.Group();
  fig.position.set(-0.95, 0, -1.15);
  const coat = std("#0d131c", { roughness: 0.9 });
  const coatHi = std("#16202b", { roughness: 0.86 });
  const hat = std("#090d14", { roughness: 0.82 });
  const skin = std("#6f5f52", { roughness: 0.92 });
  const shoe = std("#05070b", { roughness: 0.55 });

  // hips + coat spread on the sand
  addSphere(fig, 0.36, coat, [0, 0.28, 0.14], [1.2, 0.8, 1.0], 16);
  addBlobShadow(fig, 3.4, 1.9, [0.35, 0.032, 0.05], 0.62);
  // torso leaning against the wall
  const torso = new THREE.Group();
  torso.position.set(0, 0.48, 0.0);
  torso.rotation.x = -0.36;
  addCyl(torso, 0.25, 0.4, 0.96, coat, [0, 0.42, 0], undefined, 14);
  addSphere(torso, 0.33, coatHi, [0, 0.84, 0], [1.12, 0.52, 0.74], 14);
  // lapels
  addBox(torso, 0.1, 0.38, 0.05, coatHi, [-0.1, 0.72, 0.21], [0.1, 0, 0.26]);
  addBox(torso, 0.1, 0.38, 0.05, coatHi, [0.1, 0.72, 0.21], [0.1, 0, -0.26]);
  // ivory shirt collar
  addBox(torso, 0.2, 0.09, 0.08, std("#cfc6b4", { roughness: 0.9 }), [0.02, 1.0, 0.11], [0.25, 0, 0.05]);
  fig.add(torso);

  // coat skirt over the thighs
  addCyl(fig, 0.36, 0.47, 0.8, coat, [0.3, 0.34, 0.1], [0, 0, -Math.PI / 2 + 0.16], 14);
  // legs stretched toward +X, the second crossing over at the ankles
  addCyl(fig, 0.098, 0.086, 1.8, std("#0c1119", { roughness: 0.9 }), [1.12, 0.2, 0.16], [0, 0.1, -Math.PI / 2 + 0.035], 12);
  addCyl(fig, 0.095, 0.082, 1.82, std("#0f1620", { roughness: 0.9 }), [1.14, 0.32, 0.0], [0, -0.26, -Math.PI / 2 + 0.095], 12);
  // crossed feet
  addBox(fig, 0.32, 0.13, 0.17, shoe, [2.02, 0.2, 0.3], [0, 0.18, 0.06]);
  addBox(fig, 0.32, 0.13, 0.17, shoe, [1.98, 0.39, -0.16], [0, -0.42, 0.14]);
  addSphere(fig, 0.085, shoe, [2.18, 0.22, 0.36], [1.1, 0.8, 0.9], 12);
  addSphere(fig, 0.085, shoe, [2.12, 0.44, -0.28], [1.1, 0.8, 0.9], 12);

  // arms: left arm resting on the sand, right hand on the lap
  addCyl(fig, 0.08, 0.068, 0.72, coatHi, [-0.42, 0.85, -0.16], [0.25, 0, 0.5], 10);
  addCyl(fig, 0.066, 0.058, 0.62, coatHi, [-0.55, 0.36, 0.2], [-0.55, 0.2, 0.18], 10);
  addCyl(fig, 0.08, 0.068, 0.5, coatHi, [0.34, 1.2, 0.03], [0.2, 0, -0.95], 10);
  addCyl(fig, 0.064, 0.056, 0.55, coatHi, [0.5, 0.82, 0.26], [-0.75, 0.1, 0.55], 10);
  addSphere(fig, 0.068, skin, [0.68, 0.6, 0.42], [1.1, 0.8, 1.2], 12);

  // head tilted toward the shoulder + fedora (brim in shadow over the face)
  const head = new THREE.Group();
  head.position.set(-0.08, 1.58, -0.28);
  head.rotation.set(0.26, 0.12, 0.16);
  addCyl(head, 0.07, 0.085, 0.13, skin, [0, -0.06, 0], undefined, 10);
  addSphere(head, 0.15, skin, [0, 0.075, 0.02], [0.94, 1.08, 0.98], 18);
  addCyl(head, 0.158, 0.158, 0.07, std("#080b10", { roughness: 0.95 }), [0, 0.11, 0.03], undefined, 16);
  addCyl(head, 0.39, 0.41, 0.034, hat, [0, 0.17, 0.02], [0.06, 0, 0.04], 26);
  addCyl(head, 0.16, 0.2, 0.2, hat, [0, 0.285, 0.0], [0.04, 0, 0.04], 20);
  addCyl(head, 0.205, 0.205, 0.05, std("#31100f", { roughness: 0.75 }), [0, 0.21, 0.0], [0.04, 0, 0.04], 20);
  fig.add(head);

  // cigarette resting on the coat collar + glowing ember
  addCyl(fig, 0.019, 0.019, 0.19, std("#e6ddca", { roughness: 0.85 }), [0.2, 1.35, 0.09], [0.5, 0.2, 1.05], 10);
  const emberCore = addSphere(fig, 0.03, new THREE.MeshBasicMaterial({ color: "#ff7f3e", fog: false }), [0.3, 1.4, 0.16], undefined, 10);
  const emberGlow = addGlow(fig, "#ff7a36", 0.62, [0.31, 1.41, 0.19], 0.9);
  // ash
  addSphere(fig, 0.024, std("#8d8b86", { roughness: 1 }), [0.1, 1.31, 0.02], undefined, 8);
  g.add(fig);

  // magnifier on the sand in front of the figure (brass ring catches the dawn)
  const mag = makeMagnifier(1.55);
  mag.position.set(0.95, 0.055, 0.88);
  mag.rotation.set(-Math.PI / 2 + 0.06, 0.0, -0.5);
  g.add(mag);
  addGlow(g, "#ffc27a", 0.9, [1.12, 0.12, 0.74], 0.35);

  // small seabird silhouettes far away (cheap boxes in the sky)
  for (let i = 0; i < 5; i++) {
    const bird = new THREE.Group();
    addBox(bird, [0.36, 0.02, 0.05], basic("#0a1018", { fog: false }), [-0.16, 0.04, 0], [0, 0, 0.32]);
    addBox(bird, [0.36, 0.02, 0.05], basic("#0a1018", { fog: false }), [0.16, 0.04, 0], [0, 0, -0.32]);
    bird.position.set(-10 + i * 5.5 + i * i * 0.4, 6.5 + (i % 3) * 1.2, -24 - i * 2.4);
    bird.scale.setScalar(1.3 + (i % 2) * 0.5);
    g.add(bird);
  }

  // sea glints (additive strips drifting slowly)
  const glints: Ch1World["glints"] = [];
  let s = 91;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  for (let i = 0; i < 26; i++) {
    const wdt = 1.2 + rnd() * 4.2;
    const depth = 0.035 + rnd() * 0.05;
    const base = 0.1 + rnd() * 0.22;
    const isWarm = rnd() > 0.42;
    const mat = new THREE.MeshBasicMaterial({ color: isWarm ? "#ffbf80" : "#a9c8e6", transparent: true, opacity: base, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const x0 = -16 + rnd() * 32;
    const zm = -3.4 - rnd() * 15;
    const mesh = addPlane(g, wdt, depth, mat, [x0, 0.05, -25 + rnd() * 21], [-Math.PI / 2, 0, 0]);
    mesh.position.z = -2.4 + (zm + 25) * 0.9; // keep between -2.4 and ~-21
    glints.push({ mesh, mat, x0, speed: 0.1 + rnd() * 0.25, phase: rnd() * 6.28, base });
  }

  // --- lights
  const hemi = new THREE.HemisphereLight("#3a5f8a", "#0a0f16", 0.78);
  g.add(hemi);
  const warmDir = new THREE.DirectionalLight("#ffc08a", 1.15);
  warmDir.position.set(9, 5.5, 5.0);
  g.add(warmDir);
  const rim = new THREE.DirectionalLight("#4d7ebc", 0.8);
  rim.position.set(-8, 5, -5);
  g.add(rim);
  const amber = new THREE.PointLight("#ffae5c", 16, 16, 1.8);
  amber.position.set(-5.5, 3.2, 3.2);
  g.add(amber);

  // dust motes near the wall (lit by the amber pool)
  const beachDust = makeDust(46, [10, 3.2, 6], "#ffd6a0", 0.022, 5);
  beachDust.points.position.set(-1.5, 1.6, 0.6);
  g.add(beachDust.points);

  Object.assign(g, { extras: { dawnMat, sunGlow, hemi, warmDir, emberGlow, emberCore, glints, foam, beachDust } });
  return g as THREE.Group & { extras: Record<string, unknown> };
}

function buildPaperSet(): THREE.Group {
  const g = new THREE.Group();
  g.name = "ch1-paper";
  // No world offset: the set shares the origin with the beach, and the camera is repositioned per shot.

  // table + dark archive backdrop
  const wood = std("#22170f", { roughness: 0.62 });
  addBox(g, [5.4, 0.14, 2.9], wood, [0, 0.95, 0.2]);
  addBox(g, [5.2, 0.76, 0.16], std("#170f0a", { roughness: 0.8 }), [0, 0.52, 1.5]);
  for (const x of [-2.3, 2.3]) addBox(g, [0.16, 0.9, 0.16], std("#120c08", { roughness: 0.8 }), [x, 0.45, -0.7]);
  // backdrop wall with faint file-cabinet panels
  addPlane(g, 9, 5.4, std("#0a111a", { roughness: 1 }), [0, 2.2, -1.9]);
  for (let i = -2; i <= 2; i++) addBox(g, [1.25, 2.6, 0.08], std("#0f1924", { roughness: 0.9 }), [i * 1.6, 1.9, -1.82]);
  for (let i = -2; i <= 2; i++) addBox(g, [0.3, 0.05, 0.04], std("#8f7a45", { metalness: 0.6, roughness: 0.4 }), [i * 1.6, 1.55, -1.77]);

  // lamp (lights the paper from the left)
  const lamp = makeDeskLamp("amber", 34, 9);
  lamp.group.position.set(-1.75, 1.02, -0.35);
  g.add(lamp.group);

  // the Persian paper + rolled slip + magnifier
  const persianTex = persianPaperTexture();
  const sheet = addSheet(g, 1.95, 1.32, persianTex, [0.3, 1.035, 0.28], "#ffffff", [-Math.PI / 2, 0.0, -0.055], { roughness: 0.95 });
  sheet.renderOrder = 1;
  // a second blank sheet edge under it for depth
  addSheet(g, 2.05, 1.4, null, [0.26, 1.028, 0.31], "#b8ad96", [-Math.PI / 2, 0, -0.09], { roughness: 1 });

  // rolled paper slip with a dark thread band
  const roll = new THREE.Group();
  roll.position.set(-0.72, 1.1, 0.52);
  roll.rotation.set(Math.PI / 2, 0, 0.55);
  addCyl(roll, 0.058, 0.058, 0.6, std("#d9cfb8", { roughness: 0.95 }), [0, 0, 0], undefined, 16);
  addCyl(roll, 0.062, 0.062, 0.03, std("#3a2a20", { roughness: 0.8 }), [0, 0.05, 0], undefined, 16);
  addCyl(roll, 0.03, 0.03, 0.63, basic("#1a140e"), [0, 0, 0], undefined, 10);
  g.add(roll);
  const rollTex = rolledPaperTexture();
  const loose = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.22), new THREE.MeshStandardMaterial({ map: rollTex, roughness: 0.95, side: THREE.DoubleSide }));
  loose.position.set(-0.5, 1.04, 0.86);
  loose.rotation.set(-Math.PI / 2, 0, 0.4);
  g.add(loose);

  const mag = makeMagnifier(1.3);
  mag.position.set(0.98, 1.06, 0.72);
  mag.rotation.set(-Math.PI / 2, 0, -0.85);
  g.add(mag);
  addGlow(g, "#ffc27a", 1.2, [0.96, 1.12, 0.64], 0.3);

  // investigator behind the table, watching the paper
  const inv = makeInvestigator({ magnifier: true });
  inv.group.position.set(1.05, 0, -1.35);
  inv.group.rotation.y = -0.12;
  g.add(inv.group);

  // lights
  const hemi = new THREE.HemisphereLight("#33527a", "#0d1016", 0.42);
  g.add(hemi);
  const rim = new THREE.PointLight("#5d86c4", 9, 10, 1.8);
  rim.position.set(2.2, 2.6, -1.0);
  g.add(rim);
  const fill = new THREE.PointLight("#ffcf99", 7, 8, 1.8);
  fill.position.set(0.2, 2.2, 2.2);
  g.add(fill);

  const dust = makeDust(80, [4.2, 2.0, 2.4], "#ffd8a2", 0.021, 12);
  dust.points.position.set(0, 1.9, 0.2);
  g.add(dust.points);

  g.userData.lamp = lamp;
  g.userData.dust = dust;
  return g;
}

export function buildCh1World(): Ch1World {
  const root = new THREE.Group();
  root.name = "somerton-ch1";
  const beach = buildBeach();
  const ex = beach.extras;
  const paper = buildPaperSet();
  root.add(beach, paper);
  return {
    root,
    beach,
    paper,
    dawnMat: ex.dawnMat as THREE.MeshBasicMaterial,
    sunGlow: ex.sunGlow as THREE.Sprite,
    glints: ex.glints as Ch1World["glints"],
    foam: ex.foam as THREE.Mesh,
    emberGlow: ex.emberGlow as THREE.Sprite,
    emberCore: ex.emberCore as THREE.Mesh,
    paperLamp: paper.userData.lamp as DeskLamp,
    dust: paper.userData.dust as Dust,
    beachDust: ex.beachDust as Dust,
    ambient: ex.hemi as THREE.HemisphereLight,
    warmDir: ex.warmDir as THREE.DirectionalLight,
  };
}

/** Per-frame animation: `dawn` 0..1 crossfades the sky toward sunrise; `t` is seconds (for flicker / drift). */
export function updateCh1World(w: Ch1World, t: number, dawn: number, lampFlicker = 1) {
  w.dawnMat.opacity = 0.92 * dawn;
  (w.sunGlow.material as THREE.SpriteMaterial).opacity = 0.75 * dawn;
  w.sunGlow.scale.set(40, 15 + 2 * dawn, 1);
  w.warmDir.intensity = 1.05 + 0.4 * dawn;
  w.ambient.intensity = 0.74 + 0.12 * dawn;
  a_dawnGlints(w, t, dawn);
  (w.foam.material as THREE.MeshBasicMaterial).opacity = 0.16 + 0.08 * Math.sin(t * 0.8);
  w.foam.position.z = -2.25 + 0.16 * Math.sin(t * 0.55);
  const flick = 0.78 + 0.14 * Math.sin(t * 7.3) + 0.08 * Math.sin(t * 17.1 + 1.3);
  (w.emberGlow.material as THREE.SpriteMaterial).opacity = 0.85 * flick;
  (w.emberCore.material as THREE.MeshBasicMaterial).color.setRGB(1.0, 0.42 + 0.1 * flick, 0.2);
  w.paperLamp.light.intensity = 34 * lampFlicker * (0.97 + 0.03 * Math.sin(t * 9.1));
  (w.paperLamp.glow.material as THREE.SpriteMaterial).opacity = 0.68 * lampFlicker;
  w.dust.points.rotation.y = t * 0.03;
  w.beachDust.points.position.y = 1.6 + 0.08 * Math.sin(t * 0.4);
}

function a_dawnGlints(w: Ch1World, t: number, dawn: number) {
  for (const gl of w.glints) {
    const x = gl.x0 + Math.sin(t * gl.speed + gl.phase) * 1.4 + t * gl.speed * 0.18;
    gl.mesh.position.x = ((x + 22) % 44) - 22;
    gl.mat.opacity = gl.base * (0.55 + 0.45 * Math.sin(t * 0.9 + gl.phase * 1.7)) * (0.6 + 0.5 * dawn);
  }
}

// Re-export small helpers used by the chapter overlays so the palette lives in one place.
export const CH1_PERSIAN_FONT = "Tahoma, 'DejaVu Sans', Arial, sans-serif";
export const ch1Helpers = { fitFont, rr, addGlow };
export type { Vec3 };
