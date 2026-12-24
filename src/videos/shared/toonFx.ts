import * as THREE from "three";

function createStarCanvas(rays = 8, halo = true): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, 512, 512);
  ctx.translate(256, 256);

  if (halo) {
    const g = ctx.createRadialGradient(0, 0, 20, 0, 0, 215);
    for (let k = 0; k <= 8; k++) {
      const u = k / 8;
      const a = 0.42 * (1 - u) * (1 - u) * (1 - u);
      g.addColorStop(u, `rgba(255,255,255,${a.toFixed(3)})`);
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 215, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "#ffffff";
  for (let k = 0; k < rays; k++) {
    const a = (2 * Math.PI * k) / rays;
    const len = k % 2 ? 128 : 250;
    const w = k % 2 ? 15 : 24;
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(len, 0);
    ctx.quadraticCurveTo(w * 1.3, w * 0.28, 0, w);
    ctx.lineTo(0, -w);
    ctx.quadraticCurveTo(w * 1.3, -w * 0.28, len, 0);
    ctx.fill();
    ctx.restore();
  }

  ctx.beginPath();
  ctx.arc(0, 0, halo ? 46 : 26, 0, Math.PI * 2);
  ctx.fill();
  return canvas;
}

/** Destello / glint estilo comic que activa el Bloom (portado de kit/fx.cpp) */
export class ToonStar {
  mesh: THREE.Mesh;
  private mat: THREE.MeshBasicMaterial;
  private dir = new THREE.Vector3();

  constructor(colorHex = "#fff4cc", rays = 8, halo = true) {
    const tex = new THREE.CanvasTexture(createStarCanvas(rays, halo));
    tex.colorSpace = THREE.SRGBColorSpace;
    const col = new THREE.Color(colorHex).multiplyScalar(6); // sobre blanco para que el Bloom lo ilumine
    this.mat = new THREE.MeshBasicMaterial({
      map: tex,
      color: col,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      fog: false,
      side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.mat);
    this.mesh.renderOrder = 9;
    this.mesh.userData.noInk = true;
    this.mesh.visible = false;
  }

  show(k: number, at: THREE.Vector3, size: number, cam: THREE.Camera, turnRad = 0) {
    const c = Math.max(0, Math.min(1, k));
    this.mesh.visible = c > 0.01;
    if (!this.mesh.visible) return;
    this.mat.opacity = Math.min(1, c * 1.6);
    this.mesh.scale.setScalar(size * (0.45 + 0.55 * c));
    // 5 cm hacia la cámara para que no se corte con el objeto detrás
    this.dir.subVectors(cam.position, at).normalize();
    this.mesh.position.copy(at).addScaledVector(this.dir, 0.05);
    this.mesh.quaternion.copy(cam.quaternion);
    this.mesh.rotateZ(turnRad);
  }
}

export type PigeonSpot = {
  x: number;
  y: number;
  z: number;
  turn?: number;
  pale?: boolean;
};

function createPigeonCanvas(pale: boolean, wingOpen: boolean): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext("2d")!;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const ink = "#241726";
  const coat = pale ? "#6a6c7a" : "#3b4258";
  const cover = pale ? "#565866" : "#4a536d";
  const leg = "#c0492f";

  // Patas
  ctx.strokeStyle = leg;
  ctx.lineWidth = 7;
  for (const dx of [-10, 10]) {
    ctx.beginPath();
    ctx.moveTo(120 + dx, 128);
    ctx.lineTo(122 + dx, 166);
    ctx.stroke();
  }

  // Alas abiertas en vuelo o recogidas
  if (wingOpen) {
    ctx.fillStyle = cover;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 7;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(124, 108 + dir * 34, 58, 18, dir * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Cuerpo + cola
  ctx.fillStyle = "#1c1d2a";
  ctx.beginPath();
  ctx.ellipse(76, 118, 34, 13, 0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = coat;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.ellipse(122, 114, 46, 28, 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (!wingOpen) {
    ctx.fillStyle = cover;
    ctx.beginPath();
    ctx.ellipse(116, 112, 32, 15, 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Cuello, cabeza y pico
  ctx.fillStyle = "#1f4a42";
  ctx.beginPath();
  ctx.arc(154, 96, 18, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = coat;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(166, 76, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#2a2630";
  ctx.beginPath();
  ctx.moveTo(182, 72);
  ctx.lineTo(204, 79);
  ctx.lineTo(182, 85);
  ctx.closePath();
  ctx.fill();

  // Ojo
  ctx.fillStyle = "#d8d6d2";
  ctx.beginPath();
  ctx.arc(171, 73, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#0d0c12";
  ctx.beginPath();
  ctx.arc(173, 73, 2.6, 0, Math.PI * 2);
  ctx.fill();

  return canvas;
}

type BirdInstance = {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  foot: THREE.Vector3;
  turn: number;
  phase: number;
  angle: number;
};

/** Bandada de palomas con picoteo, reacción en cascada y despegue (portado de city_life.cpp) */
export class ToonPigeonFlock {
  group = new THREE.Group();
  private birds: BirdInstance[] = [];
  private texGroundPale: THREE.CanvasTexture;
  private texGroundDark: THREE.CanvasTexture;
  private texFlyPale: THREE.CanvasTexture;
  private texFlyDark: THREE.CanvasTexture;

  constructor(spots: PigeonSpot[], seed = 1) {
    this.group.userData.noInk = true;

    const makeTex = (pale: boolean, fly: boolean) => {
      const t = new THREE.CanvasTexture(createPigeonCanvas(pale, fly));
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    this.texGroundPale = makeTex(true, false);
    this.texGroundDark = makeTex(false, false);
    this.texFlyPale = makeTex(true, true);
    this.texFlyDark = makeTex(false, true);

    const geo = new THREE.PlaneGeometry(0.95, 0.72);
    spots.forEach((s, i) => {
      const pale = s.pale ?? i % 3 === 1;
      const mat = new THREE.MeshBasicMaterial({
        map: pale ? this.texGroundPale : this.texGroundDark,
        transparent: true,
        alphaTest: 0.4,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.userData.noInk = true;
      const phase = ((seed * 53 + i * 19) % 30) / 10;
      const angle = Math.PI / 2 + 0.7 * Math.sin(i * 2.0 + 0.8);
      this.group.add(mesh);
      this.birds.push({
        mesh,
        mat,
        foot: new THREE.Vector3(s.x, s.y, s.z),
        turn: s.turn ?? (i % 2 === 0 ? 0.4 : -0.5),
        phase,
        angle,
      });
    });
  }

  /** Actualiza picoteo en tierra o despegue con aleteo tras `scareAtSec` */
  update(timeSec: number, scareAtSec: number, cam: THREE.Camera) {
    this.birds.forEach((b, k) => {
      const up = timeSec - scareAtSec - 0.04 * k;
      const pale = k % 3 === 1;

      if (up <= 0) {
        const s = Math.floor(timeSec * 15) / 15 + b.phase;
        const c = s % 1.7;
        const peck = c < 0.9 ? Math.pow(Math.abs(Math.sin((c / 0.9) * Math.PI * 2)), 0.6) : 0;
        const headYaw = c < 0.9 ? 0 : 0.35 * Math.sin(Math.floor(s * 4) * 2.4);

        b.mat.map = pale ? this.texGroundPale : this.texGroundDark;
        b.mesh.position.set(b.foot.x, b.foot.y + 0.34 - peck * 0.09, b.foot.z);
        b.mesh.lookAt(cam.position.x, b.mesh.position.y, cam.position.z);
        b.mesh.rotation.z += headYaw - peck * 0.25;
        b.mesh.scale.set(b.turn >= 0 ? 1 : -1, 1, 1);
        return;
      }

      const air = Math.max(0, up - 0.066);
      const beat = Math.cos(air * Math.PI * 2 * 9);
      const dist = 1.2 * air + 2.2 * air * air;
      const lift = 2.6 * air + 0.8 * air * air;

      b.mat.map = up > 0.12 ? (pale ? this.texFlyPale : this.texFlyDark) : (pale ? this.texGroundPale : this.texGroundDark);
      b.mesh.position.set(
        b.foot.x + Math.cos(b.angle) * dist,
        b.foot.y + 0.34 + lift + beat * 0.06,
        b.foot.z - Math.sin(b.angle) * dist
      );
      b.mesh.lookAt(cam.position.x, b.mesh.position.y, cam.position.z);
      b.mesh.scale.set(Math.cos(b.angle) >= 0 ? 1 : -1, 1 + beat * 0.18, 1);
    });
  }
}
