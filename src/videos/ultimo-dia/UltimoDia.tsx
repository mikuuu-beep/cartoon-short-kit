import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { InkPass, noInkFallback } from "../bridge/ink";
import { LensBlur } from "../bridge/lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "../bridge/grade";
import { LIGHTS } from "../bridge/lights";

const INK = "#241726";
const SKIN = "#ffe2c2";
const TOTAL_FRAMES = 1500;

const makeBloom = () => {
  const b = new BloomEffect({
    blendFunction: BlendFunction.ADD,
    intensity: 0.35,
    luminanceThreshold: 1.0,
    luminanceSmoothing: 0.2,
    mipmapBlur: true,
    levels: 6,
    radius: 0.55,
  });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

/** Dibuja un personaje 2D plano con la misma estética de contorno plum (#241726) de toon.ts */
function createToonCharacterTexture(opts: {
  jacket: string;
  pants: string;
  hair: string;
  scarf?: string;
  mood?: "neutral" | "worried" | "happy";
}) {
  const canvas = document.createElement("canvas");
  canvas.width = 400;
  canvas.height = 680;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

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

  // Piernas
  drawLimb(170, 460, 160, 620, opts.pants, 32);
  drawLimb(230, 460, 240, 620, opts.pants, 32);

  // Zapatos
  ctx.fillStyle = "#2f2438";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 9;
  for (const sx of [150, 232]) {
    ctx.beginPath();
    ctx.ellipse(sx + 8, 632, 28, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Brazos
  drawLimb(135, 315, 95, 430, opts.jacket, 26);
  drawLimb(265, 315, 305, 430, opts.jacket, 26);
  ctx.fillStyle = SKIN;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 8;
  for (const [hx, hy] of [[95, 435], [305, 435]]) {
    ctx.beginPath();
    ctx.arc(hx, hy, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Torso (forma bean)
  ctx.fillStyle = opts.jacket;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.roundRect(126, 278, 148, 200, 62);
  ctx.fill();
  ctx.stroke();

  // Sombra lateral suave en torso
  ctx.fillStyle = "rgba(36, 23, 38, 0.16)";
  ctx.beginPath();
  ctx.roundRect(218, 290, 48, 176, 30);
  ctx.fill();

  // Bufanda opcional
  if (opts.scarf) {
    ctx.fillStyle = opts.scarf;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.roundRect(138, 265, 124, 34, 16);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(216, 292, 34, 68, 10);
    ctx.fill();
    ctx.stroke();
  }

  // Cabeza
  ctx.fillStyle = SKIN;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.ellipse(200, 175, 76, 86, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cabello
  ctx.fillStyle = opts.hair;
  ctx.beginPath();
  ctx.arc(200, 152, 78, Math.PI * 1.02, Math.PI * 1.98);
  ctx.quadraticCurveTo(235, 125, 200, 132);
  ctx.quadraticCurveTo(158, 122, 124, 152);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Ojos deadpan / expresivos
  ctx.fillStyle = INK;
  for (const ex of [174, 226]) {
    ctx.beginPath();
    ctx.ellipse(ex, 182, 9, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Párpados planos
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  if (opts.mood === "worried") {
    ctx.moveTo(158, 164); ctx.lineTo(186, 156);
    ctx.moveTo(214, 156); ctx.lineTo(242, 164);
  } else {
    ctx.moveTo(160, 166); ctx.lineTo(188, 166);
    ctx.moveTo(212, 166); ctx.lineTo(240, 166);
  }
  ctx.stroke();

  // Boca
  ctx.beginPath();
  if (opts.mood === "worried") {
    ctx.arc(200, 228, 14, Math.PI * 1.15, Math.PI * 1.85);
  } else if (opts.mood === "happy") {
    ctx.arc(200, 212, 16, Math.PI * 0.15, Math.PI * 0.85);
  } else {
    ctx.moveTo(186, 219);
    ctx.lineTo(214, 219);
  }
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Cartel flotante estilo cómic con borde grueso de tinta */
function createBadgeTexture(text: string, bg: string, fg: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 170;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Sombra sólida offset
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.roundRect(22, 24, canvas.width - 36, canvas.height - 40, 28);
  ctx.fill();

  // Cuerpo
  ctx.fillStyle = bg;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.roundRect(14, 14, canvas.width - 36, canvas.height - 40, 28);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = fg;
  ctx.font = "900 72px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, canvas.width / 2 - 4, canvas.height / 2 - 4);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Textura de cielo degradado */
function createSkyTexture(top: string, hor: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, top);
  grad.addColorStop(0.62, hor);
  grad.addColorStop(1.0, hor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 512);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const makeToonMat = (color: string | number) =>
  new THREE.MeshToonMaterial({ color });

function makeTree(x: number, z: number, scale = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.3, 2.2, 8),
    makeToonMat("#7c5339")
  );
  trunk.position.y = 1.1;
  trunk.castShadow = true;
  const crown = new THREE.Mesh(
    new THREE.DodecahedronGeometry(1.45, 0),
    makeToonMat("#5f9e52")
  );
  crown.position.y = 2.9;
  crown.castShadow = true;
  g.add(trunk, crown);
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);
  return g;
}

function makeBuilding(x: number, z: number, w: number, h: number, d: number, color: string) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), makeToonMat(color));
  body.position.y = h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Techo sencillo
  const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.25, 0.35, d + 0.25), makeToonMat("#4d4354"));
  roof.position.y = h + 0.17;
  g.add(roof);

  // Ventanas toon
  const winMat = makeToonMat("#dbeafe");
  const rows = Math.max(2, Math.floor(h / 1.9));
  for (let r = 0; r < rows; r++) {
    for (const wx of [-w * 0.22, w * 0.22]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.72, 0.08), winMat);
      win.position.set(wx, 1.3 + r * 1.55, d / 2 + 0.02);
      g.add(win);
    }
  }
  g.position.set(x, 0, z);
  g.userData = { baseY: 0 };
  return g;
}

