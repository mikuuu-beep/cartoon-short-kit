// Mundo 3D modular de "MostWanted30Days" (1920x1080, 30 fps, 15600 frames).
// Un único árbol Three.js persistente por capítulo: cero remounts costosos.
// Iluminación fría/roja en exteriores y cálida/ámbar ÚNICAMENTE en el Capítulo 5 (Rosa).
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
  private ch1SignalLines: THREE.Line[] = [];
  private ch1TruckDoorL: THREE.Group;
  private ch1TruckDoorR: THREE.Group;
  private ch1TruckGroup: THREE.Group;
  private ch1TvWall: THREE.Group;
  private ch2CamPivot: THREE.Group;
  private ch3FogLights: THREE.Mesh[] = [];
  private ch4MapGroup: THREE.Group;
  private ch4RoadGroup: THREE.Group;
  private ch4MapTiles: { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial; threshold: number }[] = [];
  private ch5RainDrops: THREE.Mesh[] = [];
  private ch6ScreenGlow: THREE.PointLight;
  private ch6WindowPane: THREE.Mesh;
  private outroDots: { mesh: THREE.Mesh; angle: number; baseR: number }[] = [];
  private alertStar: ToonStar;

  constructor() {
    // ------------------------------------------------------------------
    // Rig de iluminación compartido (se ajusta por capítulo en update)
    // ------------------------------------------------------------------
    this.ambient = new THREE.AmbientLight("#202a3d", 0.55);
    this.hemi = new THREE.HemisphereLight("#3b5175", "#0c0f14", 0.55);
    this.keyLight = new THREE.DirectionalLight("#a8c2e8", 1.15);
    this.keyLight.position.set(5, 8, 6);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);

    this.rimLight = new THREE.DirectionalLight("#ff3028", 0.65);
    this.rimLight.position.set(-5, 4, -5);

    this.fillPoint = new THREE.PointLight("#ff2b2b", 1.4, 14, 1.5);
    this.fillPoint.position.set(0, 2.2, 1.5);

    this.policeRed = new THREE.PointLight("#ff1e1e", 0, 14, 1.4);
    this.policeRed.position.set(-1.6, 2.1, -2.5);
    this.policeBlue = new THREE.PointLight("#1e6eff", 0, 14, 1.4);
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
  // INTRO: calle oscura, pantallas rojas y celular vibrando
  // ---------------------------------------------------------------------------
  private buildIntro(g: THREE.Group): THREE.Mesh {
    this.addGround(g, "#11151d");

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
      [-5.2, 3.2, -5.0, 2.8],
      [0.0, 3.8, -6.2, 3.6],
      [5.4, 3.0, -4.8, 2.6],
    ];
    for (const [x, h, z, w] of buildingCoords) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 1.8), mkStd("#181e29", 0.9));
      b.position.set(x, h / 2, z);
      b.castShadow = true;
      b.receiveShadow = true;
      g.add(b);

      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(w * 0.82, 1.15),
        new THREE.MeshBasicMaterial({ map: screenTex })
      );
      screen.position.set(x, Math.min(h - 1.1, 2.45), z + 0.92);
      g.add(screen);
      this.introScreens.push(screen);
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
  // CAP 1: antenas con líneas rojas + camión de yogur + muro de TVs
  // ---------------------------------------------------------------------------
  private buildCh1(g: THREE.Group) {
    this.addGround(g, "#131720");

    // Antenas de telecomunicación al fondo
    const towerPositions: [number, number][] = [
      [-4.2, -5.5],
      [4.2, -5.2],
      [0.2, -7.2],
    ];
    for (const [x, z] of towerPositions) {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.16, 6.2, 6),
        mkStd("#2e3542", 0.7, 0.4)
      );
      pole.position.set(x, 3.1, z);
      g.add(pole);

      const beacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 8, 6),
        mkEmissive("#ff2929", "#ff2929", 3.0)
      );
      beacon.position.set(x, 6.3, z);
      g.add(beacon);

      // Líneas rojas curvas saliendo desde el celular apagado hacia la antena
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(-0.2, 1.15, 0.3),
        new THREE.Vector3(x * 0.45, 4.4, z * 0.45),
        new THREE.Vector3(x, 6.1, z)
      );
      const pts = curve.getPoints(28);
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({ color: "#ff2d2d", transparent: true, opacity: 0.9 });
      const line = new THREE.Line(geo, mat);
      g.add(line);
      this.ch1SignalLines.push(line);
    }

    // Camión de reparto low-poly (puertas traseras animadas + cajas de yogur)
    const truckGroup = new THREE.Group();
    truckGroup.position.set(0, 0, -2.5);

    const cargoBody = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 2.0, 3.4),
      mkStd("#dce3ec", 0.78)
    );
    cargoBody.position.set(0, 1.55, -1.7);
    cargoBody.castShadow = true;
    cargoBody.receiveShadow = true;
    truckGroup.add(cargoBody);

    // Interior oscuro visible al abrir puertas
    const interior = new THREE.Mesh(
      new THREE.BoxGeometry(2.05, 1.75, 0.04),
      mkStd("#1e2938", 0.9)
    );
    interior.position.set(0, 1.55, 0.02);
    truckGroup.add(interior);

    // Cajas de yogur apiladas (blanco + azul claro)
    const yogurtTex = makeCanvasTexture(256, 128, (ctx, w, h) => {
      ctx.fillStyle = "#f2f8ff";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#2b86d6";
      ctx.fillRect(0, 0, w, 34);
      ctx.fillStyle = "#164d85";
      ctx.font = "900 38px Arial";
      ctx.textAlign = "center";
      ctx.fillText("YOGUR", w / 2, 86, w - 28);
    });
    const crateMat = new THREE.MeshStandardMaterial({ map: yogurtTex, roughness: 0.65 });
    for (let row = 0; row < 3; row++) {
      for (let col = -1; col <= 1; col++) {
        const crate = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 0.16), crateMat);
        crate.position.set(col * 0.62, 0.96 + row * 0.45, 0.12);
        truckGroup.add(crate);
      }
    }

    // Puertas traseras articuladas
    const doorGeo = new THREE.BoxGeometry(1.08, 1.88, 0.08);
    const doorMat = mkStd("#cfd7e2", 0.72);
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

    // Ruedas
    const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.28, 10);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelMat = mkStd("#12151a", 0.95);
    for (const wx of [-1.18, 1.18]) {
      for (const wz of [-0.9, -2.7]) {
        const w = new THREE.Mesh(wheelGeo, wheelMat);
        w.position.set(wx, 0.42, wz);
        truckGroup.add(w);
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
      // Silueta facial pixelada
      ctx.fillStyle = "#2b3b52";
      ctx.beginPath();
      ctx.arc(w / 2, 105, 58, 0, Math.PI * 2);
      ctx.fill();
    });
    const tvMat = new THREE.MeshBasicMaterial({ map: tvTex });
    for (let rx = -1; rx <= 1; rx++) {
      for (let ry = 0; ry < 2; ry++) {
        const frameBox = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.25, 0.16), mkStd("#171b22", 0.7));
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
  // CAP 2: cajero rojo "CUENTA BLOQUEADA" + cámara barriendo con cono de luz
  // ---------------------------------------------------------------------------
  private buildCh2(g: THREE.Group): THREE.Group {
    this.addGround(g, "#161b24");

    // Pared de edificio detrás
    const wall = new THREE.Mesh(new THREE.BoxGeometry(16, 5.2, 1), mkStd("#1e2531", 0.92));
    wall.position.set(0, 2.6, -2.5);
    wall.receiveShadow = true;
    g.add(wall);

    // Cajero rojo low-poly
    const atmBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 2.15, 0.85),
      mkStd("#2a323f", 0.75)
    );
    atmBody.position.set(-1.6, 1.08, -1.65);
    atmBody.castShadow = true;
    g.add(atmBody);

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

    // Poste y cámara de seguridad con cono de luz barriendo la acera
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.08, 3.6, 6),
      mkStd("#384252", 0.6)
    );
    pole.position.set(2.4, 1.8, -1.8);
    g.add(pole);

    const pivot = new THREE.Group();
    pivot.position.set(2.4, 3.4, -1.8);
    const camBox = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.42), mkStd("#cfd6e0", 0.5));
    camBox.position.set(0, 0, 0.18);
    pivot.add(camBox);

    const coneGeo = new THREE.ConeGeometry(1.75, 4.4, 14, 1, true);
    coneGeo.translate(0, -2.2, 0);
    const coneMat = new THREE.MeshBasicMaterial({
      color: "#ffd6d6",
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.rotation.x = -Math.PI * 0.28;
    pivot.add(cone);

    g.add(pivot);
    return pivot;
  }

  // ---------------------------------------------------------------------------
  // CAP 3: noche con niebla, celulares encendidos y puestos de mercado
  // ---------------------------------------------------------------------------
  private buildCh3(g: THREE.Group) {
    this.addGround(g, "#10141c");

    // Puestos del mercado ruidoso
    const awningColors = ["#7e2929", "#2c5d78", "#8f6c27", "#3d485c"];
    for (let i = 0; i < 4; i++) {
      const x = -4.8 + i * 3.2;
      const z = -3.8 - (i % 2) * 1.1;
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.0, 1.1), mkStd("#232936", 0.9));
      base.position.set(x, 0.5, z);
      g.add(base);

      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 0.12, 1.4),
        mkStd(awningColors[i], 0.85)
      );
      awning.position.set(x, 2.35, z);
      awning.rotation.x = 0.2;
      g.add(awning);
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
  // CAP 4: mapa 3D apagándose por zonas + camino rural oscuro con pan/agua/recorte
  // ---------------------------------------------------------------------------
  private buildCh4(g: THREE.Group) {
    const mapGroup = new THREE.Group();
    const mapBase = new THREE.Mesh(new THREE.BoxGeometry(10, 0.2, 8), mkStd("#0c1118", 0.92));
    mapBase.position.set(0, -0.1, 0);
    mapGroup.add(mapBase);

    const tileGeo = new THREE.BoxGeometry(1.1, 0.12, 1.1);
    let idx = 0;
    for (let gx = -3; gx <= 3; gx++) {
      for (let gz = -2; gz <= 2; gz++) {
        const mat = mkEmissive("#22344d", "#33aaff", 1.15, 0.5);
        const tile = new THREE.Mesh(tileGeo, mat);
        tile.position.set(gx * 1.28, 0.06 + ((idx * 7) % 3) * 0.04, gz * 1.28);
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

    // Camino rural oscuro
    const roadGroup = new THREE.Group();
    this.addGround(roadGroup, "#14181e");
    const road = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 24), mkStd("#1d2026", 0.95));
    road.rotation.x = -Math.PI / 2;
    road.position.y = 0.01;
    roadGroup.add(road);

    // Postes sin luz
    for (let z = -8; z <= 4; z += 4) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.8, 6), mkStd("#262b33", 0.9));
      post.position.set(-2.3, 1.9, z);
      roadGroup.add(post);
    }

    // Pan, agua y recorte de periódico junto a la carretera
    const bread = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.16, 0.2),
      mkStd("#c48f52", 0.92)
    );
    bread.position.set(0.55, 0.08, -0.35);
    roadGroup.add(bread);

    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.07, 0.26, 8),
      new THREE.MeshStandardMaterial({ color: "#7cc8ff", transparent: true, opacity: 0.72, roughness: 0.2 })
    );
    water.position.set(0.9, 0.13, -0.3);
    roadGroup.add(water);

    const clipping = new THREE.Mesh(
      new THREE.PlaneGeometry(0.45, 0.34),
      mkStd("#d8d1bd", 0.95)
    );
    clipping.rotation.x = -Math.PI / 2;
    clipping.rotation.z = 0.24;
    clipping.position.set(0.45, 0.025, 0.05);
    roadGroup.add(clipping);

    roadGroup.visible = false;
    g.add(roadGroup);

    return { mapGroup, roadGroup };
  }

  // ---------------------------------------------------------------------------
  // CAP 5: refugio CÁLIDO de Rosa (cocina/tienda), lluvia afuera, teléfono viejo, calendario
  // ---------------------------------------------------------------------------
  private buildCh5(g: THREE.Group) {
    this.addGround(g, "#3b2618", 22);

    // Paredes cálidas de madera/crema
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(10, 4.4, 0.3), mkStd("#6d4628", 0.92));
    backWall.position.set(0, 2.2, -2.6);
    backWall.receiveShadow = true;
    g.add(backWall);

    // Mostrador de madera de Rosa
    const counter = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.02, 0.9), mkStd("#8b5a34", 0.85));
    counter.position.set(0, 0.51, -1.1);
    counter.castShadow = true;
    counter.receiveShadow = true;
    g.add(counter);

    // Bombilla cálida colgante
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 10, 8),
      mkEmissive("#ffe8b0", "#ffbb55", 3.4, 0.2)
    );
    bulb.position.set(0, 3.1, -0.6);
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

    // Ventana con lluvia cayendo afuera
    const winFrame = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 1.6),
      mkEmissive("#1a2b3d", "#243b55", 0.9, 0.2)
    );
    winFrame.position.set(-2.1, 2.05, -2.42);
    g.add(winFrame);

    const dropGeo = new THREE.BoxGeometry(0.018, 0.22, 0.018);
    const dropMat = new THREE.MeshBasicMaterial({ color: "#a8d4ff", transparent: true, opacity: 0.7 });
    for (let i = 0; i < 18; i++) {
      const drop = new THREE.Mesh(dropGeo, dropMat);
      drop.position.set(-3.0 + (i % 6) * 0.36, 1.4 + Math.floor(i / 6) * 0.5, -2.38);
      g.add(drop);
      this.ch5RainDrops.push(drop);
    }
  }

  // ---------------------------------------------------------------------------
  // CAP 6: habitación oscura, pantalla iluminando cara, calendario con círculo, ventana policial
  // ---------------------------------------------------------------------------
  private buildCh6(g: THREE.Group) {
    this.addGround(g, "#0b0e14", 18);

    const wall = new THREE.Mesh(new THREE.BoxGeometry(10, 4.4, 0.3), mkStd("#121722", 0.95));
    wall.position.set(0, 2.2, -2.2);
    g.add(wall);

    // Mesa y pantalla iluminando la cara del actor
    const desk = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.76, 0.7), mkStd("#1b212e", 0.9));
    desk.position.set(0, 0.38, 0.9);
    g.add(desk);

    const laptop = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.36, 0.03),
      mkEmissive("#c7dfff", "#4b8cff", 2.4, 0.2)
    );
    laptop.position.set(0, 0.94, 0.85);
    g.add(laptop);

    const screenGlow = new THREE.PointLight("#7cb5ff", 2.6, 5.5, 1.5);
    screenGlow.position.set(0, 1.15, 0.65);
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
      // Círculo rojo alrededor del 30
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

    // Ventana para luces rojas y azules policiales
    const windowPane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 1.5),
      mkEmissive("#0d1522", "#16263d", 0.6, 0.25)
    );
    windowPane.position.set(-1.3, 1.85, -1.98);
    g.add(windowPane);

    return { screenGlow, windowPane };
  }

  // ---------------------------------------------------------------------------
  // CIERRE: anillo de puntos rojos cerrándose alrededor del actor
  // ---------------------------------------------------------------------------
  private buildOutro(g: THREE.Group) {
    this.addGround(g, "#0b0d12", 42);
    const grid = new THREE.GridHelper(32, 24, "#2c1114", "#1b1e26");
    grid.position.y = 0.02;
    g.add(grid);

    const dotGeo = new THREE.SphereGeometry(0.18, 10, 8);
    const dotMat = new THREE.MeshBasicMaterial({ color: "#ff2d2d" });
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      const baseR = 6.2 + (i % 2) * 1.1;
      const m = new THREE.Mesh(dotGeo, dotMat);
      m.position.set(Math.cos(angle) * baseR, 0.2, Math.sin(angle) * baseR);
      g.add(m);
      this.outroDots.push({ mesh: m, angle, baseR });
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
      this.ambient.intensity = 0.78;
      this.hemi.color.set("#ffd8a6");
      this.hemi.groundColor.set("#4a2c16");
      this.hemi.intensity = 0.72;
      this.keyLight.color.set("#ffba66");
      this.keyLight.intensity = 1.65;
      this.rimLight.color.set("#ff8f3a");
      this.rimLight.intensity = 0.55;
      this.fillPoint.color.set("#ffaa44");
      this.fillPoint.intensity = 2.6;
      this.fillPoint.position.set(0, 2.8, -0.5);
    } else if (phase.id === "ch6") {
      scene.background = new THREE.Color("#07090e");
      scene.fog = new THREE.FogExp2("#07090e", 0.06);
      this.ambient.color.set("#162030");
      this.ambient.intensity = 0.25;
      this.hemi.color.set("#1e2d45");
      this.hemi.groundColor.set("#050608");
      this.hemi.intensity = 0.25;
      this.keyLight.color.set("#4e78b8");
      this.keyLight.intensity = 0.4;
      this.rimLight.color.set("#ff2e2e");
      this.rimLight.intensity = frame >= CH6_BREACH_FRAME ? 1.8 : 0.2;
      this.fillPoint.color.set("#4e8cff");
      this.fillPoint.intensity = 0.9;
      this.fillPoint.position.set(0, 1.3, 0.7);
    } else if (phase.id === "outro") {
      scene.background = new THREE.Color("#06070b");
      scene.fog = new THREE.FogExp2("#06070b", 0.045);
      this.ambient.color.set("#261215");
      this.ambient.intensity = 0.45;
      this.keyLight.color.set("#d8e2f0");
      this.keyLight.intensity = 0.85;
      this.rimLight.color.set("#ff2424");
      this.rimLight.intensity = 1.35;
      this.fillPoint.color.set("#ff2424");
      this.fillPoint.intensity = 1.6;
      this.fillPoint.position.set(0, 2.6, 0);
    } else {
      // Fría / roja en exteriores (Intro, Ch1, Ch2, Ch3, Ch4)
      scene.background = new THREE.Color(phase.id === "ch3" ? "#0d121a" : "#0b101a");
      scene.fog = new THREE.FogExp2(
        phase.id === "ch3" ? "#161e2b" : "#0b101a",
        phase.id === "ch3" ? 0.085 : 0.042
      );
      this.ambient.color.set("#293b54");
      this.ambient.intensity = 0.52;
      this.hemi.color.set("#435d82");
      this.hemi.groundColor.set("#0e131b");
      this.hemi.intensity = 0.5;
      this.keyLight.color.set("#a9c6f0");
      this.keyLight.intensity = 1.05;
      this.rimLight.color.set("#ff2b2b");
      this.rimLight.intensity = 0.9;
      this.fillPoint.color.set(phase.id === "ch4" ? "#4ca6ff" : "#ff2c2c");
      this.fillPoint.intensity = phase.id === "ch4" ? 1.1 : 1.5;
      this.fillPoint.position.set(0, 2.2, 1.5);
    }

    // ------------------------------------------------------------------
    // Animaciones por capítulo
    // ------------------------------------------------------------------
    if (phase.id === "intro") {
      // Celular vibrando en rojo
      const buzz = Math.sin(frame * 2.1) * 0.018;
      this.introPhone.position.set(-0.26 + buzz, 1.18 + Math.cos(frame * 1.7) * 0.01, 0.35);
      const pulse = 0.65 + 0.35 * Math.sin(t * 7);
      this.fillPoint.intensity = 1.2 + pulse * 1.1;
      if (frame < 120) {
        this.alertStar.show(pulse * 0.6, new THREE.Vector3(-0.26, 1.22, 0.4), 0.75, cam, t * 1.8);
      }
    }

    if (phase.id === "ch1") {
      const showTv = frame >= CH1_TV_HEADLINE_FROM;
      this.ch1TruckGroup.visible = !showTv;
      this.ch1TvWall.visible = showTv;

      // Líneas rojas pulsando hacia las antenas
      const sigPulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 8));
      this.ch1SignalLines.forEach((line, i) => {
        line.visible = !showTv && frame < CH1_TRUCK_OPEN_FROM;
        (line.material as THREE.LineBasicMaterial).opacity =
          i % 2 === 0 ? sigPulse : 1 - sigPulse * 0.5;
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
          tile.mat.emissiveIntensity = off ? 0.02 : 1.15;
          tile.mat.color.set(off ? "#12161d" : "#22344d");
        });
      }
    }

    if (phase.id === "ch5") {
      // Lluvia afuera de la ventana cálida de Rosa
      this.ch5RainDrops.forEach((d, i) => {
        const fall = (t * 3.8 + i * 0.37) % 1.45;
        d.position.y = 2.75 - fall;
      });
    }

    if (phase.id === "ch6") {
      // Pantalla iluminando la cara del actor
      this.ch6ScreenGlow.intensity = 2.2 + Math.sin(t * 5) * 0.25;

      // Tras los 2 segundos de silencio: luces rojas y azules policiales en la ventana
      const paneMat = this.ch6WindowPane.material as THREE.MeshStandardMaterial;
      if (frame >= CH6_BREACH_FRAME) {
        const flashRed = Math.floor((frame - CH6_BREACH_FRAME) / 5) % 2 === 0;
        this.policeRed.intensity = flashRed ? 12 : 0.6;
        this.policeBlue.intensity = flashRed ? 0.6 : 12;
        paneMat.emissive.set(flashRed ? "#ff2020" : "#1e6eff");
        paneMat.emissiveIntensity = 2.8;
      } else {
        paneMat.emissive.set("#16263d");
        paneMat.emissiveIntensity = 0.55;
      }
    }

    if (phase.id === "outro") {
      // Puntos rojos cerrándose lentamente alrededor del LowPolyActor
      const u = ramp(frame, phase.from, phase.to);
      this.outroDots.forEach((d, i) => {
        const r = Math.max(1.1, d.baseR * (1 - u * 0.72));
        const a = d.angle + t * 0.12 * (i % 2 === 0 ? 1 : -1);
        d.mesh.position.set(Math.cos(a) * r, 0.22, Math.sin(a) * r);
      });
    }
  }
}
