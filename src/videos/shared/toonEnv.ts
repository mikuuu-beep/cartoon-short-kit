import * as THREE from "three";

export const makeToonMat = (color: string | number) => new THREE.MeshToonMaterial({ color });

export function createSkyTexture(top: string, hor: string) {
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

export function createRoadTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#d5c7b2";
  ctx.fillRect(0, 0, 256, 512);

  // Adoquines / juntas sutiles
  ctx.strokeStyle = "rgba(36, 23, 38, 0.14)";
  ctx.lineWidth = 3;
  for (let y = 0; y < 512; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
    for (let x = (y / 64) % 2 === 0 ? 0 : 32; x < 256; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 64);
      ctx.stroke();
    }
  }
  // Línea central discontinua
  ctx.fillStyle = "#f8f4ec";
  for (let y = 16; y < 512; y += 96) {
    ctx.fillRect(122, y, 12, 48);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 16);
  return tex;
}

export function createGrassTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#88be65";
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = "#7cb359";
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(0, i * 44, 256, 20);
  }
  // Pequeños mechones
  ctx.fillStyle = "#6ca04d";
  for (let i = 0; i < 24; i++) {
    const x = (i * 73) % 250;
    const y = (i * 119) % 250;
    ctx.fillRect(x, y, 6, 12);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(18, 18);
  return tex;
}

export function makeStreetLamp(x: number, z: number, side: 1 | -1) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 4.4, 8), makeToonMat("#3a3242"));
  pole.position.y = 2.2;
  pole.castShadow = true;

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.1, 0.1), makeToonMat("#3a3242"));
  arm.position.set(-side * 0.42, 4.3, 0);

  const globe = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 12, 10),
    new THREE.MeshBasicMaterial({ color: "#fff6cc" })
  );
  globe.position.set(-side * 0.85, 4.18, 0);
  globe.userData.noInk = true;

  g.add(pole, arm, globe);
  g.position.set(x, 0, z);
  return g;
}

export function makeBush(x: number, z: number, scale = 1) {
  const g = new THREE.Group();
  const m1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65, 0), makeToonMat("#4f8d4a"));
  const m2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.48, 0), makeToonMat("#64a558"));
  m2.position.set(0.42, -0.1, 0.1);
  g.add(m1, m2);
  g.position.set(x, 0.35 * scale, z);
  g.scale.setScalar(scale);
  return g;
}

export function makeBench(x: number, z: number, rotY = 0) {
  const g = new THREE.Group();
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 0.52), makeToonMat("#a6704b"));
  seat.position.y = 0.55;
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.5, 0.1), makeToonMat("#8f5d3c"));
  back.position.set(0, 0.88, -0.22);
  for (const lx of [-0.55, 0.55]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.55, 0.45), makeToonMat("#3a3242"));
    leg.position.set(lx, 0.27, 0);
    g.add(leg);
  }
  g.add(seat, back);
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  return g;
}

export function makeCloud(x: number, y: number, z: number, scale = 1) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: "#f8fafc", fog: false });
  const parts: Array<[number, number, number, number]> = [
    [0, 0, 0, 2.1], [-1.7, -0.3, 0, 1.5], [1.8, -0.35, 0, 1.4], [0.6, 0.7, 0, 1.3],
  ];
  for (const [px, py, pz, r] of parts) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat);
    s.position.set(px, py, pz);
    s.userData.noInk = true;
    g.add(s);
  }
  g.position.set(x, y, z);
  g.scale.setScalar(scale);
  return g;
}

export function makeTree(x: number, z: number, scale = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 2.2, 8), makeToonMat("#7c5339"));
  trunk.position.y = 1.1;
  trunk.castShadow = true;
  const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.45, 0), makeToonMat("#5f9e52"));
  crown.position.y = 2.9;
  crown.castShadow = true;
  g.add(trunk, crown);
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);
  return g;
}

export function makeBuilding(x: number, z: number, w: number, h: number, d: number, color: string) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), makeToonMat(color));
  body.position.y = h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.38, d + 0.3), makeToonMat("#4d4354"));
  roof.position.y = h + 0.19;
  g.add(roof);

  // Toldo / puerta abajo para dar escala humana
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.5, 0.1), makeToonMat("#5c4033"));
  door.position.set(0, 0.75, d / 2 + 0.03);
  g.add(door);

  const awning = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.2, 0.65), makeToonMat("#e11d48"));
  awning.position.set(0, 1.65, d / 2 + 0.28);
  awning.rotation.x = 0.2;
  g.add(awning);

  const winMat = makeToonMat("#dbeafe");
  const rows = Math.max(2, Math.floor((h - 1.4) / 1.75));
  for (let r = 0; r < rows; r++) {
    for (const wx of [-w * 0.24, w * 0.24]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.78, 0.08), winMat);
      win.position.set(wx, 2.55 + r * 1.55, d / 2 + 0.02);
      g.add(win);
    }
  }
  g.position.set(x, 0, z);
  return g;
}

export function makeDistantHills() {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: "#8baec9", fog: true });
  for (let i = 0; i < 6; i++) {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(18 + (i % 3) * 7, 16, 12), mat);
    hill.position.set(-48 + i * 20, -6, -86 - (i % 2) * 14);
    hill.scale.set(1.5, 0.85, 1.0);
    hill.userData.noInk = true;
    g.add(hill);
  }
  return g;
}
