// Mundo 3D modular de "MostWanted30Days" (1920x1080, 30 fps, 15600 frames).
// TODAS las CanvasTexture se crean una sola vez en constructor() (cero asignaciones en update()).
// Iluminación fría/azul cinematográfica legible en exteriores y cálida/ámbar
// ÚNICAMENTE en el Capítulo 5 (Rosa).
import * as THREE from "three";
import { ToonStar } from "../shared/toonFx";
import {
  CH1_TRUCK_OPEN_FROM,
  CH1_TRUCK_OPEN_TO,
  CH1_TV_HEADLINE_FROM,
  CH4_ROAD_FROM,
  CH6_BREACH_FRAME,
  FPS,
  phaseAt,
  ramp,
  type PhaseId,
} from "./story";

function makeCanvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  draw(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Micrograno procedural sutil para asfalto, concreto, paredes y madera. */
function makeNoiseTexture(baseHex: string, variance = 14, repeat = 4): THREE.CanvasTexture {
  const base = new THREE.Color(baseHex);
  const r0 = Math.round(base.r * 255);
  const g0 = Math.round(base.g * 255);
  const b0 = Math.round(base.b * 255);

  const tex = makeCanvasTexture(128, 128, (ctx, w, h) => {
    const img = ctx.createImageData(w, h);
    let seed = (r0 * 73856093) ^ (g0 * 19349663) ^ (b0 * 83492791);
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < img.data.length; i += 4) {
      const d = (rand() - 0.5) * 2 * variance;
      img.data[i] = Math.max(0, Math.min(255, r0 + d));
      img.data[i + 1] = Math.max(0, Math.min(255, g0 + d));
      img.data[i + 2] = Math.max(0, Math.min(255, b0 + d));
      img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  return tex;
}

/** Textura de fachada con cuadrícula de ventanas encendidas y apagadas. */
function makeBuildingFacadeTexture(
  baseHex: string,
  windowLitHex: string,
  windowWarmHex = "#f2cf94"
): THREE.CanvasTexture {
  return makeCanvasTexture(256, 384, (ctx, w, h) => {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);
    const cols = 4;
    const rows = 6;
    const padX = 20;
    const padY = 22;
    const winW = (w - padX * (cols + 1)) / cols;
    const winH = (h - padY * (rows + 1)) / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const lit = (r * 7 + c * 3) % 3 !== 0;
        if (lit) {
          ctx.fillStyle = (r + c) % 4 === 0 ? windowWarmHex : windowLitHex;
        } else {
          ctx.fillStyle = "#182130";
        }
        ctx.fillRect(
          padX + c * (winW + padX),
          padY + r * (winH + padY),
          winW,
          winH
        );
      }
    }
  });
}

/** Cúpula de cielo nocturno con gradiente suave + estrellas nítidas THREE.Points. */
function makeSkyDome(topHex: string, horizonHex: string): THREE.Group {
  const group = new THREE.Group();
  const tex = makeCanvasTexture(512, 256, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, topHex);
    grad.addColorStop(0.55, horizonHex);
    grad.addColorStop(1, horizonHex);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  });

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(42, 24, 16),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false })
  );
  group.add(dome);

  // Estrellas nítidas usando THREE.Points en la mitad superior
  const count = 80;
  const positions = new Float32Array(count * 3);
  let s = 1337;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < count; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = rand() * (Math.PI * 0.42);
    const r = 40;
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi);
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starsGeo = new THREE.BufferGeometry();
  starsGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const starsMat = new THREE.PointsMaterial({
    color: "#dce8ff",
    size: 1.2,
    sizeAttenuation: false,
    transparent: true,
    opacity: 0.65,
    fog: false,
    depthWrite: false,
  });
  group.add(new THREE.Points(starsGeo, starsMat));

  return group;
}

function mkStd(color: string, roughness = 0.85, metalness = 0.08): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    flatShading: true,
  });
}

function mkEmissive(
  color: string,
  emissive: string,
  intensity = 1.0,
  roughness = 0.4
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    emissive,
    emissiveIntensity: intensity,
    roughness,
    metalness: 0.1,
    flatShading: true,
  });
}

export class MostWantedWorld {
  root = new THREE.Group();

  private stages: Record<PhaseId, THREE.Group>;
  private ambient: THREE.AmbientLight;
  private hemi: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private fillPoint: THREE.PointLight;
  private policeRed: THREE.PointLight;
  private policeBlue: THREE.PointLight;

  // Props animados
  private introPhone: THREE.Group;
  private ch1SignalTubes: THREE.Mesh[] = [];
  private ch1TruckDoorL: THREE.Group;
  private ch1TruckDoorR: THREE.Group;
  private ch1TruckGroup: THREE.Group;
  private ch1TvWall: THREE.Group;
  private ch2CamPivot: THREE.Group;
  private ch4MapGroup: THREE.Group;
  private ch4RoadGroup: THREE.Group;
  private ch4MapTiles: { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial; threshold: number }[] = [];
  private ch4RadarRing: THREE.Mesh;
  private ch5RainDrops: { mesh: THREE.Mesh; baseY: number; speed: number; phase: number }[] = [];
  private ch5SteamWisps: THREE.Mesh[] = [];
  private ch6ScreenGlow: THREE.PointLight;
  private ch6WindowPane: THREE.Mesh;
  private ch6BreachBeam: THREE.Mesh;
  private outroDots: { mesh: THREE.Mesh; halo: THREE.Mesh; angle: number; baseR: number }[] = [];
  private alertStar: ToonStar;

  constructor() {
    // ------------------------------------------------------------------
    // Rig de iluminación compartido (se ajusta por capítulo en update)
    // ------------------------------------------------------------------
    this.ambient = new THREE.AmbientLight("#6c86ad", 0.85);
    this.hemi = new THREE.HemisphereLight("#7fa6de", "#273245", 0.85);
    this.keyLight = new THREE.DirectionalLight("#cce0ff", 1.45);
    this.keyLight.position.set(5, 8, 6);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);

    this.rimLight = new THREE.DirectionalLight("#ff473d", 0.75);
    this.rimLight.position.set(-5, 4, -5);

    this.fillPoint = new THREE.PointLight("#6fa8ff", 0.85, 14, 1.5);
    this.fillPoint.position.set(0, 2.2, 1.5);

    this.policeRed = new THREE.PointLight("#e61919", 0, 14, 1.4);
    this.policeRed.position.set(-1.6, 2.1, -2.5);
    this.policeBlue = new THREE.PointLight("#1a62ff", 0, 14, 1.4);
    this.policeBlue.position.set(1.6, 2.1, -2.5);

    this.root.add(
      this.ambient,
      this.hemi,
      this.keyLight,
      this.rimLight,
      this.fillPoint,
      this.policeRed,
      this.policeBlue
    );

    this.alertStar = new ToonStar("#ff5a45", 8, true);
    this.root.add(this.alertStar.mesh);

    // ------------------------------------------------------------------
    // Escenarios por fase
    // ------------------------------------------------------------------
    this.stages = {
      intro: new THREE.Group(),
      ch1: new THREE.Group(),
      ch2: new THREE.Group(),
      ch3: new THREE.Group(),
      ch4: new THREE.Group(),
      ch5: new THREE.Group(),
      ch6: new THREE.Group(),
      outro: new THREE.Group(),
    };
    Object.values(this.stages).forEach((g) => {
      g.visible = false;
      this.root.add(g);
    });

    this.introPhone = this.buildIntro(this.stages.intro);

    const ch1Built = this.buildCh1(this.stages.ch1);
    this.ch1TruckDoorL = ch1Built.doorL;
    this.ch1TruckDoorR = ch1Built.doorR;
    this.ch1TruckGroup = ch1Built.truckGroup;
    this.ch1TvWall = ch1Built.tvWall;

    this.ch2CamPivot = this.buildCh2(this.stages.ch2);
    this.buildCh3(this.stages.ch3);

    const ch4Built = this.buildCh4(this.stages.ch4);
    this.ch4MapGroup = ch4Built.mapGroup;
    this.ch4RoadGroup = ch4Built.roadGroup;
    this.ch4RadarRing = ch4Built.radarRing;

    this.buildCh5(this.stages.ch5);

    const ch6Built = this.buildCh6(this.stages.ch6);
    this.ch6ScreenGlow = ch6Built.screenGlow;
    this.ch6WindowPane = ch6Built.windowPane;
    this.ch6BreachBeam = ch6Built.breachBeam;

