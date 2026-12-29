// Mundo 3D modular de "MostWanted30Days" (1920x1080, 30 fps, 15600 frames).
// Un único árbol Three.js persistente por capítulo: cero remounts costosos.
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
  private introPhone: THREE.Mesh;
  private introScreens: THREE.Mesh[] = [];
  private ch1SignalTubes: THREE.Mesh[] = [];
  private ch1TruckDoorL: THREE.Group;
  private ch1TruckDoorR: THREE.Group;
  private ch1TruckGroup: THREE.Group;
  private ch1TvWall: THREE.Group;
  private ch2CamPivot: THREE.Group;
  private ch3FogLights: THREE.Mesh[] = [];
  private ch4MapGroup: THREE.Group;
  private ch4RoadGroup: THREE.Group;
  private ch4MapTiles: { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial; threshold: number }[] = [];
  private ch5RainDrops: { mesh: THREE.Mesh; baseY: number; speed: number; phase: number }[] = [];
  private ch6ScreenGlow: THREE.PointLight;
  private ch6WindowPane: THREE.Mesh;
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

    // Build INTRO
    this.introPhone = this.buildIntro(this.stages.intro);

    // Build CH1
    const ch1Built = this.buildCh1(this.stages.ch1);
    this.ch1TruckDoorL = ch1Built.doorL;
    this.ch1TruckDoorR = ch1Built.doorR;
    this.ch1TruckGroup = ch1Built.truckGroup;
    this.ch1TvWall = ch1Built.tvWall;

    // Build CH2
    this.ch2CamPivot = this.buildCh2(this.stages.ch2);

    // Build CH3
    this.buildCh3(this.stages.ch3);

    // Build CH4
    const ch4Built = this.buildCh4(this.stages.ch4);
    this.ch4MapGroup = ch4Built.mapGroup;
    this.ch4RoadGroup = ch4Built.roadGroup;

    // Build CH5 (Refugio cálido de Rosa)
    this.buildCh5(this.stages.ch5);

    // Build CH6
    const ch6Built = this.buildCh6(this.stages.ch6);
    this.ch6ScreenGlow = ch6Built.screenGlow;
    this.ch6WindowPane = ch6Built.windowPane;

    // Build OUTRO
    this.buildOutro(this.stages.outro);
  }

  private addGround(parent: THREE.Group, color: string, size = 36) {
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size),
      mkStd(color, 0.92, 0.04)
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    parent.add(floor);
  }

  // ---------------------------------------------------------------------------
  // INTRO: calle urbana nocturna azul-fría, farolas, ventanas y pantallas rojas
  // ---------------------------------------------------------------------------
  private buildIntro(g: THREE.Group): THREE.Mesh {
    this.addGround(g, "#222a38");

    // Bordillo de acera y marcas viales discontinuas
    const curb = new THREE.Mesh(new THREE.BoxGeometry(28, 0.14, 4.6), mkStd("#3b4557", 0.88));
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

    // Textura procedural de ventanas encendidas azuladas/cálidas para edificios
    const windowGridTex = makeCanvasTexture(256, 384, (ctx, w, h) => {
      ctx.fillStyle = "#2e3a4f";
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
            ctx.fillStyle = (r + c) % 4 === 0 ? "#f2cf94" : "#7cb3eb";
          } else {
            ctx.fillStyle = "#1c2536";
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
    const buildingMat = new THREE.MeshStandardMaterial({
      map: windowGridTex,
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
      this.introScreens.push(screen);
    }

    // Siluetas de edificios lejanos al fondo
    const farMat = mkStd("#1d283b", 0.95);
    const farBuildings: [number, number, number, number][] = [
      [-9.0, 5.2, -11.5, 3.2],
      [-2.8, 6.4, -13.0, 3.4],
      [3.1, 5.8, -12.6, 3.0],
      [9.2, 4.8, -11.0, 3.4],
    ];
    for (const [x, h, z, w] of farBuildings) {
      const fb = new THREE.Mesh(new THREE.BoxGeometry(w, h, 2.0), farMat);
      fb.position.set(x, h / 2, z);
      g.add(fb);
    }

    // 2 farolas low-poly con globos tenues
    const lampMat = mkStd("#384457", 0.65, 0.3);
    const globeMat = mkEmissive("#d8e8ff", "#9cc2ff", 1.8, 0.25);
    for (const lx of [-3.4, 3.5]) {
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

    // Celular flotando cerca de la mano derecha del protagonista
    const phone = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.2, 0.025),
      mkEmissive("#1a0405", "#ff2626", 2.2, 0.3)
    );
    phone.position.set(-0.26, 1.18, 0.35);
    g.add(phone);

    return phone;
  }

  // ---------------------------------------------------------------------------
  // CAP 1: antenas con tubos rojos + camión de reparto completo + muro de TVs
  // ---------------------------------------------------------------------------
  private buildCh1(g: THREE.Group) {
    this.addGround(g, "#232b38");

    // Carretera con líneas viales
    const road = new THREE.Mesh(new THREE.PlaneGeometry(24, 6.2), mkStd("#2d3645", 0.92));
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

    // Edificios oscuros azulados en el fondo
    const bgMat = mkStd("#212c3f", 0.92);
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

    // Antenas de telecomunicación al fondo con crucetas metálicas
    const towerPositions: [number, number][] = [
      [-4.2, -5.5],
      [4.2, -5.2],
      [0.2, -7.2],
    ];
    const tubeMat = mkEmissive("#ff2e2e", "#ff2626", 2.4, 0.3);
    for (const [x, z] of towerPositions) {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.18, 6.2, 6),
        mkStd("#414d61", 0.65, 0.4)
      );
      pole.position.set(x, 3.1, z);
      g.add(pole);

      // Crucetas metálicas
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
        mkEmissive("#ff2929", "#ff2929", 3.0)
      );
      beacon.position.set(x, 6.3, z);
      g.add(beacon);

      // Tubos rojos finos (TubeGeometry) para que las señales sean nítidas en 1080p
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(-0.2, 1.15, 0.3),
        new THREE.Vector3(x * 0.45, 4.4, z * 0.45),
        new THREE.Vector3(x, 6.1, z)
      );
      const tubeGeo = new THREE.TubeGeometry(curve, 24, 0.014, 6, false);
      const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
      g.add(tubeMesh);
      this.ch1SignalTubes.push(tubeMesh);
    }

    // Camión de reparto low-poly (cabina delantera + caja sin clipping + puertas animadas)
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

    // Cabina delantera
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.52, 1.25), mkStd("#ced8e5", 0.72));
    cab.position.set(0, 1.28, -3.95);
    cab.castShadow = true;
    truckGroup.add(cab);

    // Parabrisas azul oscuro
    const windshield = new THREE.Mesh(
      new THREE.PlaneGeometry(1.72, 0.62),
      mkEmissive("#1a2f4d", "#2a4c78", 0.65, 0.2)
    );
    windshield.position.set(0, 1.58, -4.59);
    windshield.rotation.y = Math.PI;
    truckGroup.add(windshield);

    // Parachoques y faros cálidos
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.22, 0.22), mkStd("#3c4657", 0.6));
    bumper.position.set(0, 0.54, -4.56);
    truckGroup.add(bumper);

    const headlightMat = mkEmissive("#fff2c2", "#ffd57a", 2.6, 0.2);
    for (const hx of [-0.72, 0.72]) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.08), headlightMat);
      lamp.position.set(hx, 0.88, -4.59);
      truckGroup.add(lamp);
    }

    // Interior oscuro visible al abrir puertas (sin clipping)
    const interior = new THREE.Mesh(
      new THREE.BoxGeometry(2.05, 1.75, 0.04),
      mkStd("#1e2938", 0.9)
    );
    interior.position.set(0, 1.55, 0.02);
    truckGroup.add(interior);

    // Cajas de yogur apiladas (blanco brillante + azul claro)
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
      roughness: 0.55,
      emissive: "#223b57",
      emissiveIntensity: 0.18,
    });
    for (let row = 0; row < 3; row++) {
      for (let col = -1; col <= 1; col++) {
        const crate = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 0.16), crateMat);
        crate.position.set(col * 0.62, 0.96 + row * 0.45, 0.12);
        truckGroup.add(crate);
      }
    }

    // Puertas traseras articuladas (z = 0.25 para cerrar por delante)
    const doorGeo = new THREE.BoxGeometry(1.08, 1.88, 0.08);
    const doorMat = mkStd("#d6dee8", 0.7);
    const doorL = new THREE.Group();
    doorL.position.set(-1.1, 1.55, 0.25);
    const doorLMesh = new THREE.Mesh(doorGeo, doorMat);
    doorLMesh.position.set(0.54, 0, 0);
    doorL.add(doorLMesh);

    const doorR = new THREE.Group();
    doorR.position.set(1.1, 1.55, 0.25);
    const doorRMesh = new THREE.Mesh(doorGeo, doorMat);
    doorRMesh.position.set(-0.54, 0, 0);
    doorR.add(doorRMesh);

    truckGroup.add(doorL, doorR);

    // Ruedas y rines gris claro para despegarlas del piso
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
  // CAP 2: acera urbana, cajero rojo con marquesina, pared reflejante y CCTV
  // ---------------------------------------------------------------------------
  private buildCh2(g: THREE.Group): THREE.Group {
    this.addGround(g, "#242c3a");

    // Acera diferenciada y paso peatonal
    const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(18, 0.12, 3.2), mkStd("#3a4354", 0.9));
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

    // Pared de fondo más clara con franja superior/zócalo y ventanales oscuros azulados
    const wall = new THREE.Mesh(new THREE.BoxGeometry(16, 5.2, 1), mkStd("#3a4860", 0.9));
    wall.position.set(0, 2.6, -2.5);
    wall.receiveShadow = true;
    g.add(wall);

    const fascia = new THREE.Mesh(new THREE.BoxGeometry(16.2, 0.32, 1.16), mkStd("#263142", 0.8));
    fascia.position.set(0, 4.9, -2.48);
    g.add(fascia);
    const baseboard = new THREE.Mesh(new THREE.BoxGeometry(16.2, 0.45, 1.12), mkStd("#263142", 0.85));
    baseboard.position.set(0, 0.22, -2.48);
    g.add(baseboard);

    const winGlassMat = mkEmissive("#16253b", "#294b7a", 0.65, 0.15);
    for (const wx of [1.1, 4.0]) {
      const wPane = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.8), winGlassMat);
      wPane.position.set(wx, 2.3, -1.98);
      g.add(wPane);
    }

    // Cajero rojo low-poly con marquesina superior luminosa
    const atmBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 2.15, 0.85),
      mkStd("#343e4f", 0.72)
    );
    atmBody.position.set(-1.6, 1.08, -1.65);
    atmBody.castShadow = true;
    g.add(atmBody);

    const atmCanopy = new THREE.Mesh(
      new THREE.BoxGeometry(1.25, 0.24, 0.98),
      mkEmissive("#ff4b40", "#ff3b30", 1.75, 0.35)
    );
    atmCanopy.position.set(-1.6, 2.22, -1.6);
    g.add(atmCanopy);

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
    atmScreen.position.set(-1.6, 1.48, -1.21);
    g.add(atmScreen);

    // Papelera urbana / bolardo
    const bin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.18, 0.72, 8),
      mkStd("#2a3240", 0.78)
    );
    bin.position.set(-2.95, 0.42, -1.4);
    bin.castShadow = true;
    g.add(bin);

    // Luz suave fría cerca de los policías y el cajero
    const streetFill = new THREE.PointLight("#9ec4f5", 1.5, 10, 1.5);
    streetFill.position.set(0.2, 3.0, -0.4);
    g.add(streetFill);

    // Poste y cámara de seguridad con cono de luz limpio barriendo la acera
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

    const coneGeo = new THREE.ConeGeometry(1.05, 3.2, 16, 1, true);
    coneGeo.translate(0, -1.6, 0);
    const coneMat = new THREE.MeshBasicMaterial({
      color: "#b8dcff",
      transparent: true,
      opacity: 0.08,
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
  // CAP 3: noche con niebla, postes en puestos, mercancía, guirnalda y fachadas
  // ---------------------------------------------------------------------------
  private buildCh3(g: THREE.Group) {
    this.addGround(g, "#1f2736");

    // Fachadas simples al fondo entre la niebla
    const facadeMat = mkStd("#242f42", 0.94);
    for (let i = -2; i <= 2; i++) {
      const fb = new THREE.Mesh(new THREE.BoxGeometry(3.4, 4.6 + (i % 2) * 0.9, 1.5), facadeMat);
      fb.position.set(i * 3.8, 2.3, -8.5);
      g.add(fb);
    }

    // Puestos del mercado ruidoso con 4 postes y cajas de mercancía
    const awningColors = ["#8f3333", "#326e8f", "#a37b2c", "#4b5a73"];
    const postMat = mkStd("#495569", 0.78);
    const crateMat = mkStd("#8a643d", 0.88);
    for (let i = 0; i < 4; i++) {
      const x = -4.8 + i * 3.2;
      const z = -3.8 - (i % 2) * 1.1;
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.0, 1.1), mkStd("#2d3647", 0.9));
      base.position.set(x, 0.5, z);
      g.add(base);

      // 4 postes verticales para que el toldo no flote
      for (const px of [-0.95, 0.95]) {
        for (const pz of [-0.5, 0.5]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.4, 0.08), postMat);
          post.position.set(x + px, 1.2, z + pz);
          g.add(post);
        }
      }

      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 0.12, 1.4),
        mkStd(awningColors[i], 0.85)
      );
      awning.position.set(x, 2.38, z);
      awning.rotation.x = 0.2;
      g.add(awning);

      // Cajas de madera/mercancía sobre el mostrador
      for (let c = -1; c <= 1; c++) {
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.26, 0.34), crateMat);
        box.position.set(x + c * 0.56, 1.13, z + 0.05);
        g.add(box);
      }
    }

    // Tira de bombillas tenues cálidas/cian colgando entre puestos
    for (let b = 0; b < 9; b++) {
      const bx = -4.4 + b * 1.1;
      const by = 2.65 + Math.sin((b / 8) * Math.PI) * -0.22;
      const isCyan = b % 2 === 0;
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 6, 6),
        mkEmissive(isCyan ? "#9fe3ff" : "#ffdba3", isCyan ? "#4cc4ff" : "#ffb85c", 1.8, 0.2)
      );
      bulb.position.set(bx, by, -3.5);
      g.add(bulb);
    }

    // Pequeñas luces de celulares de siluetas en la niebla
    for (let i = 0; i < 10; i++) {
      const angle = (i / 10) * Math.PI * 1.2 - Math.PI * 0.6;
      const radius = 3.8 + (i % 3) * 1.2;
      const glow = new THREE.Mesh(
        new THREE.PlaneGeometry(0.14, 0.22),
        mkEmissive("#ffd7c2", "#ff4a3a", 1.8)
      );
      glow.position.set(Math.sin(angle) * radius, 1.22, -Math.cos(angle) * radius + 0.5);
      glow.lookAt(0, 1.22, 0);
      g.add(glow);
      this.ch3FogLights.push(glow);
    }
  }

  // ---------------------------------------------------------------------------
  // CAP 4: mapa 3D de alto contraste + camino rural con pinos y recorte legible
  // ---------------------------------------------------------------------------
  private buildCh4(g: THREE.Group) {
    const mapGroup = new THREE.Group();
    const mapBase = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.2, 8.2), mkStd("#1b2738", 0.9));
    mapBase.position.set(0, -0.1, 0);
    mapGroup.add(mapBase);

    const grid = new THREE.GridHelper(9.6, 12, "#2f4e73", "#23364f");
    grid.position.y = 0.01;
    mapGroup.add(grid);

    const tileGeo = new THREE.BoxGeometry(1.1, 0.14, 1.1);
    let idx = 0;
    for (let gx = -3; gx <= 3; gx++) {
      for (let gz = -2; gz <= 2; gz++) {
        const mat = mkEmissive("#2f507a", "#4ec3ff", 1.25, 0.45);
        const tile = new THREE.Mesh(tileGeo, mat);
        tile.position.set(gx * 1.28, 0.07 + ((idx * 7) % 3) * 0.04, gz * 1.28);
        mapGroup.add(tile);
        this.ch4MapTiles.push({
          mesh: tile,
          mat,
          threshold: (idx / 35) * 0.9,
        });
        idx++;
      }
    }
    g.add(mapGroup);

    // Camino rural oscuro (suelo verde-grisáceo contrastando con asfalto)
    const roadGroup = new THREE.Group();
    this.addGround(roadGroup, "#24332a");
    const road = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 26), mkStd("#353d4a", 0.94));
    road.rotation.x = -Math.PI / 2;
    road.position.y = 0.01;
    roadGroup.add(road);

    const centerLineMat = mkStd("#c5cedb", 0.85);
    for (let z = -10; z <= 8; z += 2.6) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 1.2), centerLineMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(0, 0.02, z);
      roadGroup.add(dash);
    }

    // Postes de cerca sin luz + árboles pino low-poly
    const pineMat = mkStd("#1f3628", 0.92);
    const trunkMat = mkStd("#3d2d22", 0.92);
    for (let z = -8; z <= 4; z += 4) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.8, 6), mkStd("#3a4250", 0.9));
      post.position.set(-2.3, 1.9, z);
      roadGroup.add(post);

      // Pinos a los lados
      for (const tx of [-4.2, 4.1]) {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.0, 6), trunkMat);
        trunk.position.set(tx, 0.5, z - 1.2);
        roadGroup.add(trunk);
        const foliage = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.8, 6), pineMat);
        foliage.position.set(tx, 2.1, z - 1.2);
        roadGroup.add(foliage);
      }
    }

    // Pan, agua y recorte de periódico legible junto a la carretera
    const bread = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.16, 0.2),
      mkStd("#c48f52", 0.92)
    );
    bread.position.set(0.55, 0.08, -0.35);
    roadGroup.add(bread);

    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.07, 0.26, 8),
      new THREE.MeshStandardMaterial({ color: "#7cc8ff", transparent: true, opacity: 0.78, roughness: 0.2 })
    );
    water.position.set(0.9, 0.13, -0.3);
    roadGroup.add(water);

    const clipTex = makeCanvasTexture(256, 192, (ctx, w, h) => {
      ctx.fillStyle = "#e8dfc8";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#26201a";
      ctx.fillRect(14, 14, w - 28, 28);
      ctx.fillStyle = "#f2ead8";
      ctx.font = "900 18px Arial";
      ctx.textAlign = "center";
      ctx.fillText("SE BUSCA", w / 2, 34, w - 40);
      // Miniretrato
      ctx.fillStyle = "#5c5349";
      ctx.fillRect(18, 54, 70, 90);
      ctx.fillStyle = "#26201a";
      ctx.beginPath();
      ctx.arc(53, 86, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(31, 108, 44, 28);
      // Líneas de texto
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

    return { mapGroup, roadGroup };
  }

  // ---------------------------------------------------------------------------
  // CAP 5: refugio CÁLIDO de Rosa (madera, estantería, alfombra, lluvia fina)
  // ---------------------------------------------------------------------------
  private buildCh5(g: THREE.Group) {
    // Textura de tablones de madera para el piso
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

    // Alfombra pequeña cálida bajo el protagonista
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6), mkStd("#8a412d", 0.96));
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(-0.9, 0.012, 0.15);
    g.add(rug);

    // Paredes cálidas de madera/crema
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(10, 4.4, 0.3), mkStd("#6d4628", 0.92));
    backWall.position.set(0, 2.2, -2.6);
    backWall.receiveShadow = true;
    g.add(backWall);

    // Estantería detrás de Rosa con frascos/cajas de colores apagados
    const shelfUnit = new THREE.Group();
    shelfUnit.position.set(-0.1, 0, -2.35);
    const jarColors = ["#a66f46", "#5f7a68", "#8c544b", "#b89c6a", "#5c6878"];
    for (const sy of [1.15, 1.72, 2.28]) {
      const board = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.07, 0.34), mkStd("#472b17", 0.9));
      board.position.set(0, sy, 0);
      shelfUnit.add(board);
      for (let j = -2; j <= 2; j++) {
        const jar = new THREE.Mesh(
          new THREE.BoxGeometry(0.2, 0.28 + ((j + 3) % 2) * 0.08, 0.18),
          mkStd(jarColors[(j + 2 + Math.floor(sy * 3)) % jarColors.length], 0.8)
        );
        jar.position.set(j * 0.34, sy + 0.18, 0.02);
        shelfUnit.add(jar);
      }
    }
    g.add(shelfUnit);

    // Mostrador de madera de Rosa
    const counter = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.02, 0.9), mkStd("#8b5a34", 0.85));
    counter.position.set(0, 0.51, -1.1);
    counter.castShadow = true;
    counter.receiveShadow = true;
    g.add(counter);

    // Taza/tazón sobre el mostrador
    const mug = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.07, 0.14, 10),
      mkStd("#d8c8b0", 0.65)
    );
    mug.position.set(0.08, 1.09, -0.92);
    g.add(mug);

    // Cable, pantalla y bombilla cálida colgante (sin flotar)
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.25, 6), mkStd("#261c14", 0.9));
    cord.position.set(0, 3.75, -0.6);
    g.add(cord);

    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.26, 12, 1, true), mkStd("#3b281c", 0.8));
    shade.position.set(0, 3.16, -0.6);
    g.add(shade);

    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 10, 8),
      mkEmissive("#ffe8b0", "#ffbb55", 3.4, 0.2)
    );
    bulb.position.set(0, 3.06, -0.6);
    g.add(bulb);

    // Teléfono viejo en el mostrador
    const phoneBase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.26), mkStd("#26211e", 0.65));
    phoneBase.position.set(0.85, 1.09, -1.02);
    g.add(phoneBase);
    const handset = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.07, 0.09), mkStd("#1d1917", 0.55));
    handset.position.set(0.85, 1.19, -1.02);
    g.add(handset);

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
    paper.position.set(-0.65, 1.03, -1.05);
    g.add(paper);

    // Calendario en la pared marcando "Faltan 4 días"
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
    cal.position.set(1.25, 1.95, -2.42);
    g.add(cal);

    // Ventana con marco y cruceta oscura + lluvia fina inclinada
    const winPane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 1.6),
      mkEmissive("#1a2b3d", "#243b55", 0.9, 0.2)
    );
    winPane.position.set(-2.1, 2.05, -2.42);
    g.add(winPane);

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

    // 28 gotas más delgadas en posiciones pseudoaleatorias y ligeramente inclinadas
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
  // CAP 6: habitación real con paredes laterales, laptop 2 piezas y ventana detallada
  // ---------------------------------------------------------------------------
  private buildCh6(g: THREE.Group) {
    this.addGround(g, "#161d29", 18);

    const wall = new THREE.Mesh(new THREE.BoxGeometry(10, 4.4, 0.3), mkStd("#29354a", 0.92));
    wall.position.set(0, 2.2, -2.2);
    g.add(wall);

    // Paredes laterales y zócalo inferior
    const sideWallMat = mkStd("#232d40", 0.94);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.4, 8.2), sideWallMat);
    leftWall.position.set(-4.85, 2.2, 1.8);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.4, 8.2), sideWallMat);
    rightWall.position.set(4.85, 2.2, 1.8);
    const baseboard = new THREE.Mesh(new THREE.BoxGeometry(10, 0.22, 0.12), mkStd("#1c2433", 0.9));
    baseboard.position.set(0, 0.11, -2.02);
    g.add(leftWall, rightWall, baseboard);

    // Mesita/repisa con libros al costado derecho
    const sideTable = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.65, 0.6), mkStd("#1f2838", 0.9));
    sideTable.position.set(2.5, 0.325, -1.65);
    g.add(sideTable);

    const bookColors = ["#7d3232", "#34597a", "#826b3d"];
    for (let i = 0; i < 3; i++) {
      const book = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.3, 0.22), mkStd(bookColors[i], 0.85));
      book.position.set(2.25 + i * 0.18, 0.8, -1.65);
      g.add(book);
    }

    // Mesa y laptop de 2 piezas (base teclado + tapa inclinada mirando hacia -Z)
    const desk = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.76, 0.7), mkStd("#222b3b", 0.9));
    desk.position.set(0, 0.38, 0.9);
    g.add(desk);

    const laptopGroup = new THREE.Group();
    laptopGroup.position.set(0, 0.77, 0.85);
    const kbBase = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.03, 0.38), mkStd("#242c3b", 0.7));
    laptopGroup.add(kbBase);

    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.015, 0.17);
    lidPivot.rotation.x = 0.22; // ligeramente inclinada
    const lidBack = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.36, 0.025), mkStd("#2b3548", 0.65));
    lidBack.position.set(0, 0.18, 0);
    lidPivot.add(lidBack);

    const screenFace = new THREE.Mesh(
      new THREE.PlaneGeometry(0.5, 0.3),
      mkEmissive("#c7dfff", "#4b8cff", 2.2, 0.2)
    );
    screenFace.position.set(0, 0.18, -0.015);
    screenFace.rotation.y = Math.PI; // mirando hacia -Z (al protagonista)
    lidPivot.add(screenFace);

    laptopGroup.add(lidPivot);
    g.add(laptopGroup);

    const screenGlow = new THREE.PointLight("#5e9dff", 1.8, 5.5, 1.5);
    screenGlow.position.set(0, 1.15, 0.55);
    g.add(screenGlow);

    // Calendario con el día 30 encerrado en círculo rojo
    const calTex = makeCanvasTexture(384, 384, (ctx, w, h) => {
      ctx.fillStyle = "#1d2430";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#c0392b";
      ctx.fillRect(0, 0, w, 66);
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 30px Arial";
      ctx.textAlign = "center";
      ctx.fillText("CALENDARIO", w / 2, 44, w - 36);
      ctx.fillStyle = "#e8edf5";
      ctx.font = "900 120px Arial";
      ctx.fillText("30", w / 2, 245, w - 80);
      ctx.strokeStyle = "#ff3b2c";
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(w / 2, 206, 98, 0, Math.PI * 2);
      ctx.stroke();
    });
    const cal = new THREE.Mesh(
      new THREE.PlaneGeometry(0.82, 0.82),
      new THREE.MeshBasicMaterial({ map: calTex })
    );
    cal.position.set(1.2, 1.58, -1.98);
    g.add(cal);

    // Ventana con marco, cruceta interior y alféizar delante de windowPane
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

    return { screenGlow, windowPane };
  }

  // ---------------------------------------------------------------------------
  // CIERRE: radar táctico con 2 anillos concéntricos y halos bajo puntos rojos
  // ---------------------------------------------------------------------------
  private buildOutro(g: THREE.Group) {
    this.addGround(g, "#182030", 42);
    const grid = new THREE.GridHelper(32, 24, "#4d1f26", "#2a3548");
    grid.position.y = 0.02;
    g.add(grid);

    // 2 anillos concéntricos de radar alrededor del actor
    const ringMat = new THREE.MeshBasicMaterial({
      color: "#ff3b32",
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
    });
    for (const r of [2.6, 5.2]) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.06, r + 0.06, 64), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.03;
      g.add(ring);
    }

    const dotGeo = new THREE.SphereGeometry(0.18, 10, 8);
    const dotMat = new THREE.MeshBasicMaterial({ color: "#ff2d2d" });
    const haloGeo = new THREE.CircleGeometry(0.46, 20);
    const haloMat = new THREE.MeshBasicMaterial({
      color: "#ff2d2d",
      transparent: true,
      opacity: 0.28,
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
  // Update por frame
  // ---------------------------------------------------------------------------
  update(frame: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const phase = phaseAt(frame);
    const t = frame / FPS;

    (Object.keys(this.stages) as PhaseId[]).forEach((id) => {
      this.stages[id].visible = id === phase.id;
    });

    // Reset de luces policiales
    this.policeRed.intensity = 0;
    this.policeBlue.intensity = 0;
    this.alertStar.show(0, new THREE.Vector3(0, 1.5, 0), 1, cam);

    // ------------------------------------------------------------------
    // Iluminación por capítulo (CÁLIDA/ÁMBAR solo en Ch5 de Rosa)
    // ------------------------------------------------------------------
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
      // Noche/penumbra azul-fría cinematográfica en exteriores (Intro, Ch1, Ch2, Ch3, Ch4)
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
      this.rimLight.color.set("#ff473d");
      this.rimLight.intensity = 0.75;
      this.fillPoint.color.set("#6fa8ff");
      this.fillPoint.intensity = phase.id === "ch4" ? 1.05 : 0.85;
      this.fillPoint.position.set(0, 2.2, 1.5);
    }

    // ------------------------------------------------------------------
    // Animaciones por capítulo
    // ------------------------------------------------------------------
    if (phase.id === "intro") {
      // Celular vibrando en rojo (pulso moderado para no teñir el suelo a marrón)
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

      // Tubos rojos pulsando hacia las antenas
      const sigPulse = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(t * 8));
      this.ch1SignalTubes.forEach((tube, i) => {
        tube.visible = !showTv && frame < CH1_TRUCK_OPEN_FROM;
        (tube.material as THREE.MeshStandardMaterial).emissiveIntensity =
          i % 2 === 0 ? sigPulse * 2.8 : (1.1 - sigPulse * 0.4) * 2.4;
      });

      // Apertura de puertas traseras del camión de reparto
      const openU = ramp(frame, CH1_TRUCK_OPEN_FROM, CH1_TRUCK_OPEN_TO);
      this.ch1TruckDoorL.rotation.y = -openU * Math.PI * 0.68;
      this.ch1TruckDoorR.rotation.y = openU * Math.PI * 0.68;
    }

    if (phase.id === "ch2") {
      // Cámara de seguridad barriendo la acera
      this.ch2CamPivot.rotation.y = Math.sin(t * 0.9) * 0.58;
    }

    if (phase.id === "ch3") {
      this.ch3FogLights.forEach((m, i) => {
        m.position.y = 1.2 + Math.sin(t * 2 + i) * 0.04;
      });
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
          tile.mat.color.set(off ? "#18212e" : "#2f507a");
        });
      }
    }

    if (phase.id === "ch5") {
      // Lluvia fina pseudoaleatoria afuera de la ventana cálida de Rosa
      this.ch5RainDrops.forEach((d) => {
        const fall = (t * d.speed + d.phase + d.baseY) % 1.48;
        d.mesh.position.y = 2.78 - fall;
      });
    }

    if (phase.id === "ch6") {
      // Pantalla iluminando la cara del actor
      this.ch6ScreenGlow.intensity = 1.8 + Math.sin(t * 5) * 0.2;

      // Tras los 2 segundos de silencio: luces rojas profundas y azules en la ventana
      const paneMat = this.ch6WindowPane.material as THREE.MeshStandardMaterial;
      if (frame >= CH6_BREACH_FRAME) {
        const flashRed = Math.floor((frame - CH6_BREACH_FRAME) / 5) % 2 === 0;
        this.policeRed.intensity = flashRed ? 10 : 0.6;
        this.policeBlue.intensity = flashRed ? 0.6 : 10;
        paneMat.emissive.set(flashRed ? "#e61919" : "#1a62ff");
        paneMat.emissiveIntensity = 1.35;
      } else {
        paneMat.emissive.set("#16263d");
        paneMat.emissiveIntensity = 0.55;
      }
    }

    if (phase.id === "outro") {
      // Puntos rojos y halos cerrándose lentamente alrededor del LowPolyActor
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