const Inner: React.FC = () => {
  const frame = useCurrentFrame();
  const { camera, scene } = useThree();

  const fx = useMemo(
    () => ({
      ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
      lens: new LensBlur({ maxCoC: 16, nearScale: 1.0 }),
      bloom: makeBloom(),
      tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
      grade: new GradeEffect(GRADES.day, GRADE_STRENGTH.day),
    }),
    [camera, scene]
  );

  useEffect(() => () => fx.ink?.dispose?.(), [fx]);

  const world = useMemo(() => {
    const root = new THREE.Group();

    // Cielo
    const skyDayTex = createSkyTexture(LIGHTS.day.top, LIGHTS.day.hor);
    const skyGoldenTex = createSkyTexture(LIGHTS.golden.top, LIGHTS.golden.hor);
    const skyMat = new THREE.MeshBasicMaterial({ map: skyDayTex, side: THREE.BackSide, fog: false });
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(260, 24, 16), skyMat);
    skyDome.userData.noInk = true;
    root.add(skyDome);

    // Luces
    const hemi = new THREE.HemisphereLight(LIGHTS.day.sky, LIGHTS.day.ground, 0.9);
    const sun = new THREE.DirectionalLight(LIGHTS.day.sunCol, 2.2);
    sun.position.set(16, 26, 14);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    root.add(hemi, sun);

    // Terreno y camino
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), makeToonMat("#88be65"));
    grass.rotation.x = -Math.PI / 2;
    grass.position.y = -0.05;
    grass.receiveShadow = true;
    root.add(grass);

    const road = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.16, 120), makeToonMat("#d8cbb5"));
    road.position.set(0, 0.02, -30);
    road.receiveShadow = true;
    root.add(road);

    // Bordillos
    for (const side of [-1, 1]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.24, 120), makeToonMat("#9b9187"));
      curb.position.set(side * 3.55, 0.12, -30);
      root.add(curb);
    }

    // Árboles
    const trees: THREE.Group[] = [];
    for (let i = 0; i < 14; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const t = makeTree(side * (6.5 + (i % 3) * 2.2), -2 - i * 5.2, 0.85 + (i % 3) * 0.2);
      trees.push(t);
      root.add(t);
    }

    // Edificios toon (Escena 2)
    const palette = ["#e8a598", "#a8c7e5", "#f3d58d", "#c7b8ea"];
    const buildings: THREE.Group[] = [];
    for (let i = 0; i < 8; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const b = makeBuilding(
        side * (7.2 + (i % 2) * 1.6),
        -10 - i * 5.5,
        3.6,
        5.5 + (i % 3) * 2.4,
        3.6,
        palette[i % palette.length]
      );
      buildings.push(b);
      root.add(b);
    }

    // Personaje principal 2D billboard
    const heroTex = createToonCharacterTexture({
      jacket: "#3b82f6",
      pants: "#334155",
      hair: "#3c2a21",
      scarf: "#facc15",
      mood: "neutral",
    });
    const heroMat = new THREE.MeshBasicMaterial({ map: heroTex, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide });
    const hero = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 4.4), heroMat);
    hero.position.set(0, 2.15, 0);
    hero.userData.noInk = true;
    root.add(hero);

    // Personajes extra para Escena 3 (mundo dividido)
    const fastTex = createToonCharacterTexture({
      jacket: "#f59e0b",
      pants: "#1e293b",
      hair: "#2b1d14",
      mood: "happy",
    });
    const heroLeft = new THREE.Mesh(
      new THREE.PlaneGeometry(2.3, 3.9),
      new THREE.MeshBasicMaterial({ map: fastTex, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide })
    );
    heroLeft.position.set(-2.0, 1.9, -2);
    heroLeft.userData.noInk = true;
    root.add(heroLeft);

    const slowTex = createToonCharacterTexture({
      jacket: "#64748b",
      pants: "#1e293b",
      hair: "#4a3728",
      mood: "worried",
    });
    const heroRight = new THREE.Mesh(
      new THREE.PlaneGeometry(2.3, 3.9),
      new THREE.MeshBasicMaterial({ map: slowTex, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide })
    );
    heroRight.position.set(2.0, 1.9, -2);
    heroRight.userData.noInk = true;
    root.add(heroRight);

    // Sombra de contacto (blob)
    const blob = new THREE.Mesh(
      new THREE.CircleGeometry(0.95, 20),
      new THREE.MeshBasicMaterial({ color: INK, transparent: true, opacity: 0.25 })
    );
    blob.rotation.x = -Math.PI / 2;
    blob.position.set(0, 0.12, 0);
    blob.userData.noInk = true;
    root.add(blob);

    // Cronómetro flotante estilo cómic
    const initBadge = createBadgeTexture("40A 124D", "#fffdf7", INK);
    const badgeMat = new THREE.SpriteMaterial({ map: initBadge, transparent: true });
    const badge = new THREE.Sprite(badgeMat);
    badge.scale.set(4.1, 1.35, 1);
    badge.position.set(0, 5.15, 0);
    badge.userData.noInk = true;
    root.add(badge);

    // Divisor y reloj gigante (Escena 3)
    const divider = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 45), makeToonMat("#fffdf7"));
    divider.position.set(0, 0.2, -16);
    root.add(divider);

    const clockGroup = new THREE.Group();
    const clockFace = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 0.28, 28), makeToonMat("#fffdf7"));
    clockFace.rotation.x = Math.PI / 2;
    const clockRim = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.2, 10, 32), makeToonMat("#ef4444"));
    const clockHand = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.5, 0.22), makeToonMat(INK));
    clockHand.position.set(0, 0.55, 0.2);
    clockGroup.add(clockFace, clockRim, clockHand);
    clockGroup.position.set(2.3, 4.4, -8.5);
    root.add(clockGroup);

    // Plataformas de peligro (Escena 4)
    const dangerTiles: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const tile = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.38, 2.6), makeToonMat("#e11d48"));
      tile.position.set(i % 2 === 0 ? -0.5 : 0.5, 0.25, -4 - i * 4.2);
      dangerTiles.push(tile);
      root.add(tile);
    }

    // Sol de atardecer (Escena 5)
    const sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(10, 32),
      new THREE.MeshBasicMaterial({ color: "#ffe1a8", fog: false })
    );
    sunDisc.position.set(0, 8, -95);
    sunDisc.userData.noInk = true;
    root.add(sunDisc);

    return {
      root, skyMat, skyDayTex, skyGoldenTex, hemi, sun, road, grass, trees, buildings,
      hero, heroLeft, heroRight, blob, badge, badgeMat, divider, clockGroup, clockHand,
      dangerTiles, sunDisc, lastBadge: "40A 124D|#fffdf7|#241726",
    };
  }, []);

  const post = useMemo(
    () => (
      <EffectComposer multisampling={4}>
        <primitive object={fx.ink} dispose={null} />
        <primitive object={fx.lens.pre} dispose={null} />
        <primitive object={fx.lens.main} dispose={null} />
        <primitive object={fx.bloom} dispose={null} />
        <primitive object={fx.tone} dispose={null} />
        <primitive object={fx.grade} dispose={null} />
      </EffectComposer>
    ),
    [fx]
  );

  // Actualizar escena según frame
  const cam = camera as THREE.PerspectiveCamera;
  const setBadge = (text: string, bg: string, fg: string) => {
    const key = `${text}|${bg}|${fg}`;
    if (world.lastBadge === key) return;
    world.badgeMat.map?.dispose?.();
    world.badgeMat.map = createBadgeTexture(text, bg, fg);
    world.badgeMat.needsUpdate = true;
    world.lastBadge = key;
  };

  // Defaults
  const isGolden = frame >= 1230;
  const preset = isGolden ? LIGHTS.golden : LIGHTS.day;
  scene.fog = new THREE.Fog(preset.fog, preset.fogNear, preset.fogFar);
  world.skyMat.map = isGolden ? world.skyGoldenTex : world.skyDayTex;
  world.skyMat.needsUpdate = true;
  world.hemi.color.set(preset.sky);
  world.hemi.groundColor.set(preset.ground);
  world.sun.color.set(preset.sunCol);
  gradeFor(fx.grade, isGolden ? "golden" : "day");

  world.hero.visible = true;
  world.blob.visible = true;
  world.heroLeft.visible = false;
  world.heroRight.visible = false;
  world.divider.visible = false;
  world.clockGroup.visible = false;
  world.sunDisc.visible = false;
  world.road.visible = true;
  world.buildings.forEach((b) => (b.visible = true));
  world.dangerTiles.forEach((t) => (t.visible = false));

  const lookTarget = new THREE.Vector3();

  if (frame < 180) {
    // ESCENA 1 (0 - 6 s): Día brillante, acercamiento al protagonista y su cronómetro
    const t = interpolate(frame, [0, 180], [0, 1]);
    world.hero.position.set(0, 2.15 + Math.abs(Math.sin(frame * 0.24)) * 0.16, -t * 3.5);
    world.blob.position.set(0, 0.12, world.hero.position.z);
    world.badge.position.set(0, 5.15 + Math.sin(frame * 0.12) * 0.1, world.hero.position.z);
    setBadge("40A 124D", "#fffdf7", INK);

    cam.position.set(interpolate(t, [0, 1], [2.4, 0.8]), interpolate(t, [0, 1], [4.2, 3.1]), interpolate(t, [0, 1], [12.5, 7.2]));
    lookTarget.set(0, 2.9, world.hero.position.z);
  } else if (frame < 480) {
    // ESCENA 2 (6 - 16 s): El contador baja y los edificios se hunden
    const local = frame - 180;
    const progress = local / 300;
    const years = Math.max(4, Math.floor(interpolate(local, [0, 250], [38, 4])));
    world.hero.position.set(0, 2.15 + Math.abs(Math.sin(frame * 0.28)) * 0.18, -3 - progress * 10);
    world.blob.position.set(0, 0.12, world.hero.position.z);
    world.badge.position.set(0, 5.15, world.hero.position.z);
    setBadge(`${years}A 0${(frame % 9) + 1}D`, years < 10 ? "#fee2e2" : "#fef3c7", years < 10 ? "#b91c1c" : INK);

    world.buildings.forEach((b, i) => {
      const drop = interpolate(local, [i * 22, i * 22 + 55], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
      b.position.y = -drop * 7.5;
      b.rotation.z = drop * (i % 2 === 0 ? 0.18 : -0.18);
    });

    cam.position.set(Math.sin(progress * Math.PI) * 3.8, 4.4, world.hero.position.z + 11.5);
    lookTarget.set(0, 2.6, world.hero.position.z - 4);
  } else if (frame < 870) {
    // ESCENA 3 (16 - 29 s): Mundo dividido en dos
    const local = frame - 480;
    world.hero.visible = false;
    world.blob.visible = false;
    world.heroLeft.visible = true;
    world.heroRight.visible = true;
    world.divider.visible = true;
    world.clockGroup.visible = true;
    world.buildings.forEach((b) => (b.position.y = 0, (b.rotation.z = 0)));

    world.heroLeft.position.set(-2.0, 1.9 + Math.abs(Math.sin(local * 0.38)) * 0.3, -2);
    world.heroRight.position.set(2.0, 1.9, -2);
    world.clockHand.rotation.z = -local * 0.04;
    world.badge.position.set(-2.0, 4.6, -2);
    setBadge("VIVE YA", "#fef08a", INK);

    cam.position.set(0, 3.8, 10.8);
    lookTarget.set(0, 2.8, -3.5);
  } else if (frame < 1230) {
    // ESCENA 4 (29 - 41 s): La trampa - salta plataformas peligrosas con 40 años intactos
    const local = frame - 870;
    const progress = local / 360;
    world.road.visible = false;
    world.buildings.forEach((b) => (b.visible = false));
    world.dangerTiles.forEach((t, i) => {
      t.visible = true;
      t.rotation.z = Math.sin(local * 0.14 + i) * 0.1;
    });

    world.hero.position.set(0, 2.25 + Math.abs(Math.sin(local * 0.25)) * 0.45, -3 - progress * 18);
    world.blob.position.set(0, 0.45, world.hero.position.z);
    world.badge.position.set(0, 5.45, world.hero.position.z);
    const blink = Math.floor(local / 10) % 2 === 0;
    setBadge(blink ? "40A 00D" : "¡PELIGRO!", blink ? "#dbeafe" : "#fee2e2", blink ? INK : "#b91c1c");

    cam.position.set(5.4, 3.9, world.hero.position.z + 8.5);
    lookTarget.set(0, 2.6, world.hero.position.z - 2);
  } else {
    // ESCENA 5 (41 - 50 s): Atardecer dorado, cámara se aleja hacia el horizonte
    const local = frame - 1230;
    const progress = interpolate(local, [0, TOTAL_FRAMES - 1230], [0, 1]);
    world.buildings.forEach((b) => (b.visible = false));
    world.sunDisc.visible = true;

    world.hero.position.set(0, 2.15 + Math.abs(Math.sin(frame * 0.1)) * 0.08, -2 - progress * 5);
    world.blob.position.set(0, 0.12, world.hero.position.z);
    world.badge.position.set(0, 5.2, world.hero.position.z);
    setBadge("00A 01D", "#fef3c7", INK);

    cam.position.set(0, interpolate(progress, [0, 1], [3.2, 7.8]), interpolate(progress, [0, 1], [7.2, 16.5]));
    lookTarget.set(0, 3.4, -22);
  }

  cam.lookAt(lookTarget);
  world.hero.lookAt(cam.position.x, world.hero.position.y, cam.position.z);
  world.heroLeft.lookAt(cam.position.x, world.heroLeft.position.y, cam.position.z);
  world.heroRight.lookAt(cam.position.x, world.heroRight.position.y, cam.position.z);
  noInkFallback(world.root);

  fx.lens.focus = Math.max(0.5, cam.position.distanceTo(lookTarget));
  fx.lens.cInf = 0.08;

  return (
    <>
      <primitive object={world.root} dispose={null} />
      {post}
    </>
  );
};

export const UltimoDia: React.FC = () => (
  <AbsoluteFill style={{ background: "#cfe3f2" }}>
    <ThreeCanvas
      width={1080}
      height={1920}
      shadows
      gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
      camera={{ fov: 40, near: 0.2, far: 1500 }}
    >
      <Inner />
    </ThreeCanvas>
  </AbsoluteFill>
);