    this.buildOutro(this.stages.outro);
  }

  private addTexturedGround(parent: THREE.Group, color: string, size = 36, repeat = 6) {
    const tex = makeNoiseTexture(color, 11, repeat);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, metalness: 0.04 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    parent.add(floor);
  }

  // ---------------------------------------------------------------------------
  // INTRO: cielo estrellado, charcos brillantes, bolardos, farolas despejadas y celular detallado
  // ---------------------------------------------------------------------------
  private buildIntro(g: THREE.Group): THREE.Group {
    g.add(makeSkyDome("#0c1424", "#1d2c42"));
    this.addTexturedGround(g, "#222a38", 40, 8);

    // Bordillo de acera y marcas viales
    const curbTex = makeNoiseTexture("#3b4557", 10, 4);
    const curb = new THREE.Mesh(
      new THREE.BoxGeometry(28, 0.14, 4.6),
      new THREE.MeshStandardMaterial({ map: curbTex, roughness: 0.88 })
    );
    curb.position.set(0, 0.07, -3.5);
    curb.receiveShadow = true;
    g.add(curb);

    const dashMat = mkStd("#cfd8e6", 0.8);
    for (let x = -10; x <= 10; x += 2.6) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.14), dashMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(x, 0.02, 1.3);
      g.add(dash);
    }

    // 2 charcos oscuros brillantes que reflejan las pantallas sin parecer agujeros
    const puddleMat = new THREE.MeshStandardMaterial({
      color: "#223047",
      roughness: 0.12,
      metalness: 0.08,
      transparent: true,
      opacity: 0.48,
    });
    const p1 = new THREE.Mesh(new THREE.CircleGeometry(0.95, 20), puddleMat);
    p1.rotation.x = -Math.PI / 2;
    p1.scale.set(1.4, 0.75, 1);
    p1.position.set(-1.35, 0.016, 0.65);
    const p2 = new THREE.Mesh(new THREE.CircleGeometry(0.75, 20), puddleMat);
    p2.rotation.x = -Math.PI / 2;
    p2.scale.set(1.3, 0.7, 1);
    p2.position.set(1.85, 0.016, 0.25);
    g.add(p1, p2);

    // 2 bolardos y papelera urbana
    const bollardMat = mkStd("#384354", 0.7, 0.25);
    for (const bx of [-2.8, 2.9]) {
      const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.78, 8), bollardMat);
      bol.position.set(bx, 0.45, -1.4);
      g.add(bol);
    }
    const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.19, 0.72, 8), mkStd("#2a3240", 0.78));
    bin.position.set(4.1, 0.44, -1.55);
    g.add(bin);

    // Fachada procedural de edificios con ventanas
    const buildingMat = new THREE.MeshStandardMaterial({
      map: makeBuildingFacadeTexture("#2e3a4f", "#7cb3eb"),
      roughness: 0.84,
      metalness: 0.08,
    });

    const screenTex = makeCanvasTexture(512, 256, (ctx, w, h) => {
      ctx.fillStyle = "#2b0305";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#ff2b2b";
      ctx.lineWidth = 10;
      ctx.strokeRect(12, 12, w - 24, h - 24);
      ctx.fillStyle = "#ff3b2c";
      ctx.font = "900 58px Arial";
      ctx.textAlign = "center";
      ctx.fillText("ALERTA GLOBAL", w / 2, h / 2 - 12, w - 56);
      ctx.fillStyle = "#ffd6d2";
      ctx.font = "700 30px Arial";
      ctx.fillText("SE BUSCA · RECOMPENSA ACTIVA", w / 2, h / 2 + 44, w - 56);
    });

    const buildingCoords: [number, number, number, number][] = [
      [-5.2, 3.6, -5.0, 2.8],
      [0.0, 4.2, -6.2, 3.6],
      [5.4, 3.4, -4.8, 2.6],
    ];
    for (const [x, h, z, w] of buildingCoords) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 1.8), buildingMat);
      b.position.set(x, h / 2, z);
      b.castShadow = true;
      b.receiveShadow = true;
      g.add(b);

      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(w * 0.82, 1.15),
        new THREE.MeshBasicMaterial({ map: screenTex })
      );
      screen.position.set(x, Math.min(h - 1.2, 2.45), z + 0.92);
      g.add(screen);
    }

    // Siluetas urbanas lejanas en el horizonte
    const farMat = mkStd("#192336", 0.95);
    const farBuildings: [number, number, number, number][] = [
      [-10.5, 5.4, -12.0, 3.2],
      [-5.6, 4.6, -13.5, 2.8],
      [-2.2, 6.8, -13.2, 3.4],
      [2.8, 6.0, -12.6, 3.0],
      [7.4, 5.2, -13.0, 3.1],
      [11.2, 4.4, -11.5, 3.0],
    ];
    for (const [x, h, z, w] of farBuildings) {
      const fb = new THREE.Mesh(new THREE.BoxGeometry(w, h, 2.0), farMat);
      fb.position.set(x, h / 2, z);
      g.add(fb);
    }

    // Farolas despejadas hacia los bordes exteriores (sin tapar "ALERTA GLOBAL")
    const lampMat = mkStd("#384457", 0.65, 0.3);
    const globeMat = mkEmissive("#d8e8ff", "#9cc2ff", 1.8, 0.25);
    for (const lx of [-6.4, 3.6]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 3.5, 6), lampMat);
      pole.position.set(lx, 1.75, -1.65);
      g.add(pole);

      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), globeMat);
      globe.position.set(lx, 3.55, -1.65);
      g.add(globe);

      const lampLight = new THREE.PointLight("#9fc4ff", 1.2, 8, 1.6);
      lampLight.position.set(lx, 3.3, -1.4);
      g.add(lampLight);
    }

    // Celular detallado: chasis oscuro + cara frontal emisiva roja con líneas de alerta
    const phoneGroup = new THREE.Group();
    phoneGroup.position.set(-0.26, 1.18, 0.35);
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.21, 0.022), mkStd("#12151c", 0.5, 0.3));
    phoneGroup.add(chassis);

    const phoneScreenTex = makeCanvasTexture(128, 224, (ctx, w, h) => {
      ctx.fillStyle = "#240305";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#ff2929";
      ctx.lineWidth = 8;
      ctx.strokeRect(8, 8, w - 16, h - 16);
      ctx.fillStyle = "#ff2929";
      ctx.fillRect(22, 34, w - 44, 24);
      ctx.fillStyle = "#ffd6d2";
      ctx.fillRect(22, 78, w - 44, 10);
      ctx.fillRect(22, 100, w - 58, 10);
      ctx.fillStyle = "#ff3b2c";
      ctx.fillRect(22, 146, w - 44, 34);
    });
    const screenFront = new THREE.Mesh(
      new THREE.PlaneGeometry(0.095, 0.185),
      new THREE.MeshBasicMaterial({ map: phoneScreenTex })
    );
    screenFront.position.set(0, 0, 0.013);
    phoneGroup.add(screenFront);
    g.add(phoneGroup);

    return phoneGroup;
  }

  // ---------------------------------------------------------------------------
  // CAP 1: antenas con tubos rojos vibrantes + camión detallado con luz interior + TVs
  // ---------------------------------------------------------------------------
  private buildCh1(g: THREE.Group) {
    g.add(makeSkyDome("#0c1424", "#1b2940"));
    this.addTexturedGround(g, "#232b38", 40, 8);

    const roadTex = makeNoiseTexture("#2d3645", 10, 5);
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 6.2),
      new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.92 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.01, -2.5);
    road.receiveShadow = true;
    g.add(road);

    const stripeMat = mkStd("#cad4e3", 0.85);
    for (let x = -10; x <= 10; x += 2.6) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.12), stripeMat);
      s.rotation.x = -Math.PI / 2;
      s.position.set(x, 0.02, -2.5);
      g.add(s);
    }

    // Edificios de fondo con textura de fachada
    const bgMat = new THREE.MeshStandardMaterial({
      map: makeBuildingFacadeTexture("#212c3f", "#6ca6de"),
      roughness: 0.9,
    });
    const bgList: [number, number, number, number][] = [
      [-8.5, 4.4, -10.5, 3.6],
      [-3.0, 5.2, -11.5, 3.8],
      [3.2, 4.8, -11.0, 3.6],
      [8.6, 4.1, -10.2, 3.2],
    ];
    for (const [x, h, z, w] of bgList) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 2.2), bgMat);
      b.position.set(x, h / 2, z);
      g.add(b);
    }

    // Antenas con crucetas y tubos rojos vibrantes (#ff2929) anclados al celular/mano derecha
    const towerPositions: [number, number][] = [
      [-4.2, -5.5],
      [4.2, -5.2],
      [0.2, -7.2],
    ];
    const tubeMat = new THREE.MeshBasicMaterial({ color: "#ff2929" });
    for (const [x, z] of towerPositions) {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.18, 6.2, 6),
        mkStd("#414d61", 0.65, 0.4)
      );
      pole.position.set(x, 3.1, z);
      g.add(pole);

      for (const cy of [2.4, 4.2, 5.5]) {
        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(1.1 - cy * 0.08, 0.09, 0.09),
          mkStd("#5a6982", 0.6, 0.4)
        );
        bar.position.set(x, cy, z);
        g.add(bar);
      }

      const beacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 8, 6),
        new THREE.MeshBasicMaterial({ color: "#ff2929" })
      );
      beacon.position.set(x, 6.3, z);
      g.add(beacon);

      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(-0.22, 1.16, 0.34),
        new THREE.Vector3(x * 0.45, 4.4, z * 0.45),
        new THREE.Vector3(x, 6.1, z)
      );
      const tubeMesh = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 24, 0.015, 6, false),
        tubeMat
      );
      g.add(tubeMesh);
      this.ch1SignalTubes.push(tubeMesh);
    }

    // Camión de reparto low-poly con detalles completos
    const truckGroup = new THREE.Group();
    truckGroup.position.set(0, 0, -2.5);

    const cargoBody = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 2.0, 3.4),
      mkStd("#e4eaf2", 0.72)
    );
    cargoBody.position.set(0, 1.55, -1.7);
    cargoBody.castShadow = true;
    cargoBody.receiveShadow = true;
    truckGroup.add(cargoBody);

    // Tira reflectiva lateral
    const refMat = mkEmissive("#ff9d2e", "#ff771c", 0.65, 0.4);
    for (const sx of [-1.16, 1.16]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.09, 3.2), refMat);
      strip.position.set(sx, 0.78, -1.7);
      truckGroup.add(strip);
    }

    // Cabina delantera
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.52, 1.25), mkStd("#ced8e5", 0.72));
    cab.position.set(0, 1.28, -3.95);
    cab.castShadow = true;
    truckGroup.add(cab);

    const windshield = new THREE.Mesh(
      new THREE.PlaneGeometry(1.72, 0.62),
      mkEmissive("#1a2f4d", "#2a4c78", 0.65, 0.2)
    );
    windshield.position.set(0, 1.58, -4.59);
    windshield.rotation.y = Math.PI;
    truckGroup.add(windshield);

    const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.22, 0.22), mkStd("#3c4657", 0.6));
    frontBumper.position.set(0, 0.54, -4.56);
    truckGroup.add(frontBumper);

    const headlightMat = mkEmissive("#fff2c2", "#ffd57a", 2.6, 0.2);
    for (const hx of [-0.72, 0.72]) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.08), headlightMat);
      lamp.position.set(hx, 0.88, -4.59);
      truckGroup.add(lamp);
    }

    // Parachoques trasero, luces de freno rojas y placa blanca
    const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.2, 0.22), mkStd("#364052", 0.65));
    rearBumper.position.set(0, 0.48, 0.08);
    truckGroup.add(rearBumper);

    const brakeMat = mkEmissive("#ff2929", "#ff1f1f", 2.4, 0.25);
    for (const bx of [-0.88, 0.88]) {
      const brake = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.05), brakeMat);
      brake.position.set(bx, 0.48, 0.2);
      truckGroup.add(brake);
    }
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.04), mkStd("#f2f4f7", 0.6));
    plate.position.set(0, 0.48, 0.2);
    truckGroup.add(plate);

    // Interior oscuro + luz fría suave interior para resaltar las 9 cajas de yogur
    const interior = new THREE.Mesh(
      new THREE.BoxGeometry(2.05, 1.75, 0.04),
      mkStd("#1e2938", 0.9)
    );
    interior.position.set(0, 1.55, 0.02);
    truckGroup.add(interior);

    const cargoLight = new THREE.PointLight("#cbe6ff", 1.2, 4, 1.4);
    cargoLight.position.set(0, 2.25, 0.55);
    truckGroup.add(cargoLight);

    const yogurtTex = makeCanvasTexture(256, 128, (ctx, w, h) => {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#2b8ee6";
      ctx.fillRect(0, 0, w, 36);
      ctx.fillStyle = "#104c8a";
      ctx.font = "900 40px Arial";
      ctx.textAlign = "center";
      ctx.fillText("YOGUR", w / 2, 88, w - 28);
    });
    const crateMat = new THREE.MeshStandardMaterial({
      map: yogurtTex,
      roughness: 0.52,
      emissive: "#223b57",
      emissiveIntensity: 0.2,
    });
    for (let row = 0; row < 3; row++) {
      for (let col = -1; col <= 1; col++) {
        const crate = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 0.16), crateMat);
        crate.position.set(col * 0.62, 0.96 + row * 0.45, 0.12);
        truckGroup.add(crate);
      }
    }

    // Puertas traseras articuladas con bisagras y manija
    const doorGeo = new THREE.BoxGeometry(1.08, 1.88, 0.08);
    const doorMat = mkStd("#d6dee8", 0.7);
    const metalMat = mkStd("#3c4657", 0.5, 0.5);

    const doorL = new THREE.Group();
    doorL.position.set(-1.1, 1.55, 0.25);
    const doorLMesh = new THREE.Mesh(doorGeo, doorMat);
    doorLMesh.position.set(0.54, 0, 0);
    doorL.add(doorLMesh);
    for (const hy of [-0.62, 0.62]) {
      const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.12), metalMat);
      hinge.position.set(0.06, hy, 0.02);
      doorL.add(hinge);
    }
    const handleL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.08), metalMat);
    handleL.position.set(0.96, 0, 0.05);
    doorL.add(handleL);

    const doorR = new THREE.Group();
    doorR.position.set(1.1, 1.55, 0.25);
    const doorRMesh = new THREE.Mesh(doorGeo, doorMat);
    doorRMesh.position.set(-0.54, 0, 0);
    doorR.add(doorRMesh);
    for (const hy of [-0.62, 0.62]) {
      const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.12), metalMat);
      hinge.position.set(-0.06, hy, 0.02);
      doorR.add(hinge);
    }
    const handleR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.08), metalMat);
    handleR.position.set(-0.96, 0, 0.05);
    doorR.add(handleR);

    truckGroup.add(doorL, doorR);

    // Ruedas y rines
    const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.28, 10);
    wheelGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.31, 8);
    rimGeo.rotateZ(Math.PI / 2);
    const wheelMat = mkStd("#262c36", 0.92);
    const rimMat = mkStd("#8fa0b5", 0.45, 0.45);
    for (const wx of [-1.18, 1.18]) {
      for (const wz of [-0.9, -2.7, -3.95]) {
        const w = new THREE.Mesh(wheelGeo, wheelMat);
        w.position.set(wx, 0.42, wz);
        truckGroup.add(w);
        const rim = new THREE.Mesh(rimGeo, rimMat);
        rim.position.set(wx, 0.42, wz);
        truckGroup.add(rim);
      }
    }
    g.add(truckGroup);

    // Muro de TVs para el cierre del Capítulo 1
    const tvWall = new THREE.Group();
    tvWall.position.set(0, 0, -3.8);
    const tvTex = makeCanvasTexture(640, 320, (ctx, w, h) => {
      ctx.fillStyle = "#0b111d";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#d92626";
      ctx.fillRect(0, h - 98, w, 98);
      ctx.fillStyle = "#f2f5fa";
      ctx.font = "900 32px Arial";
      ctx.textAlign = "center";
      ctx.fillText("ÚLTIMA HORA", w / 2, h - 130, w - 48);
      ctx.font = "700 26px Arial";
      ctx.fillText("El sospechoso no está.", w / 2, h - 58, w - 48);
      ctx.fillText("Pero encontramos sus fotos", w / 2, h - 22, w - 48);
      ctx.fillStyle = "#3a4f6b";
      ctx.beginPath();
      ctx.arc(w / 2, 105, 58, 0, Math.PI * 2);
      ctx.fill();
    });
    const tvMat = new THREE.MeshBasicMaterial({ map: tvTex });
    for (let rx = -1; rx <= 1; rx++) {
      for (let ry = 0; ry < 2; ry++) {
        const frameBox = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.25, 0.16), mkStd("#232a36", 0.7));
        frameBox.position.set(rx * 2.35, 1.15 + ry * 1.42, 0);
        tvWall.add(frameBox);
        const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.94, 1.08), tvMat);
        pane.position.set(rx * 2.35, 1.15 + ry * 1.42, 0.09);
        tvWall.add(pane);
      }
    }
    tvWall.visible = false;
    g.add(tvWall);

    return { doorL, doorR, truckGroup, tvWall };
  }

  // ---------------------------------------------------------------------------
  // CAP 2: ventanales con marcos/crucetas, cajero "CAJERO 24H" detallado y cono CCTV con gradiente
  // ---------------------------------------------------------------------------
  private buildCh2(g: THREE.Group): THREE.Group {
    g.add(makeSkyDome("#0c1424", "#1b283d"));
    this.addTexturedGround(g, "#242c3a", 40, 8);

    const sidewalkTex = makeNoiseTexture("#3a4354", 10, 4);
    const sidewalk = new THREE.Mesh(
      new THREE.BoxGeometry(18, 0.12, 3.2),
      new THREE.MeshStandardMaterial({ map: sidewalkTex, roughness: 0.9 })
    );
    sidewalk.position.set(0, 0.06, -0.8);
    sidewalk.receiveShadow = true;
    g.add(sidewalk);

    const crosswalkMat = mkStd("#cad4e3", 0.85);
    for (let i = -2; i <= 2; i++) {
      const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 2.2), crosswalkMat);
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(i * 1.05 + 0.5, 0.02, 2.1);
      g.add(stripe);
    }

    // Pared de fondo texturizada
    const wallTex = makeNoiseTexture("#3a4860", 9, 4);
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(16, 5.2, 1),
      new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.9 })
    );
    wall.position.set(0, 2.6, -2.5);
    wall.receiveShadow = true;
    g.add(wall);

    const fascia = new THREE.Mesh(new THREE.BoxGeometry(16.2, 0.32, 1.16), mkStd("#263142", 0.8));
    fascia.position.set(0, 4.9, -2.48);
    const baseboard = new THREE.Mesh(new THREE.BoxGeometry(16.2, 0.45, 1.12), mkStd("#263142", 0.85));
    baseboard.position.set(0, 0.22, -2.48);
    g.add(fascia, baseboard);

    // Dos ventanales oscuros con marcos y crucetas interiores
    const winGlassMat = mkEmissive("#16253b", "#294b7a", 0.65, 0.15);
    const frameMat = mkStd("#1d2636", 0.8);
    for (const wx of [1.1, 4.0]) {
      const wPane = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.8), winGlassMat);
      wPane.position.set(wx, 2.3, -1.98);
      g.add(wPane);
      const top = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.08, 0.08), frameMat);
      top.position.set(wx, 3.2, -1.96);
      const bot = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.1, 0.14), frameMat);
      bot.position.set(wx, 1.4, -1.94);
      const left = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.86, 0.08), frameMat);
      left.position.set(wx - 1.06, 2.3, -1.96);
      const right = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.86, 0.08), frameMat);
      right.position.set(wx + 1.06, 2.3, -1.96);
      const crossH = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.05, 0.06), frameMat);
      crossH.position.set(wx, 2.3, -1.96);
      const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.8, 0.06), frameMat);
      crossV.position.set(wx, 2.3, -1.96);
      g.add(top, bot, left, right, crossH, crossV);
    }

    // Cajero rojo detallado ("CAJERO 24H", teclado inclinado, ranura y dispensador)
    const atmBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 2.15, 0.85),
      mkStd("#343e4f", 0.72)
    );
    atmBody.position.set(-1.6, 1.08, -1.65);
    atmBody.castShadow = true;
    g.add(atmBody);

    const signTex = makeCanvasTexture(384, 96, (ctx, w, h) => {
      ctx.fillStyle = "#b91c1c";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 44px Arial";
      ctx.textAlign = "center";
      ctx.fillText("CAJERO 24H", w / 2, 62, w - 32);
    });
    const atmCanopy = new THREE.Mesh(
      new THREE.BoxGeometry(1.25, 0.28, 0.98),
      mkStd("#b91c1c", 0.55)
    );
    atmCanopy.position.set(-1.6, 2.24, -1.58);
    g.add(atmCanopy);

    // Letrero frontal "CAJERO 24H" únicamente en la cara +Z (sin estirarse en los costados)
    const atmSignFront = new THREE.Mesh(
      new THREE.PlaneGeometry(1.22, 0.26),
      new THREE.MeshBasicMaterial({ map: signTex })
    );
    atmSignFront.position.set(-1.6, 2.24, -1.085);
    g.add(atmSignFront);

    const atmTex = makeCanvasTexture(384, 256, (ctx, w, h) => {
      ctx.fillStyle = "#450508";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#ff2e2e";
      ctx.lineWidth = 10;
      ctx.strokeRect(10, 10, w - 20, h - 20);
      ctx.fillStyle = "#ff453a";
      ctx.font = "900 40px Arial";
      ctx.textAlign = "center";
      ctx.fillText("CUENTA", w / 2, h / 2 - 14, w - 48);
      ctx.fillText("BLOQUEADA", w / 2, h / 2 + 38, w - 48);
    });
    const atmScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.86, 0.58),
      new THREE.MeshBasicMaterial({ map: atmTex })
    );
    atmScreen.position.set(-1.6, 1.54, -1.21);
    g.add(atmScreen);

    // Teclado inclinado, ranura de tarjeta y dispensador en relieve
    const keypad = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.26), mkStd("#566275", 0.6));
    keypad.position.set(-1.74, 1.06, -1.16);
    keypad.rotation.x = 0.45;
    const cardSlot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.06), mkStd("#ff3b30", 0.5));
    cardSlot.position.set(-1.32, 1.12, -1.21);
    const dispenser = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 0.06), mkStd("#181e29", 0.7));
    dispenser.position.set(-1.6, 0.86, -1.21);
    g.add(keypad, cardSlot, dispenser);

    // Papelera urbana
    const bin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.18, 0.72, 8),
      mkStd("#2a3240", 0.78)
    );
    bin.position.set(-2.95, 0.42, -1.4);
    bin.castShadow = true;
    g.add(bin);

    const streetFill = new THREE.PointLight("#9ec4f5", 1.5, 10, 1.5);
    streetFill.position.set(0.2, 3.0, -0.4);
    g.add(streetFill);

    // Cámara de seguridad con cono CCTV usando alphaMap con gradiente vertical suave
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.08, 3.6, 6),
      mkStd("#4c5970", 0.6)
    );
    pole.position.set(2.4, 1.8, -1.8);
    g.add(pole);

    const pivot = new THREE.Group();
    pivot.position.set(2.4, 3.4, -1.8);
    const camBox = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.42), mkStd("#d5dce6", 0.5));
    camBox.position.set(0, 0, 0.18);
    pivot.add(camBox);

    const coneAlphaTex = makeCanvasTexture(64, 256, (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, "rgba(255,255,255,1.0)");
      grad.addColorStop(0.55, "rgba(255,255,255,0.42)");
      grad.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    });

    const coneGeo = new THREE.ConeGeometry(1.05, 3.2, 16, 1, true);
    coneGeo.translate(0, -1.6, 0);
    const coneMat = new THREE.MeshBasicMaterial({
      color: "#b8dcff",
      alphaMap: coneAlphaTex,
      transparent: true,
      opacity: 0.16,
      side: THREE.FrontSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.rotation.x = -Math.PI * 0.2;
    pivot.add(cone);

    g.add(pivot);
    return pivot;
  }

  // ---------------------------------------------------------------------------
  // CAP 3: cable catenario, toldos a franjas, mercancía variada y siluetas con celulares
  // ---------------------------------------------------------------------------
  private buildCh3(g: THREE.Group) {
    g.add(makeSkyDome("#101929", "#202f45"));
    this.addTexturedGround(g, "#1f2736", 40, 8);

    // Fachadas traseras con ventanas tenues entre la niebla
    const facadeMat = new THREE.MeshStandardMaterial({
      map: makeBuildingFacadeTexture("#242f42", "#4d6d94", "#8a7652"),
      roughness: 0.94,
    });
    for (let i = -2; i <= 2; i++) {
      const fb = new THREE.Mesh(new THREE.BoxGeometry(3.4, 4.6 + (i % 2) * 0.9, 1.5), facadeMat);
      fb.position.set(i * 3.8, 2.3, -8.5);
      g.add(fb);
    }

    // Puestos del mercado con toldos a franjas y frutas/bultos variados
    const awningPairs: [string, string][] = [
      ["#8f3333", "#c9b8a3"],
      ["#326e8f", "#c9d4de"],
      ["#a37b2c", "#d9ccb0"],
      ["#4b5a73", "#a3b1c2"],
    ];
    const postMat = mkStd("#495569", 0.78);
    const goodsColors = ["#9e4f3e", "#8a6d3b", "#4e7a52", "#786652", "#a88d52"];

    for (let i = 0; i < 4; i++) {
      const x = -4.8 + i * 3.2;
      const z = -3.8 - (i % 2) * 1.1;
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.0, 1.1), mkStd("#2d3647", 0.9));
      base.position.set(x, 0.5, z);
      g.add(base);

      for (const px of [-0.95, 0.95]) {
        for (const pz of [-0.5, 0.5]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.4, 0.08), postMat);
          post.position.set(x + px, 1.2, z + pz);
          g.add(post);
        }
      }

      const [c1, c2] = awningPairs[i];
      const awningTex = makeCanvasTexture(256, 128, (ctx, w, h) => {
        for (let sx = 0; sx < w; sx += 32) {
          ctx.fillStyle = (sx / 32) % 2 === 0 ? c1 : c2;
          ctx.fillRect(sx, 0, 32, h);
        }
      });
      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 0.12, 1.4),
        new THREE.MeshStandardMaterial({ map: awningTex, roughness: 0.85 })
      );
      awning.position.set(x, 2.38, z);
      awning.rotation.x = 0.2;
      g.add(awning);

      // Frutas / bultos variados sobre el mostrador
      for (let c = -1; c <= 1; c++) {
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.34), mkStd("#6e4f32", 0.9));
        box.position.set(x + c * 0.56, 1.12, z + 0.05);
        g.add(box);
        const mound = new THREE.Mesh(
          new THREE.SphereGeometry(0.14, 7, 5),
          mkStd(goodsColors[(i + c + 4) % goodsColors.length], 0.85)
        );
        mound.scale.set(1.2, 0.65, 1.0);
        mound.position.set(x + c * 0.56, 1.26, z + 0.05);
        g.add(mound);
      }
    }

    // Cable catenario oscuro uniendo las bombillas
    const bulbPts: THREE.Vector3[] = [];
    for (let b = 0; b < 9; b++) {
      const bx = -4.4 + b * 1.1;
      const by = 2.65 + Math.sin((b / 8) * Math.PI) * -0.22;
      bulbPts.push(new THREE.Vector3(bx, by + 0.08, -3.5));

      const isCyan = b % 2 === 0;
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 6, 6),
        mkEmissive(isCyan ? "#9fe3ff" : "#ffdba3", isCyan ? "#4cc4ff" : "#ffb85c", 1.8, 0.2)
      );
      bulb.position.set(bx, by, -3.5);
      g.add(bulb);
    }
    const cableCurve = new THREE.CatmullRomCurve3(bulbPts);
    const cableMesh = new THREE.Mesh(
      new THREE.TubeGeometry(cableCurve, 32, 0.015, 5, false),
      mkStd("#181e29", 0.9)
    );
    g.add(cableMesh);

    // Siluetas oscuras sujetando celulares (cero celulares flotantes aislados)
    const silMat = mkStd("#141923", 0.95);
    const phoneMat = mkEmissive("#ffd7c2", "#ff4a3a", 1.8);
    const phoneSilCoords: [number, number][] = [
      [-4.1, -3.7],
      [-2.2, -4.5],
      [2.1, -4.4],
      [3.9, -3.5],
    ];
    for (const [sx, sz] of phoneSilCoords) {
      const sil = new THREE.Group();
      sil.position.set(sx, 0, sz);
      sil.lookAt(0, 0, 0);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.35, 6), silMat);
      body.position.y = 0.68;
      const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 1), silMat);
      head.position.y = 1.54;
      const phone = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.2), phoneMat);
      phone.position.set(0.14, 1.18, 0.26);
      sil.add(body, head, phone);
      g.add(sil);
    }
  }

  // ---------------------------------------------------------------------------
  // CAP 4: mapa 3D con río/calles y radar animado + camino rural detallado
  // ---------------------------------------------------------------------------
  private buildCh4(g: THREE.Group) {
    g.add(makeSkyDome("#0b1424", "#18283f"));

    const mapGroup = new THREE.Group();
    const mapTex = makeCanvasTexture(512, 384, (ctx, w, h) => {
      ctx.fillStyle = "#182436";
      ctx.fillRect(0, 0, w, h);
      // Río sutil curvado
      ctx.strokeStyle = "#224a70";
      ctx.lineWidth = 26;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.72);
      ctx.bezierCurveTo(w * 0.3, h * 0.45, w * 0.65, h * 0.85, w, h * 0.38);
      ctx.stroke();
      // Líneas de calles
      ctx.strokeStyle = "#2e4666";
      ctx.lineWidth = 3;
      for (let x = 0; x <= w; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y <= h; y += 64) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
    });
    const mapBase = new THREE.Mesh(
      new THREE.BoxGeometry(10.2, 0.2, 8.2),
      new THREE.MeshStandardMaterial({ map: mapTex, roughness: 0.88 })
    );
    mapBase.position.set(0, -0.1, 0);
    mapGroup.add(mapBase);

    const tileGeo = new THREE.BoxGeometry(0.84, 0.22, 0.84);
    let idx = 0;
    for (let gx = -3; gx <= 3; gx++) {
      for (let gz = -2; gz <= 2; gz++) {
        const hScale = 0.6 + ((idx * 13) % 7) * 0.22;
        const mat = mkEmissive("#2f507a", "#4ec3ff", 1.25, 0.45);
        const tile = new THREE.Mesh(tileGeo, mat);
        tile.scale.set(1, hScale, 1);
        tile.position.set(gx * 1.28, (0.22 * hScale) / 2, gz * 1.28);
        mapGroup.add(tile);
        this.ch4MapTiles.push({
          mesh: tile,
          mat,
          threshold: (idx / 35) * 0.9,
        });
        idx++;
      }
    }

    // Anillo de radar animado sobre una de las zonas encendidas
    const radarRing = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 0.78, 32),
      new THREE.MeshBasicMaterial({
        color: "#6ad1ff",
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
      })
    );
    radarRing.rotation.x = -Math.PI / 2;
    radarRing.position.set(1.28, 0.28, 0);
    mapGroup.add(radarRing);
    g.add(mapGroup);

    // Camino rural oscuro
    const roadGroup = new THREE.Group();
    this.addTexturedGround(roadGroup, "#24332a", 40, 8);

    // Franjas de grava/tierra junto al asfalto
    const gravelMat = new THREE.MeshStandardMaterial({
      map: makeNoiseTexture("#3f3a32", 16, 4),
      roughness: 0.96,
    });
    for (const sx of [-2.05, 2.05]) {
      const shoulder = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 26), gravelMat);
      shoulder.rotation.x = -Math.PI / 2;
      shoulder.position.set(sx, 0.008, 0);
      roadGroup.add(shoulder);
    }

    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 26),
      new THREE.MeshStandardMaterial({ map: makeNoiseTexture("#353d4a", 12, 5), roughness: 0.94 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.y = 0.012;
    roadGroup.add(road);

    const centerLineMat = mkStd("#c5cedb", 0.85);
    for (let z = -10; z <= 8; z += 2.6) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 1.2), centerLineMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(0, 0.02, z);
      roadGroup.add(dash);
    }

    // Cerca de madera con alambre en el costado derecho
    const fenceMat = mkStd("#4f3a2a", 0.92);
    const wireMat = new THREE.LineBasicMaterial({ color: "#7f8c9c" });
    const fencePostsX = 2.65;
    for (let z = -8; z <= 4; z += 2.4) {
      const fp = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.0, 0.1), fenceMat);
      fp.position.set(fencePostsX, 0.5, z);
      roadGroup.add(fp);
    }
    for (const wy of [0.4, 0.78]) {
      const wirePts = [new THREE.Vector3(fencePostsX, wy, -8), new THREE.Vector3(fencePostsX, wy, 4)];
      roadGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(wirePts), wireMat));
    }

    // Postes, arbustos/rocas y pinos de 3 conos apilados
    const pineMat = mkStd("#1f3628", 0.92);
    const trunkMat = mkStd("#3d2d22", 0.92);
    const rockMat = mkStd("#4b5361", 0.92);
    for (let z = -8; z <= 4; z += 4) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.8, 6), mkStd("#3a4250", 0.9));
      post.position.set(-2.4, 1.9, z);
      roadGroup.add(post);

      for (const tx of [-4.4, 4.3]) {
        const scale = 0.85 + (Math.abs(z + tx) % 3) * 0.18;
        const pine = new THREE.Group();
        pine.position.set(tx, 0, z - 1.2);
        pine.scale.setScalar(scale);
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.9, 6), trunkMat);
        trunk.position.y = 0.45;
        const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.4, 6), pineMat);
        c1.position.y = 1.45;
        const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.84, 1.25, 6), pineMat);
        c2.position.y = 2.25;
        const c3 = new THREE.Mesh(new THREE.ConeGeometry(0.56, 1.05, 6), pineMat);
        c3.position.y = 2.95;
        pine.add(trunk, c1, c2, c3);
        roadGroup.add(pine);
      }

      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), rockMat);
      rock.scale.set(1.2, 0.65, 1.0);
      rock.position.set(-2.85, 0.1, z + 1.5);
      roadGroup.add(rock);
    }

    // Pan barra ovalada suave
    const breadGroup = new THREE.Group();
    breadGroup.position.set(0.55, 0.08, -0.35);
    const breadMat = mkStd("#c48f52", 0.9);
    const bBody = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.24, 10), breadMat);
    bBody.rotation.z = Math.PI / 2;
    const bEndL = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), breadMat);
    bEndL.position.x = -0.12;
    const bEndR = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), breadMat);
    bEndR.position.x = 0.12;
    breadGroup.add(bBody, bEndL, bEndR);
    roadGroup.add(breadGroup);

    // Botella de agua translúcida con tapa blanca y banda de etiqueta
    const bottleGroup = new THREE.Group();
    bottleGroup.position.set(0.92, 0.13, -0.3);
    const bottleBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.068, 0.24, 10),
      new THREE.MeshStandardMaterial({ color: "#7cc8ff", transparent: true, opacity: 0.72, roughness: 0.2 })
    );
    const labelBand = new THREE.Mesh(new THREE.CylinderGeometry(0.071, 0.071, 0.08, 10), mkStd("#2f7dc4", 0.6));
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.034, 0.045, 8), mkStd("#f2f5f9", 0.5));
    cap.position.y = 0.14;
    bottleGroup.add(bottleBody, labelBand, cap);
    roadGroup.add(bottleGroup);

    // Recorte de periódico legible junto a la carretera
    const clipTex = makeCanvasTexture(256, 192, (ctx, w, h) => {
      ctx.fillStyle = "#e8dfc8";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#26201a";
      ctx.fillRect(14, 14, w - 28, 28);
      ctx.fillStyle = "#f2ead8";
      ctx.font = "900 18px Arial";
      ctx.textAlign = "center";
      ctx.fillText("SE BUSCA", w / 2, 34, w - 40);
      ctx.fillStyle = "#5c5349";
      ctx.fillRect(18, 54, 70, 90);
      ctx.fillStyle = "#26201a";
      ctx.beginPath();
      ctx.arc(53, 86, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(31, 108, 44, 28);
      ctx.fillStyle = "#3a322b";
      for (let ly = 64; ly <= 136; ly += 18) {
        ctx.fillRect(102, ly, 134, 8);
      }
    });
    const clipping = new THREE.Mesh(
      new THREE.PlaneGeometry(0.48, 0.36),
      new THREE.MeshStandardMaterial({ map: clipTex, roughness: 0.92 })
    );
    clipping.rotation.x = -Math.PI / 2;
    clipping.rotation.z = 0.24;
    clipping.position.set(0.45, 0.025, 0.05);
    roadGroup.add(clipping);

    const supplyLight = new THREE.PointLight("#a8cbff", 1.0, 6, 1.5);
    supplyLight.position.set(0.65, 1.1, -0.1);
    roadGroup.add(supplyLight);

    roadGroup.visible = false;
    g.add(roadGroup);

    return { mapGroup, roadGroup, radarRing };
  }

  // ---------------------------------------------------------------------------
  // CAP 5: refugio CÁLIDO de Rosa (único cálido/ámbar del video)
  // ---------------------------------------------------------------------------
  private buildCh5(g: THREE.Group) {
    const plankTex = makeCanvasTexture(512, 512, (ctx, w, h) => {
      ctx.fillStyle = "#4d311d";
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 64) {
        ctx.fillStyle = (y / 64) % 2 === 0 ? "#573720" : "#4a2e1b";
        ctx.fillRect(0, y, w, 62);
        ctx.fillStyle = "#2b190d";
        ctx.fillRect(0, y + 62, w, 2);
      }
    });
    plankTex.wrapS = THREE.RepeatWrapping;
    plankTex.wrapT = THREE.RepeatWrapping;
    plankTex.repeat.set(4, 4);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(22, 22),
      new THREE.MeshStandardMaterial({ map: plankTex, roughness: 0.88 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    g.add(floor);

    const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6), mkStd("#8a412d", 0.96));
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(-0.9, 0.012, 0.15);
    g.add(rug);

    // Pared cálida con textura y zócalo oscuro
    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(10, 4.4, 0.3),
      new THREE.MeshStandardMaterial({ map: makeNoiseTexture("#6d4628", 8, 3), roughness: 0.92 })
    );
    backWall.position.set(0, 2.2, -2.6);
    backWall.receiveShadow = true;
    g.add(backWall);

    const baseboard = new THREE.Mesh(new THREE.BoxGeometry(10, 0.2, 0.1), mkStd("#382213", 0.9));
    baseboard.position.set(0, 0.1, -2.42);
    g.add(baseboard);

    // Estantería con ménsulas de madera y botellas/frascos cilíndricos con tapas metálicas
    const shelfUnit = new THREE.Group();
    shelfUnit.position.set(-0.1, 0, -2.35);
    const jarColors = ["#a66f46", "#5f7a68", "#8c544b", "#b89c6a", "#5c6878"];
    const capMat = mkStd("#9aa4b2", 0.45, 0.65);
    for (const sy of [1.15, 1.72, 2.28]) {
      const board = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.07, 0.34), mkStd("#472b17", 0.9));
      board.position.set(0, sy, 0);
      shelfUnit.add(board);

      for (const mx of [-0.72, 0.72]) {
        const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.22), mkStd("#361f10", 0.9));
        bracket.position.set(mx, sy - 0.1, -0.04);
        shelfUnit.add(bracket);
      }

      for (let j = -2; j <= 2; j++) {
        const jh = 0.24 + ((j + 3) % 3) * 0.07;
        const jr = 0.075 + ((j + 2) % 2) * 0.02;
        const jar = new THREE.Mesh(
          new THREE.CylinderGeometry(jr, jr, jh, 8),
          mkStd(jarColors[(j + 2 + Math.floor(sy * 3)) % jarColors.length], 0.72)
        );
        jar.position.set(j * 0.34, sy + 0.035 + jh / 2, 0.02);
        shelfUnit.add(jar);
        const lid = new THREE.Mesh(new THREE.CylinderGeometry(jr * 0.85, jr * 0.85, 0.04, 8), capMat);
        lid.position.set(j * 0.34, sy + 0.055 + jh, 0.02);
        shelfUnit.add(lid);
      }
    }
    g.add(shelfUnit);

    // Mostrador de madera con borde sobresaliente
    const counter = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.96, 0.84), mkStd("#8b5a34", 0.85));
    counter.position.set(0, 0.48, -1.1);
    counter.castShadow = true;
    counter.receiveShadow = true;
    const counterTop = new THREE.Mesh(new THREE.BoxGeometry(4.56, 0.08, 0.98), mkStd("#a16b40", 0.78));
    counterTop.position.set(0, 0.99, -1.1);
    counterTop.castShadow = true;
    g.add(counter, counterTop);

    // Taza con asa y vapor discreto desplazada hacia la izquierda (lejos del rostro de Rosa)
    const mugGroup = new THREE.Group();
    mugGroup.position.set(-0.22, 1.1, -0.92);
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.14, 10), mkStd("#d8c8b0", 0.65));
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 12), mkStd("#d8c8b0", 0.65));
    handle.position.set(0.08, 0, 0);
    mugGroup.add(mug, handle);
    g.add(mugGroup);

    const steamMat = new THREE.MeshBasicMaterial({ color: "#fff4e0", transparent: true, opacity: 0.12, depthWrite: false });
    for (let s = 0; s < 3; s++) {
      const wisp = new THREE.Mesh(new THREE.SphereGeometry(0.025 + s * 0.008, 6, 6), steamMat);
      wisp.position.set(-0.22, 1.2 + s * 0.05, -0.92);
      g.add(wisp);
      this.ch5SteamWisps.push(wisp);
    }

    // Pequeña cesta/caja de pan sobre el mostrador
    const basket = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.34), mkStd("#6e4928", 0.9));
    basket.position.set(-1.55, 1.09, -1.06);
    const loaf = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), mkStd("#c48f52", 0.9));
    loaf.scale.set(1.4, 0.65, 0.9);
    loaf.position.set(-1.55, 1.16, -1.06);
    g.add(basket, loaf);

    // Cable, pantalla, bombilla y cono cálido translúcido muy suave
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.25, 6), mkStd("#261c14", 0.9));
    cord.position.set(0, 3.75, -0.6);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.26, 12, 1, true), mkStd("#3b281c", 0.8));
    shade.position.set(0, 3.16, -0.6);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 10, 8),
      mkEmissive("#ffe8b0", "#ffbb55", 3.4, 0.2)
    );
    bulb.position.set(0, 3.06, -0.6);
    const warmCone = new THREE.Mesh(
      new THREE.ConeGeometry(1.45, 2.2, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: "#ffbe6b",
        transparent: true,
        opacity: 0.045,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    warmCone.position.set(0, 1.98, -0.6);
    g.add(cord, shade, bulb, warmCone);

    // Teléfono viejo en el mostrador
    const phoneBase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.26), mkStd("#26211e", 0.65));
    phoneBase.position.set(0.85, 1.1, -1.02);
    const handset = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.07, 0.09), mkStd("#1d1917", 0.55));
    handset.position.set(0.85, 1.2, -1.02);
    g.add(phoneBase, handset);

    // Periódico "$100M" sobre el mostrador
    const paperTex = makeCanvasTexture(384, 256, (ctx, w, h) => {
      ctx.fillStyle = "#efe6cf";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#241d17";
      ctx.fillRect(16, 16, w - 32, 42);
      ctx.fillStyle = "#f4ebd7";
      ctx.font = "900 26px Arial";
      ctx.textAlign = "center";
      ctx.fillText("RECOMPENSA", w / 2, 46, w - 48);
      ctx.fillStyle = "#b81d1d";
      ctx.font = "900 72px Arial";
      ctx.fillText("$100M", w / 2, 148, w - 40);
      ctx.fillStyle = "#3c3229";
      ctx.font = "700 22px Arial";
      ctx.fillText("ÚLTIMA EDICIÓN", w / 2, 206, w - 48);
    });
    const paper = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 0.48),
      new THREE.MeshBasicMaterial({ map: paperTex })
    );
    paper.rotation.x = -Math.PI / 2;
    paper.position.set(-0.65, 1.036, -1.05);
    g.add(paper);

    // Calendario movido ligeramente a la derecha/arriba para no rozar la cabeza de Rosa
    const calTex = makeCanvasTexture(384, 384, (ctx, w, h) => {
      ctx.fillStyle = "#f8f0df";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#c0392b";
      ctx.fillRect(0, 0, w, 78);
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 34px Arial";
      ctx.textAlign = "center";
      ctx.fillText("DÍA 21", w / 2, 52, w - 40);
      ctx.fillStyle = "#2b211a";
      ctx.font = "900 54px Arial";
      ctx.fillText("Faltan", w / 2, 188, w - 40);
      ctx.fillStyle = "#c0392b";
      ctx.font = "900 84px Arial";
      ctx.fillText("4 días", w / 2, 286, w - 40);
    });
    const cal = new THREE.Mesh(
      new THREE.PlaneGeometry(0.85, 0.85),
      new THREE.MeshBasicMaterial({ map: calTex })
    );
    cal.position.set(1.52, 2.08, -2.42);
    g.add(cal);

    // Ventana con silueta nocturna exterior sutil, marco/cruceta y lluvia fina
    const winPane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 1.6),
      mkEmissive("#1a2b3d", "#243b55", 0.9, 0.2)
    );
    winPane.position.set(-2.1, 2.05, -2.42);
    g.add(winPane);

    const nightSil = new THREE.Mesh(
      new THREE.PlaneGeometry(0.62, 0.95),
      new THREE.MeshBasicMaterial({ color: "#0f1924", transparent: true, opacity: 0.65 })
    );
    nightSil.position.set(-2.55, 1.72, -2.4);
    g.add(nightSil);

    const frameMat = mkStd("#2c1d12", 0.85);
    const barTop = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.08, 0.08), frameMat);
    barTop.position.set(-2.1, 2.86, -2.36);
    const barBot = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.1, 0.12), frameMat);
    barBot.position.set(-2.1, 1.24, -2.35);
    const barL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.68, 0.08), frameMat);
    barL.position.set(-3.21, 2.05, -2.36);
    const barR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.68, 0.08), frameMat);
    barR.position.set(-0.99, 2.05, -2.36);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.05, 0.06), frameMat);
    crossH.position.set(-2.1, 2.05, -2.36);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.62, 0.06), frameMat);
    crossV.position.set(-2.1, 2.05, -2.36);
    g.add(barTop, barBot, barL, barR, crossH, crossV);

    const dropGeo = new THREE.BoxGeometry(0.01, 0.16, 0.01);
    const dropMat = new THREE.MeshBasicMaterial({ color: "#b6dcff", transparent: true, opacity: 0.7 });
    for (let i = 0; i < 28; i++) {
      const pseudoX = ((i * 73 + 17) % 100) / 100;
      const pseudoY = ((i * 41 + 9) % 100) / 100;
      const drop = new THREE.Mesh(dropGeo, dropMat);
      drop.position.set(-3.12 + pseudoX * 2.04, 1.32 + pseudoY * 1.44, -2.38);
      drop.rotation.z = 0.08;
      g.add(drop);
      this.ch5RainDrops.push({
        mesh: drop,
        baseY: pseudoY * 1.48,
        speed: 3.1 + (i % 5) * 0.38,
        phase: i * 0.29,
      });
    }
  }

  // ---------------------------------------------------------------------------
  // CAP 6: calendario cuadrícula 1-30 real, cortinas, haz policial, silla, reloj y teléfono
  // ---------------------------------------------------------------------------
  private buildCh6(g: THREE.Group) {
    this.addTexturedGround(g, "#161d29", 18, 4);

    const wallTex = makeNoiseTexture("#29354a", 7, 3);
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(10, 4.4, 0.3),
      new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.92 })
    );
    wall.position.set(0, 2.2, -2.2);
    g.add(wall);

    const sideWallMat = mkStd("#232d40", 0.94);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.4, 8.2), sideWallMat);
    leftWall.position.set(-4.85, 2.2, 1.8);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.4, 8.2), sideWallMat);
    rightWall.position.set(4.85, 2.2, 1.8);
    const baseboard = new THREE.Mesh(new THREE.BoxGeometry(10, 0.22, 0.12), mkStd("#1c2433", 0.9));
    baseboard.position.set(0, 0.11, -2.02);
    const molding = new THREE.Mesh(new THREE.BoxGeometry(10, 0.16, 0.12), mkStd("#1c2433", 0.9));
    molding.position.set(0, 4.28, -2.02);
    g.add(leftWall, rightWall, baseboard, molding);

    // Reloj de pared discreto
    const clock = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 16), mkStd("#d5dde8", 0.7));
    clock.rotation.x = Math.PI / 2;
    clock.position.set(0.1, 2.65, -2.02);
    const clockRim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.025, 8, 20), mkStd("#18202c", 0.6));
    clockRim.position.set(0.1, 2.65, -2.0);
    g.add(clock, clockRim);

    // Mesita/repisa con libros
    const sideTable = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.65, 0.6), mkStd("#1f2838", 0.9));
    sideTable.position.set(2.5, 0.325, -1.65);
    g.add(sideTable);

    const bookColors = ["#7d3232", "#34597a", "#826b3d"];
    for (let i = 0; i < 3; i++) {
      const book = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.3, 0.22), mkStd(bookColors[i], 0.85));
      book.position.set(2.25 + i * 0.18, 0.8, -1.65);
      g.add(book);
    }

    // Silla simple detrás del protagonista
    const chairMat = mkStd("#1f2633", 0.88);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.07, 0.48), chairMat);
    seat.position.set(0, 0.46, -0.45);
    const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.56, 0.06), chairMat);
    backrest.position.set(0, 0.76, -0.68);
    g.add(seat, backrest);
    for (const lx of [-0.21, 0.21]) {
      for (const lz of [-0.26, -0.64]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.46, 0.05), chairMat);
        leg.position.set(lx, 0.23, lz);
        g.add(leg);
      }
    }

    // Escritorio, laptop 2 piezas y teléfono viejo oscuro en la esquina
    const desk = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.76, 0.7), mkStd("#222b3b", 0.9));
    desk.position.set(0, 0.38, 0.9);
    g.add(desk);

    const oldPhone = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.2), mkStd("#141922", 0.7));
    oldPhone.position.set(0.62, 0.82, 0.86);
    const oldHandset = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.05, 0.07), mkStd("#10141c", 0.6));
    oldHandset.position.set(0.62, 0.9, 0.86);
    g.add(oldPhone, oldHandset);

    const laptopGroup = new THREE.Group();
    laptopGroup.position.set(0, 0.77, 0.85);
    const kbBase = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.03, 0.38), mkStd("#242c3b", 0.7));
    laptopGroup.add(kbBase);

    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.015, 0.17);
    lidPivot.rotation.x = 0.22;
    const lidBack = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.36, 0.025), mkStd("#2b3548", 0.65));
    lidBack.position.set(0, 0.18, 0);
    lidPivot.add(lidBack);

    const screenFace = new THREE.Mesh(
      new THREE.PlaneGeometry(0.5, 0.3),
      mkEmissive("#c7dfff", "#4b8cff", 2.2, 0.2)
    );
    screenFace.position.set(0, 0.18, -0.015);
    screenFace.rotation.y = Math.PI;
    lidPivot.add(screenFace);

    laptopGroup.add(lidPivot);
    g.add(laptopGroup);

    const screenGlow = new THREE.PointLight("#5e9dff", 1.8, 5.5, 1.5);
    screenGlow.position.set(0, 1.15, 0.55);
    g.add(screenGlow);

    // Calendario con cuadrícula real del 1 al 30 (1-29 tachados, 30 en círculo rojo)
    const calTex = makeCanvasTexture(384, 384, (ctx, w, h) => {
      ctx.fillStyle = "#e8edf5";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#b82424";
      ctx.fillRect(0, 0, w, 62);
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 28px Arial";
      ctx.textAlign = "center";
      ctx.fillText("DÍA 30 · CALENDARIO", w / 2, 41, w - 32);

      const cols = 6;
      const rows = 5;
      const cellW = (w - 36) / cols;
      const cellH = (h - 90) / rows;
      ctx.font = "700 22px Arial";
      for (let d = 1; d <= 30; d++) {
        const idx = d - 1;
        const c = idx % cols;
        const r = Math.floor(idx / cols);
        const cx = 18 + c * cellW;
        const cy = 74 + r * cellH;

        ctx.strokeStyle = "#bcc5d4";
        ctx.lineWidth = 2;
        ctx.strokeRect(cx, cy, cellW, cellH);

        ctx.fillStyle = d === 30 ? "#c02626" : "#2e3747";
        ctx.fillText(String(d), cx + cellW / 2, cy + cellH / 2 + 8, cellW - 8);

        if (d < 30) {
          ctx.strokeStyle = "rgba(40, 48, 64, 0.55)";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(cx + 8, cy + 8);
          ctx.lineTo(cx + cellW - 8, cy + cellH - 8);
          ctx.moveTo(cx + cellW - 8, cy + 8);
          ctx.lineTo(cx + 8, cy + cellH - 8);
          ctx.stroke();
        } else {
          ctx.strokeStyle = "#ff2424";
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.arc(cx + cellW / 2, cy + cellH / 2, Math.min(cellW, cellH) * 0.42, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    });
    const cal = new THREE.Mesh(
      new THREE.PlaneGeometry(0.86, 0.86),
      new THREE.MeshBasicMaterial({ map: calTex })
    );
    cal.position.set(1.78, 1.58, -1.98);
    g.add(cal);

    // Ventana con cortinas laterales, marco, cruceta y alféizar
    const windowPane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 1.5),
      mkEmissive("#0d1522", "#16263d", 0.6, 0.25)
    );
    windowPane.position.set(-1.3, 1.85, -1.98);
    g.add(windowPane);

    const wFrameMat = mkStd("#141a24", 0.85);
    const wTop = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.08, 0.08), wFrameMat);
    wTop.position.set(-1.3, 2.6, -1.94);
    const wSill = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.1, 0.2), wFrameMat);
    wSill.position.set(-1.3, 1.09, -1.9);
    const wLeft = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.56, 0.08), wFrameMat);
    wLeft.position.set(-2.5, 1.85, -1.94);
    const wRight = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.56, 0.08), wFrameMat);
    wRight.position.set(-0.1, 1.85, -1.94);
    const wCrossH = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 0.06), wFrameMat);
    wCrossH.position.set(-1.3, 1.85, -1.94);
    const wCrossV = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.5, 0.06), wFrameMat);
    wCrossV.position.set(-1.3, 1.85, -1.94);
    g.add(wTop, wSill, wLeft, wRight, wCrossH, wCrossV);

    const curtainMat = mkStd("#1d2636", 0.96);
    const curtL = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.95, 0.14), curtainMat);
    curtL.position.set(-2.68, 1.85, -1.9);
    const curtR = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.95, 0.14), curtainMat);
    curtR.position.set(0.08, 1.85, -1.9);
    g.add(curtL, curtR);

    // Haz translúcido rojo/azul proyectado sobre el suelo durante el breach policial
    const breachBeam = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 3.2),
      new THREE.MeshBasicMaterial({
        color: "#e61919",
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    breachBeam.rotation.x = -Math.PI / 2;
    breachBeam.position.set(-1.25, 0.025, -0.35);
    breachBeam.visible = false;
    g.add(breachBeam);

    return { screenGlow, windowPane, breachBeam };
  }

  // ---------------------------------------------------------------------------
  // CIERRE: radar táctico con suelo texturizado, anillos concéntricos y halos
  // ---------------------------------------------------------------------------
  private buildOutro(g: THREE.Group) {
    this.addTexturedGround(g, "#182030", 42, 8);
    const grid = new THREE.GridHelper(32, 24, "#4d1f26", "#2a3548");
    grid.position.y = 0.02;
    g.add(grid);

    const ringMat = new THREE.MeshBasicMaterial({
      color: "#ff3b32",
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
    });
    for (const r of [2.6, 5.2]) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.07, r + 0.07, 64), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.03;
      g.add(ring);
    }

    const dotGeo = new THREE.SphereGeometry(0.18, 10, 8);
    const dotMat = new THREE.MeshBasicMaterial({ color: "#ff2d2d" });
    const haloGeo = new THREE.CircleGeometry(0.5, 20);
    const haloMat = new THREE.MeshBasicMaterial({
      color: "#ff2d2d",
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });

    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      const baseR = 6.2 + (i % 2) * 1.1;
      const m = new THREE.Mesh(dotGeo, dotMat);
      m.position.set(Math.cos(angle) * baseR, 0.2, Math.sin(angle) * baseR);
      g.add(m);

      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.rotation.x = -Math.PI / 2;
      halo.position.set(Math.cos(angle) * baseR, 0.035, Math.sin(angle) * baseR);
      g.add(halo);

      this.outroDots.push({ mesh: m, halo, angle, baseR });
    }
  }

  // ---------------------------------------------------------------------------
  // Update por frame (cero asignaciones de CanvasTexture)
  // ---------------------------------------------------------------------------
  update(frame: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const phase = phaseAt(frame);
    const t = frame / FPS;

    (Object.keys(this.stages) as PhaseId[]).forEach((id) => {
      this.stages[id].visible = id === phase.id;
    });

    this.policeRed.intensity = 0;
    this.policeBlue.intensity = 0;
    this.alertStar.show(0, new THREE.Vector3(0, 1.5, 0), 1, cam);

    if (phase.id === "ch5") {
      scene.background = new THREE.Color("#2b190d");
      scene.fog = new THREE.FogExp2("#3b2312", 0.045);
      this.ambient.color.set("#ffcb8c");
      this.ambient.intensity = 0.88;
      this.hemi.color.set("#ffd8a6");
      this.hemi.groundColor.set("#5c381f");
      this.hemi.intensity = 0.72;
      this.keyLight.color.set("#ffba66");
      this.keyLight.intensity = 1.65;
      this.rimLight.color.set("#ff8f3a");
      this.rimLight.intensity = 0.55;
      this.fillPoint.color.set("#ffaa44");
      this.fillPoint.intensity = 2.6;
      this.fillPoint.position.set(0, 2.8, -0.5);
    } else if (phase.id === "ch6") {
      scene.background = new THREE.Color("#111824");
      scene.fog = new THREE.FogExp2("#111824", 0.035);
      this.ambient.color.set("#4e668a");
      this.ambient.intensity = 0.58;
      this.hemi.color.set("#5f7da8");
      this.hemi.groundColor.set("#1c2433");
      this.hemi.intensity = 0.55;
      this.keyLight.color.set("#8bb4ed");
      this.keyLight.intensity = 0.95;
      this.rimLight.color.set("#ff3030");
      this.rimLight.intensity = frame >= CH6_BREACH_FRAME ? 1.55 : 0.35;
      this.fillPoint.color.set("#5e9dff");
      this.fillPoint.intensity = 1.0;
      this.fillPoint.position.set(0, 1.3, 0.7);
    } else if (phase.id === "outro") {
      scene.background = new THREE.Color("#0f1420");
      scene.fog = new THREE.FogExp2("#0f1420", 0.03);
      this.ambient.color.set("#3a4559");
      this.ambient.intensity = 0.65;
      this.hemi.color.set("#526582");
      this.hemi.groundColor.set("#1b202b");
      this.hemi.intensity = 0.65;
      this.keyLight.color.set("#dde7f5");
      this.keyLight.intensity = 1.15;
      this.rimLight.color.set("#ff3b32");
      this.rimLight.intensity = 1.25;
      this.fillPoint.color.set("#ff3b32");
      this.fillPoint.intensity = 1.1;
      this.fillPoint.position.set(0, 2.6, 0);
    } else {
      scene.background = new THREE.Color(phase.id === "ch3" ? "#1a2638" : "#141e2e");
      scene.fog = new THREE.FogExp2(
        phase.id === "ch3" ? "#223147" : "#182436",
        phase.id === "ch3" ? 0.052 : 0.032
      );
      this.ambient.color.set("#6c86ad");
      this.ambient.intensity = 0.85;
      this.hemi.color.set("#7fa6de");
      this.hemi.groundColor.set("#273245");
      this.hemi.intensity = 0.85;
      this.keyLight.color.set("#cce0ff");
      this.keyLight.intensity = 1.45;
      if (phase.id === "ch4") {
        // Rim frío para que losetas apagadas sean gris-pizarra limpias
        this.rimLight.color.set("#4ea4ff");
        this.rimLight.intensity = 0.45;
      } else {
        this.rimLight.color.set("#ff473d");
        this.rimLight.intensity = 0.75;
      }
      this.fillPoint.color.set("#6fa8ff");
      this.fillPoint.intensity = phase.id === "ch4" ? 1.05 : 0.85;
      this.fillPoint.position.set(0, 2.2, 1.5);
    }

    if (phase.id === "intro") {
      const buzz = Math.sin(frame * 2.1) * 0.018;
      this.introPhone.position.set(-0.26 + buzz, 1.18 + Math.cos(frame * 1.7) * 0.01, 0.35);
      const pulse = 0.5 + 0.5 * Math.sin(t * 7);
      this.fillPoint.color.set("#ff3b32");
      this.fillPoint.intensity = 0.95 + pulse * 0.55;
      if (frame < 120) {
        this.alertStar.show(pulse * 0.6, new THREE.Vector3(-0.26, 1.22, 0.4), 0.75, cam, t * 1.8);
      }
    }

    if (phase.id === "ch1") {
      const showTv = frame >= CH1_TV_HEADLINE_FROM;
      this.ch1TruckGroup.visible = !showTv;
      this.ch1TvWall.visible = showTv;

      this.ch1SignalTubes.forEach((tube) => {
        tube.visible = !showTv && frame < CH1_TRUCK_OPEN_FROM;
      });

      const openU = ramp(frame, CH1_TRUCK_OPEN_FROM, CH1_TRUCK_OPEN_TO);
      this.ch1TruckDoorL.rotation.y = -openU * Math.PI * 0.68;
      this.ch1TruckDoorR.rotation.y = openU * Math.PI * 0.68;
    }

    if (phase.id === "ch2") {
      this.ch2CamPivot.rotation.y = Math.sin(t * 0.9) * 0.58;
    }

    if (phase.id === "ch4") {
      const onRoad = frame >= CH4_ROAD_FROM;
      this.ch4MapGroup.visible = !onRoad;
      this.ch4RoadGroup.visible = onRoad;

      if (!onRoad) {
        const u = ramp(frame, phase.from, CH4_ROAD_FROM);
        this.ch4MapTiles.forEach((tile) => {
          const off = u >= tile.threshold;
          tile.mat.emissiveIntensity = off ? 0.03 : 1.25;
          tile.mat.color.set(off ? "#232c3b" : "#2f507a");
        });
        const radarScale = 0.8 + ((t * 0.9) % 1.4);
        this.ch4RadarRing.scale.setScalar(radarScale);
        (this.ch4RadarRing.material as THREE.MeshBasicMaterial).opacity = Math.max(
          0,
          0.75 - ((t * 0.9) % 1.4) * 0.5
        );
      }
    }

    if (phase.id === "ch5") {
      this.ch5RainDrops.forEach((d) => {
        const fall = (t * d.speed + d.phase + d.baseY) % 1.48;
        d.mesh.position.y = 2.78 - fall;
      });
      this.ch5SteamWisps.forEach((wisp, i) => {
        const cycle = (t * 0.8 + i * 0.33) % 1;
        wisp.position.y = 1.2 + cycle * 0.16;
        wisp.position.x = -0.22 + Math.sin(t * 2 + i) * 0.02;
      });
    }

    if (phase.id === "ch6") {
      this.ch6ScreenGlow.intensity = 1.8 + Math.sin(t * 5) * 0.2;

      const paneMat = this.ch6WindowPane.material as THREE.MeshStandardMaterial;
      const beamMat = this.ch6BreachBeam.material as THREE.MeshBasicMaterial;
      if (frame >= CH6_BREACH_FRAME) {
        const flashRed = Math.floor((frame - CH6_BREACH_FRAME) / 5) % 2 === 0;
        const cHex = flashRed ? "#e61919" : "#1a62ff";
        this.policeRed.intensity = flashRed ? 10 : 0.6;
        this.policeBlue.intensity = flashRed ? 0.6 : 10;
        paneMat.emissive.set(cHex);
        paneMat.emissiveIntensity = 1.35;
        this.ch6BreachBeam.visible = true;
        beamMat.color.set(cHex);
      } else {
        paneMat.emissive.set("#16263d");
        paneMat.emissiveIntensity = 0.55;
        this.ch6BreachBeam.visible = false;
      }
    }

    if (phase.id === "outro") {
      const u = ramp(frame, phase.from, phase.to);
      this.outroDots.forEach((d, i) => {
        const r = Math.max(1.1, d.baseR * (1 - u * 0.72));
        const a = d.angle + t * 0.12 * (i % 2 === 0 ? 1 : -1);
        const px = Math.cos(a) * r;
        const pz = Math.sin(a) * r;
        d.mesh.position.set(px, 0.22, pz);
        d.halo.position.set(px, 0.035, pz);
      });
    }
  }
}
