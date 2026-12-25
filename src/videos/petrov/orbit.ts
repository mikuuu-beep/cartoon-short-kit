// Orbit diagram for scene 7b: the early-warning satellite mistakes a sun ray bouncing off high clouds for rocket fire.
// Built as a self-lit 3D diagram 60 m away from the bunker (only one of the two groups is visible at a time).
// Reuses makeCloud() from toonEnv and ToonStar from toonFx.
import * as THREE from "three";
import { NOINK } from "../bridge/ink";
import { makeCloud } from "../shared/toonEnv";
import { ToonStar } from "../shared/toonFx";
import { S7_FALSE_FIRE, S7_HIT_CLOUD, S7_HIT_SAT, S7_RAY0, clamp01, ramp, smooth } from "./story";

export type Orbit = ReturnType<typeof buildOrbit>;

function spaceTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 1024;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, 0, 1024);
  grad.addColorStop(0, "#030612");
  grad.addColorStop(0.45, "#071433");
  grad.addColorStop(0.75, "#0d2350");
  grad.addColorStop(1, "#071230");
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 1024);
  // nebula wash
  const neb = g.createRadialGradient(150, 250, 10, 150, 250, 260);
  neb.addColorStop(0, "rgba(58, 92, 190, 0.22)");
  neb.addColorStop(1, "rgba(58, 92, 190, 0)");
  g.fillStyle = neb;
  g.fillRect(0, 0, 512, 1024);
  const neb2 = g.createRadialGradient(420, 620, 10, 420, 620, 240);
  neb2.addColorStop(0, "rgba(120, 60, 170, 0.16)");
  neb2.addColorStop(1, "rgba(120, 60, 170, 0)");
  g.fillStyle = neb2;
  g.fillRect(0, 0, 512, 1024);
  // deterministic stars
  for (let i = 0; i < 260; i++) {
    const x = (Math.sin(i * 127.1) * 43758.5453) % 1;
    const y = (Math.sin(i * 311.7 + 1.7) * 24634.6345) % 1;
    const px = Math.abs(x) * 512;
    const py = Math.abs(y) * 1024;
    const r = 0.7 + Math.abs(Math.sin(i * 1.3)) * 1.8;
    const a = 0.35 + 0.65 * Math.abs(Math.sin(i * 2.1 + 0.4));
    g.fillStyle = i % 7 === 0 ? `rgba(170, 205, 255, ${a.toFixed(3)})` : `rgba(255, 255, 255, ${(a * 0.85).toFixed(3)})`;
    g.beginPath();
    g.arc(px, py, r, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function earthTexture() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, "#2a6fd0");
  grad.addColorStop(0.35, "#1d58b4");
  grad.addColorStop(0.7, "#154594");
  grad.addColorStop(1, "#0c2a62");
  g.fillStyle = grad;
  g.fillRect(0, 0, 1024, 512);
  // soft land/current shapes
  for (let i = 0; i < 26; i++) {
    const x = Math.abs(Math.sin(i * 91.3) * 5000) % 1024;
    const y = Math.abs(Math.sin(i * 57.1 + 2.1) * 5000) % 512;
    const rx = 40 + (i % 5) * 26;
    const ry = 16 + (i % 4) * 12;
    g.fillStyle = i % 3 === 0 ? "rgba(64, 150, 120, 0.25)" : "rgba(120, 195, 255, 0.16)";
    g.beginPath();
    g.ellipse(x, y, rx, ry, i * 0.7, 0, Math.PI * 2);
    g.fill();
  }
  // cloud bands
  for (let i = 0; i < 30; i++) {
    const x = Math.abs(Math.sin(i * 33.7 + 0.4) * 9000) % 1024;
    const y = Math.abs(Math.sin(i * 71.9 + 1.2) * 9000) % 512;
    const rx = 30 + (i % 6) * 22;
    g.fillStyle = `rgba(255, 255, 255, ${(0.10 + (i % 4) * 0.05).toFixed(3)})`;
    g.beginPath();
    g.ellipse(x, y, rx, rx * 0.22, 0.2, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function labelSprite(text: string, opts: { bg: string; fg: string; border: string; width: number; height: number }) {
  const c = document.createElement("canvas");
  c.width = 640;
  c.height = 144;
  const g = c.getContext("2d")!;
  g.clearRect(0, 0, 640, 144);
  g.fillStyle = opts.bg;
  g.beginPath();
  g.roundRect(8, 14, 624, 116, 30);
  g.fill();
  g.strokeStyle = opts.border;
  g.lineWidth = 7;
  g.stroke();
  g.fillStyle = opts.fg;
  g.font = '800 62px "PetrovSans", "Arial Narrow", Arial, sans-serif';
  g.textAlign = "center";
  g.textBaseline = "middle";
  // shrink-to-fit
  const m = g.measureText(text).width;
  if (m > 560) g.font = `800 ${Math.floor((62 * 560) / m)}px "PetrovSans", "Arial Narrow", Arial, sans-serif`;
  g.fillText(text, 320, 74);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(opts.width, opts.height, 1);
  sp.renderOrder = 12;
  sp.layers.set(NOINK);
  return sp;
}

export function buildOrbit() {
  const group = new THREE.Group();
  group.name = "orbit";
  group.position.set(60, 0, 0);

  const noInk = (o: THREE.Object3D) => {
    o.traverse((m) => m.layers.set(NOINK));
    return o;
  };

  // backdrop
  const backMat = new THREE.MeshBasicMaterial({ map: spaceTexture(), depthWrite: false, fog: false });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(24, 34), backMat);
  back.position.set(0, 0.5, -11);
  back.renderOrder = -5;
  group.add(noInk(back));

  // Earth limb + atmosphere rim
  const earthMat = new THREE.MeshBasicMaterial({ map: earthTexture(), fog: false });
  const earth = new THREE.Mesh(new THREE.SphereGeometry(20, 48, 32), earthMat);
  earth.position.set(0, -22.4, -2.2);
  group.add(earth);
  const rimMat = new THREE.MeshBasicMaterial({
    color: "#58a6ff",
    transparent: true,
    opacity: 0.22,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const rim = new THREE.Mesh(new THREE.SphereGeometry(20.32, 48, 32), rimMat);
  rim.position.copy(earth.position);
  group.add(noInk(rim));

  // clouds hugging the limb (toonEnv.makeCloud)
  const cloudDefs: Array<[number, number, number, number]> = [
    [0.75, -1.62, 0.9, 0.6],
    [-1.35, -1.85, 0.4, 0.48],
    [-0.25, -2.0, 1.15, 0.66],
    [1.95, -1.95, 0.3, 0.5],
    [1.2, -2.12, 0.7, 0.5],
    [-2.35, -2.12, 0.5, 0.42],
    [2.75, -2.15, 0.6, 0.4],
  ];
  const clouds: THREE.Group[] = [];
  cloudDefs.forEach(([x, y, z, s], i) => {
    const cl = makeCloud(x, y, z, s);
    cl.rotation.y = (i - 3) * 0.4;
    noInk(cl);
    clouds.push(cl);
    group.add(cl);
  });
  const hitCloudMat = (clouds[0].children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial;
  const cloudBase = clouds.map((c) => c.position.clone());

  // orbit path (dashed)
  const orbitPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 48; i++) {
    const a = Math.PI * 0.18 + (i / 48) * Math.PI * 0.64;
    orbitPts.push(new THREE.Vector3(Math.cos(a) * 12, -8.6 + Math.sin(a) * 12, -0.6));
  }
  const orbitGeo = new THREE.BufferGeometry().setFromPoints(orbitPts);
  const orbitLine = new THREE.Line(orbitGeo, new THREE.LineDashedMaterial({ color: "#5a8fe0", dashSize: 0.32, gapSize: 0.26, transparent: true, opacity: 0.7 }));
  orbitLine.computeLineDistances();
  group.add(orbitLine);

  // ---- Sun ----
  const S = new THREE.Vector3(-2.45, 5.0, -0.5);
  const sunMat = new THREE.MeshBasicMaterial({ color: "#ffcf5e", fog: false, depthWrite: false });
  sunMat.color.multiplyScalar(2.8);
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 18), sunMat);
  sun.position.copy(S);
  group.add(noInk(sun));
  const sunGlowMat = new THREE.MeshBasicMaterial({ color: "#ffb347", transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
  sunGlowMat.color.multiplyScalar(1.6);
  const sunGlow = new THREE.Mesh(new THREE.RingGeometry(0.7, 1.38, 40), sunGlowMat);
  sunGlow.position.copy(S);
  group.add(noInk(sunGlow));
  const sunStar = new ToonStar("#ffc247", 8, true);
  sunStar.mesh.layers.set(NOINK);
  group.add(sunStar.mesh);

  // ---- Satellite ----
  const SAT = new THREE.Vector3(1.55, 3.45, 0.4);
  const sat = new THREE.Group();
  sat.position.copy(SAT);
  group.add(sat);
  const bm = (color: string, mul = 1) => {
    const m = new THREE.MeshBasicMaterial({ color, fog: false });
    if (mul !== 1) m.color.multiplyScalar(mul);
    return m;
  };
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.82, 0.5), bm("#c9d6ea"));
  sat.add(body);
  const capTop = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.42), bm("#8fa2c2"));
  capTop.position.y = 0.46;
  sat.add(capTop);
  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.1, 0.42), bm("#5a6c8d"));
  collar.position.y = -0.2;
  sat.add(collar);
  for (const sx of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.07, 0.07), bm("#6b7d9c"));
    arm.position.set(sx * 0.44, 0.08, 0);
    sat.add(arm);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.52, 0.05), bm("#1c4fd1"));
    panel.position.set(sx * 1.02, 0.08, 0);
    panel.rotation.z = sx * 0.14;
    sat.add(panel);
    for (let k = 0; k < 3; k++) {
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.5, 0.06), bm("#6fa8ff"));
      line.position.set(sx * 1.02 + (k - 1) * 0.34, 0.08 + (k - 1) * 0.34 * sx * Math.sin(0.14), 0.005);
      line.rotation.z = sx * 0.14;
      sat.add(line);
    }
  }
  // sensor barrel pointing down-left at the clouds
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.48, 18), bm("#33425e"));
  barrel.position.set(-0.12, -0.56, 0.12);
  barrel.rotation.z = -0.2;
  sat.add(barrel);
  const lensMat = new THREE.MeshBasicMaterial({ color: "#2a0a0a", fog: false });
  const lens = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), lensMat);
  lens.position.set(-0.18, -0.8, 0.14);
  sat.add(lens);
  // antenna
  const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.06, 0.2, 16), bm("#9fb0cc"));
  dish.position.set(0.35, 0.68, 0.1);
  dish.rotation.z = -0.5;
  sat.add(dish);
  const dishTip = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.36, 8), bm("#9fb0cc"));
  dishTip.position.set(0.56, 0.52, 0.1);
  dishTip.rotation.z = -2.2;
  sat.add(dishTip);
  const redBand = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.1, 0.52), bm("#E53935"));
  redBand.position.y = 0.16;
  sat.add(redBand);

  // ---- Sun ray packets ----
  const C = new THREE.Vector3(0.58, -1.28, 1.05); // cloud hit point
  const P = new THREE.Vector3(SAT.x - 0.18, SAT.y - 0.8, SAT.z + 0.2); // satellite lens
  const mkPackets = (from: THREE.Vector3, to: THREE.Vector3, color: string, mul: number) => {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    mat.color.multiplyScalar(mul);
    const list: THREE.Mesh[] = [];
    const N = 18;
    const geo = new THREE.SphereGeometry(0.075, 10, 8);
    for (let k = 0; k < N; k++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.lerpVectors(from, to, (k + 0.5) / N);
      m.visible = false;
      m.layers.set(NOINK);
      group.add(m);
      list.push(m);
    }
    return { list, mat, N };
  };
  const rayA = mkPackets(S, C, "#ffd76a", 2.6);
  const rayB = mkPackets(C, P, "#ffb84d", 2.6);

  // sprites / stars
  const sunLabel = labelSprite("SOL", { bg: "rgba(42, 28, 6, 0.92)", fg: "#ffd76a", border: "#ffb347", width: 1.0, height: 0.23 });
  sunLabel.position.set(-2.45, 3.95, 0.5);
  group.add(sunLabel);
  const satLabel = labelSprite("SATÉLITE SOVIÉTICO", { bg: "rgba(8, 18, 38, 0.92)", fg: "#d8e8ff", border: "#5a8fe0", width: 3.0, height: 0.58 });
  satLabel.position.set(1.35, 4.72, 0.7);
  group.add(satLabel);
  const cloudLabel = labelSprite("NUBES ALTAS", { bg: "rgba(10, 22, 34, 0.92)", fg: "#eaf3ff", border: "#9fc2e8", width: 2.0, height: 0.46 });
  cloudLabel.position.set(-1.5, -0.78, 0.9);
  group.add(cloudLabel);
  const alertLabel = labelSprite("¡LECTURA: FUEGO DE COHETES!", { bg: "rgba(70, 8, 8, 0.95)", fg: "#ffe9e4", border: "#ff5a4e", width: 6.0, height: 0.95 });
  alertLabel.position.set(0, 6.5, 1.0);
  alertLabel.visible = false;
  group.add(alertLabel);

  const bounceStar = new ToonStar("#ffe08a", 8, true);
  bounceStar.mesh.layers.set(NOINK);
  group.add(bounceStar.mesh);
  const satStar = new ToonStar("#ff5a4e", 8, true);
  satStar.mesh.layers.set(NOINK);
  group.add(satStar.mesh);

  const setRay = (ray: { list: THREE.Mesh[]; mat: THREE.MeshBasicMaterial; N: number }, p: number, afterOpacity: number) => {
    const n = Math.round(p * ray.N);
    ray.list.forEach((m, k) => {
      m.visible = k < n;
    });
    ray.mat.opacity = p >= 1 ? afterOpacity : 1;
  };

  /** lf = local frame of the diagram (0 at the cut to orbit). cam = active camera (for ToonStar billboards). */
  const update = (lf: number, cam: THREE.Camera) => {
    // sun breathing
    const t = lf / 30;
    sun.scale.setScalar(1 + 0.04 * Math.sin(t * 5));
    sunGlow.lookAt(cam.position.x, sunGlow.position.y + 30, cam.position.z); // keeps the ring facing the camera
    sunGlow.quaternion.copy(cam.quaternion);
    sunStar.show(0.95, S, 4.4, cam, t * 0.25);
    (sunStar.mesh.material as THREE.MeshBasicMaterial).opacity = 0.55;

    // ray 1: sun -> cloud
    const pA = clamp01((lf - S7_RAY0) / (S7_HIT_CLOUD - S7_RAY0));
    setRay(rayA, pA, 0.35);
    // ray 2: cloud -> satellite
    const pB = clamp01((lf - S7_HIT_CLOUD) / (S7_HIT_SAT - S7_HIT_CLOUD));
    setRay(rayB, pB, 0.55);

    // cloud bounce flash
    const hitK = lf < S7_HIT_CLOUD - 2 ? 0 : lf <= S7_HIT_CLOUD + 6 ? ramp(lf, S7_HIT_CLOUD - 2, S7_HIT_CLOUD + 4) : Math.max(0, 1 - (lf - S7_HIT_CLOUD - 6) / 16);
    bounceStar.show(hitK, C, 3.2, cam, t * 0.8);
    (bounceStar.mesh.material as THREE.MeshBasicMaterial).opacity = hitK * 0.9;
    hitCloudMat.color.setRGB(0.97 + 0.95 * hitK, 0.98 + 0.6 * hitK, 0.99 + 0.12 * hitK);

    // satellite false alarm
    const alarm = smooth(ramp(lf, S7_FALSE_FIRE - 2, S7_FALSE_FIRE + 4));
    const blink = 0.55 + 0.45 * Math.sin((lf - S7_FALSE_FIRE) * 0.9);
    lensMat.color.setRGB(0.16 + alarm * 2.9 * blink, 0.04 + alarm * 0.3 * blink, 0.04 + alarm * 0.22 * blink);
    satStar.show(alarm * (0.65 + 0.35 * blink), P, 2.6, cam, t * 1.2);
    alertLabel.visible = lf >= S7_FALSE_FIRE;
    if (alertLabel.visible) {
      const pop = 1 + 0.18 * Math.max(0, 1 - (lf - S7_FALSE_FIRE) / 8);
      alertLabel.scale.set(6.0 * pop, 0.95 * pop, 1);
    }
    // satellite jitter while flagged
    const jit = alarm * Math.max(0, 1 - (lf - S7_FALSE_FIRE) / 14);
    sat.position.set(SAT.x + Math.sin(lf * 2.4) * 0.035 * jit, SAT.y + Math.cos(lf * 2.9) * 0.025 * jit, SAT.z);
    // clouds drift a touch
    clouds.forEach((cl, i) => {
      cl.position.x = cloudBase[i].x + Math.sin(t * 0.8 + i * 1.7) * 0.045;
    });
  };

  return { group, update };
}
