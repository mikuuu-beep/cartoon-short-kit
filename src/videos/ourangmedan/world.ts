import * as THREE from "three";
import { applyShake, evalCameraPath, type CameraStop } from "../shared/cameraKit";
import { ToonStar } from "../shared/toonFx";
import {
  FPS,
  S5_EXPLOSION,
  SCENE_LENGTH,
  lerp,
  localFrame,
  sceneAt,
  smooth,
} from "./story";
import {
  ExplosionFx,
  Flashlight,
  FogBanks,
  RadioSparks,
  SmokeColumn,
  createGlowTexture,
  createHazardBarrelTexture,
  createSmokeTexture,
  morsePulse,
} from "./fx";

// ---------------------------------------------------------------------------
// Helpers de construcción
// ---------------------------------------------------------------------------
function extrudePolygon(points: [number, number][], depth: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) shape.lineTo(points[i][0], points[i][1]);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 1 });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return geo;
}

function stdMat(color: string, roughness = 0.8, metalness = 0.15) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, flatShading: true });
}

function addBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  cast = true,
  receive = true
) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = receive;
  parent.add(m);
  return m;
}

// ---------------------------------------------------------------------------
// Mundo Ourang Medan (entorno + luces + FX; los personajes low-poly viven en actors.tsx)
// ---------------------------------------------------------------------------
export class OurangWorld {
  root = new THREE.Group();
  sceneFog = new THREE.FogExp2("#08131f", 0.024);
  sceneBg = new THREE.Color("#050b14");

  private glowTex = createGlowTexture();
  private smokeTex = createSmokeTexture();

  // Luces globales
  private ambient = new THREE.AmbientLight("#6a8098", 0.45);
  private hemi = new THREE.HemisphereLight("#9dc2ff", "#081018", 0.5);
  private moon = new THREE.DirectionalLight("#9dc2ff", 0.9);

  // Mar
  private sea: THREE.Mesh;
  private seaGeo: THREE.PlaneGeometry;
  private seaBasePos: Float32Array;

  // Barco principal
  private ship = new THREE.Group();
  private bow = new THREE.Group();
  private stern = new THREE.Group();
  private radioGroup = new THREE.Group();
  private radioLampMat: THREE.MeshStandardMaterial;
  private radioHaloMat: THREE.SpriteMaterial;
  private radioLight: THREE.PointLight;
  private radioFill: THREE.PointLight;
  private radioSparks: RadioSparks;
  private centralCover!: THREE.Group;

  // Remolcador y cable
  private towGroup = new THREE.Group();

  // Linternas exteriores (los personajes low-poly se renderizan en actors.tsx)
  private extFlashA: Flashlight;
  private extFlashB: Flashlight;

  // Interior del puente (escena 3)
  private interior = new THREE.Group();
  private intFlash: Flashlight;

  // Escena 5
  private smoke: SmokeColumn;
  private explosion: ExplosionFx;

  // Escena 6
  private barrelGroup = new THREE.Group();
  private barrelSpin = new THREE.Group();
  private barrelRipple: THREE.Mesh;
  private barrelLight = new THREE.PointLight("#b9d4f2", 0, 14, 2);

  // Brillos cómic (toonFx.ToonStar)
  private mastStar = new ToonStar("#ffe6b8", 8, true);
  private towStar = new ToonStar("#ffd9a0", 8, true);
  private barrelStar = new ToonStar("#d6e8ff", 6, true);

  private fogBanks: FogBanks;

  constructor() {
    this.root.userData.noInk = true;

    // Brillos ToonStar (toonFx compartido)
    this.root.add(this.mastStar.mesh, this.towStar.mesh, this.barrelStar.mesh);

    // Luces base
    this.moon.position.set(-8, 16, 12);
    this.moon.castShadow = true;
    this.moon.shadow.mapSize.set(1024, 1024);
    this.moon.shadow.camera.near = 1;
    this.moon.shadow.camera.far = 70;
    this.moon.shadow.camera.left = -20;
    this.moon.shadow.camera.right = 20;
    this.moon.shadow.camera.top = 20;
    this.moon.shadow.camera.bottom = -20;
    this.root.add(this.ambient, this.hemi, this.moon, this.moon.target);

    // Mar low-poly
    this.seaGeo = new THREE.PlaneGeometry(190, 190, 48, 48);
    this.seaGeo.rotateX(-Math.PI / 2);
    this.seaBasePos = new Float32Array((this.seaGeo.attributes.position as THREE.BufferAttribute).array);
    const seaMat = new THREE.MeshStandardMaterial({
      color: "#06121f",
      roughness: 0.34,
      metalness: 0.38,
      flatShading: true,
    });
    this.sea = new THREE.Mesh(this.seaGeo, seaMat);
    this.sea.receiveShadow = true;
    this.root.add(this.sea);

    // Niebla en bancos
    this.fogBanks = new FogBanks(this.smokeTex);
    this.root.add(this.fogBanks.group);

    // Barco principal
    this.buildShip();
    this.root.add(this.ship);

    // Radio
    const radio = this.buildRadio();
    this.radioGroup = radio.group;
    this.radioLampMat = radio.lampMat;
    this.radioHaloMat = radio.haloMat;
    this.radioLight = radio.light;
    this.radioFill = radio.fill;
    this.bow.add(this.radioGroup);
    this.radioSparks = new RadioSparks([5.6, 3.36, 2.82], this.glowTex);
    this.root.add(this.radioSparks.group);

    // Remolcador + cable
    this.buildTow();
    this.root.add(this.towGroup);

    // Linternas exteriores (los conos y luces siguen aquí; los actores low-poly están en actors.tsx)
    this.extFlashA = new Flashlight(this.glowTex, "#cfe4ff", 1.45, 7.2);
    this.extFlashB = new Flashlight(this.glowTex, "#cfe4ff", 1.45, 7.2);
    this.root.add(this.extFlashA.group, this.extFlashB.group);

    // Interior del puente
    this.buildInterior();
    this.root.add(this.interior);
    this.intFlash = new Flashlight(this.glowTex, "#cfe4ff", 1.05, 5.4);
    this.interior.add(this.intFlash.group);

    // Humo y explosión escena 5
    this.smoke = new SmokeColumn([2.4, 2.55, 0], this.smokeTex, 30);
    this.root.add(this.smoke.group);
    this.explosion = new ExplosionFx([2.4, 2.6, 0], this.glowTex);
    this.root.add(this.explosion.group);

    // Barril escena 6
    this.buildBarrel();
    this.barrelRipple = this.buildBarrelRipple();
    this.root.add(this.barrelGroup, this.barrelRipple, this.barrelLight);
  }

  // -------------------------------------------------------------------------
  private buildShip() {
    this.ship.add(this.bow, this.stern);
    const hullMat = stdMat("#2a3743", 0.82, 0.22);
    const deckMat = stdMat("#465b6d", 0.3, 0.52);
    const coamMat = stdMat("#3f5163", 0.55, 0.4);
    const coverMat = stdMat("#4c6276", 0.46, 0.42);
    const ribMat = stdMat("#2c3c4b", 0.6, 0.45);
    const darkMat = new THREE.MeshStandardMaterial({ color: "#04080c", roughness: 0.95 });

    // Cascos
    const bowHull = extrudePolygon(
      [
        [0, -0.8],
        [0, 2.2],
        [10.2, 2.2],
        [13.0, 0.9],
        [12.6, -0.8],
      ],
      7.0
    );
    const bowHullMesh = new THREE.Mesh(bowHull, hullMat);
    bowHullMesh.castShadow = true;
    bowHullMesh.receiveShadow = true;
    this.bow.add(bowHullMesh);

    const sternHull = extrudePolygon(
      [
        [-12.2, -0.8],
        [-13.0, 0.4],
        [-13.0, 2.2],
        [0, 2.2],
        [0, -0.8],
      ],
      7.0
    );
    const sternHullMesh = new THREE.Mesh(sternHull, hullMat);
    sternHullMesh.castShadow = true;
    sternHullMesh.receiveShadow = true;
    this.stern.add(sternHullMesh);

    // Cubiertas metálicas mojadas
    addBox(this.bow, 13, 0.08, 6.85, 6.5, 2.26, 0, deckMat, false, true);
    addBox(this.stern, 13, 0.08, 6.85, -6.5, 2.26, 0, deckMat, false, true);

    // Escotillas de bodega
    const makeHatch = (parent: THREE.Object3D, x: number, w: number, d: number) => {
      const g = new THREE.Group();
      g.position.set(x, 0, 0);
      // Mamparo perimetral
      addBox(g, 0.18, 0.42, d + 0.36, -(w / 2 + 0.09), 2.46, 0, coamMat);
      addBox(g, 0.18, 0.42, d + 0.36, w / 2 + 0.09, 2.46, 0, coamMat);
      addBox(g, w, 0.42, 0.18, 0, 2.46, -(d / 2 + 0.09), coamMat);
      addBox(g, w, 0.42, 0.18, 0, 2.46, d / 2 + 0.09, coamMat);
      addBox(g, w, 0.05, d, 0, 2.5, 0, darkMat, false, false);
      const cover = new THREE.Group();
      addBox(cover, w, 0.16, d, 0, 2.75, 0, coverMat);
      addBox(cover, w + 0.06, 0.05, 0.1, 0, 2.855, -d / 3, ribMat);
      addBox(cover, w + 0.06, 0.05, 0.1, 0, 2.855, 0, ribMat);
      addBox(cover, w + 0.06, 0.05, 0.1, 0, 2.855, d / 3, ribMat);
      addBox(cover, 0.1, 0.05, d, -w / 3, 2.855, 0, ribMat);
      addBox(cover, 0.1, 0.05, d, w / 3, 2.855, 0, ribMat);
      g.add(cover);
      parent.add(g);
      return cover;
    };

    this.centralCover = makeHatch(this.bow, 2.4, 3.1, 3.2);
    makeHatch(this.bow, 7.0, 2.9, 3.2);
    makeHatch(this.stern, -2.6, 3.1, 3.2);

    // Superestructura del puente (mitad de popa)
    const houseMat = stdMat("#65788a", 0.82, 0.18);
    const roofMat = stdMat("#394854", 0.8, 0.22);
    addBox(this.stern, 4.4, 2.8, 6.0, -7.6, 3.7, 0, houseMat);
    addBox(this.stern, 4.8, 0.12, 6.3, -7.6, 5.12, 0, roofMat);
    addBox(this.stern, 3.0, 1.7, 4.4, -7.6, 5.95, 0, houseMat);
    addBox(this.stern, 3.5, 0.15, 4.9, -7.6, 6.86, 0, roofMat);

    const glassCold = new THREE.MeshStandardMaterial({
      color: "#1a2a38",
      emissive: "#8ab4d8",
      emissiveIntensity: 1.15,
      roughness: 0.3,
    });
    const glassWarm = new THREE.MeshStandardMaterial({
      color: "#3b2f22",
      emissive: "#e0aa5c",
      emissiveIntensity: 0.95,
      roughness: 0.4,
    });
    for (const wx of [-8.45, -7.6, -6.75]) {
      addBox(this.stern, 0.55, 0.5, 0.05, wx, 6.05, 2.22, glassCold, false, false);
    }
    for (const wx of [-8.7, -7.6, -6.5]) {
      addBox(this.stern, 0.62, 0.5, 0.05, wx, 4.0, 3.02, glassWarm, false, false);
    }

    // Chimenea
    const funnelMat = stdMat("#2f2b2a", 0.85, 0.2);
    const bandMat = stdMat("#742d25", 0.8, 0.2);
    const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.74, 3.6, 8), funnelMat);
    funnel.position.set(-10.6, 4.2, 0);
    funnel.castShadow = true;
    this.stern.add(funnel);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.69, 0.7, 8), bandMat);
    band.position.set(-10.6, 4.9, 0);
    this.stern.add(band);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.62, 0.35, 8), stdMat("#141618", 0.9, 0.2));
    rim.position.set(-10.6, 6.05, 0);
    this.stern.add(rim);

    // Mástiles
    const mastMat = stdMat("#2a3036", 0.7, 0.4);
    const mastMain = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 4.3, 6), mastMat);
    mastMain.position.set(-7.6, 8.95, 0);
    this.stern.add(mastMain);
    addBox(this.stern, 2.4, 0.06, 0.06, -7.6, 9.7, 0, mastMat);
    const mastLightMat = new THREE.MeshStandardMaterial({
      color: "#ffe2b0",
      emissive: "#ffd08a",
      emissiveIntensity: 1.1,
    });
    const mastLight = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 5), mastLightMat);
    mastLight.position.set(-7.6, 10.55, 0);
    this.stern.add(mastLight);
    const mastWarm = new THREE.PointLight("#d9b37a", 2.2, 12, 2);
    mastWarm.position.set(-7.6, 9.9, 0.4);
    this.stern.add(mastWarm);

    const foreMast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 6.8, 6), mastMat);
    foreMast.position.set(10.4, 5.7, 0);
    this.bow.add(foreMast);
    addBox(this.bow, 2.0, 0.06, 0.06, 10.4, 7.2, 0, mastMat);
    const foreLight = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), mastLightMat);
    foreLight.position.set(10.4, 9.15, 0);
    this.bow.add(foreLight);

    // Luces de cubierta (frías a proa, cálidas en el puente) para que la cubierta mojada lea de noche
    const deckLightA = new THREE.PointLight("#a9cdf5", 26, 26, 2);
    deckLightA.position.set(5.6, 7.6, 4.2);
    this.bow.add(deckLightA);
    const deckLightB = new THREE.PointLight("#a9cdf5", 16, 22, 2);
    deckLightB.position.set(10.8, 6.2, 3.4);
    this.bow.add(deckLightB);
    const deckLightC = new THREE.PointLight("#ffd4a0", 18, 22, 2);
    deckLightC.position.set(-7.6, 7.2, 4.4);
    this.stern.add(deckLightC);

    // Barandillas
    const railMat = stdMat("#55697b", 0.55, 0.45);
    const addRails = (parent: THREE.Object3D, x0: number, x1: number) => {
      for (const z of [-3.38, 3.38]) {
        const len = x1 - x0;
        addBox(parent, len, 0.05, 0.05, (x0 + x1) / 2, 3.16, z, railMat, false, false);
        addBox(parent, len, 0.04, 0.04, (x0 + x1) / 2, 2.72, z, railMat, false, false);
        const n = Math.max(2, Math.round(len / 1.55));
        for (let i = 0; i <= n; i++) {
          const px = lerp(x0, x1, i / n);
          addBox(parent, 0.05, 0.88, 0.05, px, 2.74, z, railMat, false, false);
        }
      }
    };
    addRails(this.bow, 0.35, 12.7);
    addRails(this.stern, -12.7, -0.35);

    // Detalles de cubierta
    const detailMat = stdMat("#556878", 0.58, 0.4);
    for (const [bx, bz] of [
      [11.4, 2.6],
      [11.4, -2.6],
      [-12.0, 2.6],
      [-12.0, -2.6],
      [1.0, 2.65],
      [1.0, -2.65],
    ] as [number, number][]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.5, 6), detailMat);
      b.position.set(bx, 2.55, bz);
      (bx > 0 ? this.bow : this.stern).add(b);
    }
    // Winche y respiraderos
    const winch = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 1.3, 8), detailMat);
    winch.rotation.x = Math.PI / 2;
    winch.position.set(10.9, 2.85, 0);
    this.bow.add(winch);
    for (const vz of [-1.0, 1.0]) {
      const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.9, 6), detailMat);
      vent.position.set(-4.8, 2.78, vz);
      this.stern.add(vent);
    }
  }

  // -------------------------------------------------------------------------
  private buildRadio() {
    const group = new THREE.Group();
    group.position.set(5.6, 3.36, 2.82);

    // Mesa / caja de apoyo
    const crate = addBox(group, 0.84, 0.76, 0.56, 0, -0.72, 0, stdMat("#3b2d20", 0.9, 0.05));
    crate.receiveShadow = true;

    const metal = stdMat("#3d4750", 0.42, 0.42);
    const darkMetal = stdMat("#202830", 0.5, 0.4);
    addBox(group, 1.0, 0.62, 0.46, 0, 0, 0, metal);

    // Panel frontal
    addBox(group, 0.9, 0.52, 0.03, 0, -0.02, 0.235, darkMetal, false, false);
    // Altavoz
    addBox(group, 0.34, 0.32, 0.025, -0.24, 0.03, 0.255, stdMat("#11161b", 0.9, 0.2), false, false);
    for (let i = 0; i < 4; i++) {
      addBox(group, 0.28, 0.018, 0.02, -0.24, -0.09 + i * 0.08, 0.273, stdMat("#3a444e", 0.6, 0.4), false, false);
    }
    // Perillas
    const knobMat = stdMat("#8c98a4", 0.35, 0.65);
    for (const [kx, ky] of [
      [0.03, 0.14],
      [0.18, 0.14],
      [0.33, 0.14],
    ] as [number, number][]) {
      const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.06, 8), knobMat);
      knob.rotation.x = Math.PI / 2;
      knob.position.set(kx, ky, 0.27);
      group.add(knob);
    }
    // Tecla Morse
    addBox(group, 0.2, 0.04, 0.12, 0.18, -0.17, 0.27, darkMetal, false, false);
    const keyMat = stdMat("#b9c4cf", 0.4, 0.7);
    addBox(group, 0.1, 0.035, 0.05, 0.18, -0.135, 0.27, keyMat, false, false);
    const knobTop = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 5), keyMat);
    knobTop.position.set(0.25, -0.1, 0.27);
    group.add(knobTop);

    // Piloto rojo
    const lampMat = new THREE.MeshStandardMaterial({
      color: "#ff4a36",
      emissive: "#ff2a18",
      emissiveIntensity: 2.2,
      roughness: 0.4,
    });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 6), lampMat);
    lamp.position.set(0.37, 0.18, 0.255);
    group.add(lamp);

    const haloMat = new THREE.SpriteMaterial({
      map: this.glowTex,
      color: "#ff3a22",
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    });
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0.37, 0.18, 0.32);
    halo.scale.setScalar(0.8);
    group.add(halo);

    const light = new THREE.PointLight("#ff3a24", 5.5, 7, 2);
    light.position.set(0.37, 0.18, 0.75);
    group.add(light);

    const fill = new THREE.PointLight("#b9d6ff", 1.4, 6, 2);
    fill.position.set(-0.5, 0.75, 1.5);
    group.add(fill);

    return { group, lampMat, haloMat, light, fill };
  }

  // -------------------------------------------------------------------------
  private buildTow() {
    const tow = new THREE.Group();
    const hullMat = stdMat("#2a3743", 0.82, 0.22);
    const deckMat = stdMat("#465b6d", 0.32, 0.5);
    const houseMat = stdMat("#65788a", 0.82, 0.18);

    const hullGeo = extrudePolygon(
      [
        [-11, -0.8],
        [-11, 2.1],
        [8.8, 2.1],
        [11, 0.8],
        [10.6, -0.8],
      ],
      6.4
    );
    const hull = new THREE.Mesh(hullGeo, hullMat);
    hull.castShadow = true;
    hull.receiveShadow = true;
    tow.add(hull);
    addBox(tow, 22, 0.08, 6.25, 0, 2.18, 0, deckMat, false, true);
    addBox(tow, 3.6, 2.5, 5.2, 3.8, 3.45, 0, houseMat);
    addBox(tow, 2.6, 1.5, 3.8, 3.8, 5.45, 0, houseMat);
    addBox(tow, 3.0, 0.14, 4.3, 3.8, 6.25, 0, stdMat("#2c343d", 0.8, 0.25));
    const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.62, 2.8, 8), stdMat("#2d2928", 0.85, 0.2));
    funnel.position.set(1.6, 4.3, 0);
    tow.add(funnel);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 3.6, 6), stdMat("#2a3036", 0.7, 0.4));
    mast.position.set(3.8, 8.05, 0);
    tow.add(mast);

    const warmGlass = new THREE.MeshStandardMaterial({
      color: "#3b2f22",
      emissive: "#e6b062",
      emissiveIntensity: 1.35,
      roughness: 0.4,
    });
    for (const wx of [3.1, 4.5]) {
      addBox(tow, 0.55, 0.45, 0.05, wx, 5.45, 1.93, warmGlass, false, false);
      addBox(tow, 0.5, 0.42, 0.05, wx, 3.5, 2.62, warmGlass, false, false);
    }
    const sternLampMat = new THREE.MeshStandardMaterial({
      color: "#ffe6bd",
      emissive: "#ffd69a",
      emissiveIntensity: 2.2,
      roughness: 0.4,
    });
    const sternLamp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), sternLampMat);
    sternLamp.position.set(-10.8, 3.75, 0.55);
    tow.add(sternLamp);

    const sternLight = new THREE.PointLight("#ffd49a", 14, 20, 2);
    sternLight.position.set(-10.8, 3.8, 0.9);
    tow.add(sternLight);
    const towDeckLight = new THREE.PointLight("#a9cdf5", 24, 24, 2);
    towDeckLight.position.set(-5.5, 7.4, 4.0);
    tow.add(towDeckLight);
    const towDeckLight2 = new THREE.PointLight("#a9cdf5", 18, 22, 2);
    towDeckLight2.position.set(0.5, 6.6, 4.4);
    tow.add(towDeckLight2);

    // Barandillas del remolcador
    const towRailMat = stdMat("#55697b", 0.55, 0.45);
    for (const z of [-3.12, 3.12]) {
      addBox(tow, 21.4, 0.05, 0.05, 0, 3.06, z, towRailMat, false, false);
      addBox(tow, 21.4, 0.04, 0.04, 0, 2.64, z, towRailMat, false, false);
      for (let i = 0; i < 11; i++) {
        addBox(tow, 0.05, 0.82, 0.05, -10.2 + i * 2.04, 2.65, z, towRailMat, false, false);
      }
    }

    tow.position.set(31, 0, 0);
    this.towGroup.add(tow);

    // Cable grueso de remolque con leve comba
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(13.0, 2.55, 0),
      new THREE.Vector3(16.5, 1.62, 0),
      new THREE.Vector3(20.0, 2.38, 0)
    );
    const cable = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 28, 0.15, 7, false),
      stdMat("#3a3936", 0.9, 0.15)
    );
    cable.castShadow = true;
    this.towGroup.add(cable);
    // Cable de acero tenso extra (línea superior) para que lea como remolque grueso
    const curve2 = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(13.0, 3.05, 0.12),
      new THREE.Vector3(16.5, 2.25, 0.12),
      new THREE.Vector3(20.0, 2.95, 0.12)
    );
    const cable2 = new THREE.Mesh(
      new THREE.TubeGeometry(curve2, 28, 0.075, 6, false),
      stdMat("#4a4844", 0.88, 0.2)
    );
    this.towGroup.add(cable2);
    this.towGroup.visible = false;
  }

  // -------------------------------------------------------------------------
  private buildInterior() {
    const floorMat = stdMat("#1a2632", 0.45, 0.35);
    const wallMat = stdMat("#2a3a4b", 0.9, 0.1);
    const darkWall = stdMat("#1c2733", 0.9, 0.1);
    const ceilingMat = stdMat("#16202a", 0.9, 0.1);
    const consoleMat = stdMat("#2f3b48", 0.6, 0.3);

    // Suelo, techo y paredes
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 14), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, 1.5);
    floor.receiveShadow = true;
    this.interior.add(floor);

    addBox(this.interior, 10, 0.15, 14, 0, 3.35, 1.5, ceilingMat, false, false);
    addBox(this.interior, 10, 3.4, 0.2, 0, 1.7, -3.85, wallMat, false, true);
    addBox(this.interior, 0.2, 3.4, 14, -5.1, 1.7, 1.5, darkWall, false, true);
    addBox(this.interior, 0.2, 3.4, 14, 5.1, 1.7, 1.5, darkWall, false, true);
    // Zócalos / paneles
    addBox(this.interior, 9.6, 1.0, 0.1, 0, 0.5, -3.72, darkWall, false, true);
    addBox(this.interior, 0.1, 1.0, 12.5, -4.96, 0.5, 1.0, darkWall, false, true);
    addBox(this.interior, 0.1, 1.0, 12.5, 4.96, 0.5, 1.0, darkWall, false, true);

    // Ventanas al mar nocturno
    const seaGlass = new THREE.MeshStandardMaterial({
      color: "#0e2438",
      emissive: "#1a3a5c",
      emissiveIntensity: 0.65,
      roughness: 0.35,
    });
    const frameMat = stdMat("#141c24", 0.8, 0.2);
    for (const wx of [-2.7, 0, 2.7]) {
      addBox(this.interior, 1.55, 1.15, 0.06, wx, 2.25, -3.72, seaGlass, false, false);
      addBox(this.interior, 0.07, 1.15, 0.09, wx, 2.25, -3.68, frameMat, false, false);
      addBox(this.interior, 1.55, 0.07, 0.09, wx, 2.25, -3.68, frameMat, false, false);
    }

    // Consolas de fondo
    addBox(this.interior, 8.6, 0.85, 0.85, 0, 0.43, -3.15, consoleMat);
    const screenA = new THREE.MeshStandardMaterial({
      color: "#0f2c24",
      emissive: "#2a7f68",
      emissiveIntensity: 0.45,
      roughness: 0.5,
    });
    const screenB = new THREE.MeshStandardMaterial({
      color: "#3a2c12",
      emissive: "#c08b38",
      emissiveIntensity: 0.35,
      roughness: 0.5,
    });
    addBox(this.interior, 1.0, 0.5, 0.06, -2.6, 1.32, -3.38, screenA, false, false);
    addBox(this.interior, 0.85, 0.45, 0.06, 2.4, 1.28, -3.38, screenB, false, false);
    addBox(this.interior, 0.7, 0.4, 0.06, 3.6, 1.25, -3.38, screenA, false, false);

    // Rack de radio lateral
    addBox(this.interior, 0.7, 2.2, 2.4, -4.55, 1.25, -2.4, consoleMat);
    addBox(this.interior, 0.75, 0.14, 0.75, 4.4, 1.25, -1.6, consoleMat);
    addBox(this.interior, 0.06, 0.55, 0.45, 4.02, 1.55, -1.6, screenB, false, false);

    // Pedestal del timón
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 1.05, 8), consoleMat);
    pedestal.position.set(-1.9, 0.525, -2.35);
    this.interior.add(pedestal);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.055, 6, 12), stdMat("#6b5a3e", 0.6, 0.4));
    wheel.position.set(-1.9, 1.32, -2.15);
    this.interior.add(wheel);
    for (let i = 0; i < 4; i++) {
      const spoke = addBox(this.interior, 0.62, 0.04, 0.04, 0, 0, 0, stdMat("#6b5a3e", 0.6, 0.4), false, false);
      spoke.position.set(-1.9, 1.32, -2.15);
      spoke.rotation.z = (i * Math.PI) / 4;
    }

    // Mesa de cartas
    addBox(this.interior, 1.5, 0.08, 0.9, 2.9, 0.86, -1.9, stdMat("#3a2c20", 0.85, 0.1));
    for (const [lx, lz] of [
      [2.25, -1.55],
      [3.55, -1.55],
      [2.25, -2.25],
      [3.55, -2.25],
    ] as [number, number][]) {
      addBox(this.interior, 0.08, 0.84, 0.08, lx, 0.42, lz, darkWall, false, false);
    }

    // Lámparas cenitales frías
    const lampMat = new THREE.MeshStandardMaterial({
      color: "#eaf3ff",
      emissive: "#d8e8ff",
      emissiveIntensity: 2.0,
      roughness: 0.4,
    });
    for (const [lx, lz] of [
      [-1.8, -0.4],
      [1.8, -1.8],
      [0, 2.4],
    ] as [number, number][]) {
      addBox(this.interior, 2.0, 0.05, 0.32, lx, 3.22, lz, lampMat, false, false);
    }
    const l1 = new THREE.PointLight("#d7e6ff", 10, 10, 2);
    l1.position.set(-1.8, 2.9, -0.4);
    const l2 = new THREE.PointLight("#d7e6ff", 9, 10, 2);
    l2.position.set(1.8, 2.9, -1.8);
    const l3 = new THREE.PointLight("#cfe2ff", 6, 9, 2);
    l3.position.set(0, 2.8, 2.4);
    this.interior.add(l1, l2, l3);

    // Silla caída junto a la mesa (detalle low-poly)
    const chair = new THREE.Group();
    addBox(chair, 0.5, 0.06, 0.5, 0, 0.46, 0, stdMat("#4a3b2e", 0.9, 0.05));
    for (const [cx, cz] of [
      [-0.2, -0.2],
      [0.2, -0.2],
      [-0.2, 0.2],
      [0.2, 0.2],
    ] as [number, number][]) {
      addBox(chair, 0.05, 0.46, 0.05, cx, 0.23, cz, stdMat("#3f3227", 0.9, 0.05), false, false);
    }
    addBox(chair, 0.5, 0.55, 0.05, 0, 0.75, -0.22, stdMat("#4a3b2e", 0.9, 0.05));
    chair.position.set(2.1, 0.28, 0.35);
    chair.rotation.set(0.2, 0.5, Math.PI / 2);
    this.interior.add(chair);

    this.interior.visible = false;
  }

  // -------------------------------------------------------------------------
  private buildBarrel() {
    this.barrelGroup.position.set(0, 0.24, 0);
    const hazardTex = createHazardBarrelTexture();
    const sideMat = new THREE.MeshStandardMaterial({
      map: hazardTex,
      emissive: "#1a2218",
      emissiveIntensity: 0.55,
      roughness: 0.68,
      metalness: 0.3,
      flatShading: true,
    });
    const endMat = stdMat("#44513e", 0.76, 0.32);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.5, 16, 1, false), [
      sideMat,
      endMat,
      endMat,
    ]);
    barrel.castShadow = true;
    barrel.receiveShadow = true;
    barrel.rotation.y = Math.PI; // el centro de la textura (símbolo) mira hacia +Z
    this.barrelSpin.add(barrel);

    // Aros metálicos horizontales alrededor del eje Y
    const ringMat = stdMat("#3d4a3c", 0.66, 0.42);
    for (const ry of [-0.47, 0, 0.47]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.508, 0.034, 6, 18), ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = ry;
      this.barrelSpin.add(ring);
    }
    // Tapón / boca superior
    const bung = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.07, 8), ringMat);
    bung.position.set(0.2, 0.77, 0.08);
    this.barrelSpin.add(bung);

    this.barrelGroup.add(this.barrelSpin);

    this.barrelLight.position.set(2.4, 3.0, 3.4);
    this.barrelLight.intensity = 0;
    this.barrelGroup.visible = false;
  }

  /** Anillo de espuma sobre la superficie del agua (no se mece con el barril). */
  private buildBarrelRipple(): THREE.Mesh {
    const ripple = new THREE.Mesh(
      new THREE.RingGeometry(0.78, 1.55, 28),
      new THREE.MeshBasicMaterial({
        color: "#8fb2cd",
        transparent: true,
        opacity: 0.13,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      })
    );
    ripple.rotation.x = -Math.PI / 2;
    ripple.position.set(0, 0.035, 0);
    ripple.visible = false;
    return ripple;
  }

  // -------------------------------------------------------------------------
  update(frame: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const span = sceneAt(frame);
    const sceneId = span.id;
    const lf = localFrame(frame);
    const timeSec = frame / FPS;

    // ---- reset común ----
    this.bow.position.set(0, 0, 0);
    this.bow.rotation.set(0, 0, 0);
    this.stern.position.set(0, 0, 0);
    this.stern.rotation.set(0, 0, 0);
    this.ship.visible = true;
    this.towGroup.visible = false;
    this.interior.visible = false;
    this.barrelGroup.visible = false;
    this.barrelRipple.visible = false;
    this.barrelLight.intensity = 0;
    this.mastStar.mesh.visible = false;
    this.towStar.mesh.visible = false;
    this.barrelStar.mesh.visible = false;
    this.extFlashA.setPose([0, 0, 0], 0, 0, 0);
    this.extFlashB.setPose([0, 0, 0], 0, 0, 0);
    this.intFlash.setPose([0, 0, 0], 0, 0, 0);
    this.smoke.update(timeSec, 0);
    this.radioSparks.group.visible = false;
    this.centralCover.visible = true;
    this.radioLight.intensity = 0;
    this.radioHaloMat.opacity = 0;
    this.radioLampMat.emissiveIntensity = 0.6;
    this.radioFill.intensity = 0;

    // ---- mar animado ----
    const calm = sceneId === 4 || sceneId === 6;
    const amp = calm ? 0.07 : sceneId === 1 ? 0.16 : sceneId === 5 ? 0.24 : 0.17;
    const pos = this.seaGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const ix = i * 3;
      const x = this.seaBasePos[ix];
      const z = this.seaBasePos[ix + 2];
      const y =
        amp *
        (Math.sin(x * 0.28 + timeSec * 0.95) * 0.5 +
          Math.sin(z * 0.36 + timeSec * 0.78) * 0.35 +
          Math.sin((x + z) * 0.52 + timeSec * 1.35) * 0.15);
      pos.setY(i, y);
    }
    pos.needsUpdate = true;
    this.seaGeo.computeVertexNormals();

    // ---- niebla / fondo ----
    const fogDensities: Record<number, number> = {
      1: 0.022,
      2: 0.024,
      3: 0.012,
      4: 0.01,
      5: 0.014,
      6: 0.02,
    };
    const fogColors: Record<number, string> = {
      1: "#0e2134",
      2: "#0d1e30",
      3: "#0b121c",
      4: "#10263c",
      5: "#0f1f2e",
      6: "#0c1d2f",
    };
    this.sceneFog.color.set(fogColors[sceneId]);
    this.sceneFog.density = fogDensities[sceneId];
    this.sceneBg.set(sceneId === 3 ? "#070d14" : "#0a1928");
    scene.fog = this.sceneFog;
    scene.background = this.sceneBg;

    // ---- luces base por escena ----
    this.moon.position.set(-8, 16, 12);
    switch (sceneId) {
      case 1:
        this.ambient.intensity = 0.95;
        this.ambient.color.set("#8aa3bd");
        this.hemi.intensity = 0.9;
        this.moon.intensity = 2.0;
        break;
      case 2:
        this.ambient.intensity = 0.7;
        this.ambient.color.set("#7d96b0");
        this.hemi.intensity = 0.72;
        this.moon.intensity = 1.7;
        break;
      case 3:
        this.ambient.intensity = 0.34;
        this.ambient.color.set("#6e84a0");
        this.hemi.intensity = 0.38;
        this.moon.intensity = 0.3;
        break;
      case 4:
        this.ambient.intensity = 0.95;
        this.ambient.color.set("#8aa3bd");
        this.hemi.intensity = 1.0;
        this.moon.intensity = 2.3;
        break;
      case 5:
        this.ambient.intensity = 0.85;
        this.ambient.color.set("#88a0ba");
        this.hemi.intensity = 0.9;
        this.moon.intensity = 1.9;
        break;
      case 6:
        this.ambient.intensity = 0.75;
        this.ambient.color.set("#7f98b4");
        this.hemi.intensity = 0.8;
        this.moon.intensity = 1.35;
        this.moon.position.set(-4, 10, 9);
        break;
    }

    // ---- radio (escena 1 principalmente) ----
    const lampOn = sceneId === 1 ? morsePulse(lf) : 0;
    if (sceneId === 1) {
      // Gancho 0-90: piloto rojo más agresivo y chispas más vivas durante el plano cercano.
      const hook = 1 - smooth(lf, 72, 100);
      const blink = 0.2 + 0.8 * lampOn;
      this.radioLampMat.emissiveIntensity = 0.7 + (3.6 + 1.9 * hook) * lampOn;
      this.radioHaloMat.opacity = 0.22 + (0.8 + 0.3 * hook) * lampOn;
      this.radioLight.intensity = 1.6 + (9.5 + 6.5 * hook) * lampOn;
      this.radioFill.intensity = 1.6 + 0.5 * hook;
      this.radioSparks.group.visible = true;
      this.radioSparks.update(lf);
      // el halo pulsa con el Morse (rojo más saturado en el gancho)
      this.radioLampMat.color.setRGB(1, 0.2 + 0.1 * blink, 0.16);
    } else if (sceneId === 2) {
      this.radioFill.intensity = 0.8;
      this.radioLight.intensity = 0.4 + 1.2 * morsePulse(lf + 60);
      this.radioHaloMat.opacity = 0.12;
      this.radioLampMat.emissiveIntensity = 1.0;
    } else if (sceneId === 4) {
      this.radioFill.intensity = 0;
      this.radioLampMat.emissiveIntensity = 0.4;
    } else {
      this.radioLampMat.emissiveIntensity = 0.25;
    }

    // ---- niebla en bancos ----
    const fogIntensity: Record<number, number> = { 1: 0.95, 2: 0.85, 3: 0, 4: 0.55, 5: 0.85, 6: 0.75 };
    this.fogBanks.update(timeSec, fogIntensity[sceneId]);

    // ---- escena 1 ----
    if (sceneId === 1) {
      // Destello cómic en el mástil cuando la cámara revela el barco
      const k = smooth(lf, 105, 190) * (0.55 + 0.12 * Math.sin(timeSec * 2.4));
      if (k > 0.01) {
        this.mastStar.show(k, new THREE.Vector3(-7.6, 10.55, 0.15), 2.9, cam, 0.2);
      }
    }

    // ---- escena 2: rescatistas caminando por cubierta ----
    // Los personajes low-poly (ToonActor 2D retirado) se posan en actors.tsx con las mismas trayectorias;
    // aquí solo se dirigen los haces de las linternas para conservar la iluminación original.
    if (sceneId === 2) {
      const u = lf / SCENE_LENGTH;
      const ax = lerp(-2.0, 1.7, u);
      const bx = lerp(-0.65, 3.05, u);
      const sweepA = Math.sin(timeSec * 1.1 + 0.3) * 0.34;
      const sweepB = Math.sin(timeSec * 0.9 + 2.1) * 0.38;
      this.extFlashA.setPose([ax + 0.5, 3.08, 2.55], Math.PI / 2 + sweepA, 0.1, 1);
      this.extFlashB.setPose([bx + 0.5, 3.08, -2.2], Math.PI / 2 + sweepB, 0.12, 0.95);
    }

    // ---- escena 3: interior del puente ----
    if (sceneId === 3) {
      this.ship.visible = false;
      this.interior.visible = true;
      // Linterna del rescatista izquierdo apuntando al suelo
      this.intFlash.setPose([-0.42, 1.02, 1.32], Math.atan2(0.65, -1.85), 0.24, 0.72);
    }

    // ---- escena 4: remolque ----
    if (sceneId === 4) {
      this.towGroup.visible = true;
      // Destello tenue en la luz de popa del remolcador
      this.towStar.show(0.42 + 0.08 * Math.sin(timeSec * 2.0), new THREE.Vector3(20.2, 3.78, 0.6), 2.1, cam, 0.15);
    }

    // ---- escena 5: humo, carrera, salto, explosión y hundimiento ----
    if (sceneId === 5) {
      // Humo denso desde la bodega central: erupción casi inmediata al entrar (0-16 frames),
      // más acelerado y con un pico extra justo antes de la detonación.
      const smokeIn = smooth(lf, 0, 16);
      const preBoom = smooth(lf, S5_EXPLOSION - 26, S5_EXPLOSION);
      const afterExp = lf >= S5_EXPLOSION ? 1 : 0;
      const smokeIntensity = smokeIn * (1.0 + 0.12 * Math.sin(timeSec * 2.2) + preBoom * 0.22 + afterExp * 0.38);
      const smokeTime = timeSec + 0.7 + (lf / FPS) * 0.18;
      this.smoke.update(smokeTime, smokeIntensity, 1.25);

      // La tapa de la bodega sale despedida con la explosión
      this.centralCover.visible = lf < S5_EXPLOSION;

      // (La carrera y el salto de los rescatistas low-poly se animan en actors.tsx)

      // Explosión
      this.explosion.update(lf, S5_EXPLOSION, timeSec);

      // El barco se parte y se hunde
      if (lf >= S5_EXPLOSION) {
        const e = smooth(lf, S5_EXPLOSION, S5_EXPLOSION + 120);
        this.bow.position.set(3.6 * e, -6.6 * e * e, 0.4 * e);
        this.bow.rotation.z = -0.36 * e;
        this.bow.rotation.x = 0.1 * e;
        this.stern.position.set(-2.4 * e, -6.2 * e * e, -0.3 * e);
        this.stern.rotation.z = 0.3 * e;
        this.stern.rotation.x = -0.08 * e;
      }
    } else {
      this.explosion.update(-1, S5_EXPLOSION, timeSec);
    }

    // ---- escena 6: barril semihundido a la deriva ----
    if (sceneId === 6) {
      this.ship.visible = false;
      this.barrelGroup.visible = true;
      this.barrelRipple.visible = true;
      this.barrelLight.intensity = 11;
      const bob = Math.sin(timeSec * 0.9) * 0.06;
      this.barrelGroup.position.set(
        Math.sin(timeSec * 0.3) * 0.18,
        0.24 + bob,
        Math.cos(timeSec * 0.26) * 0.1
      );
      this.barrelGroup.rotation.set(
        0.14 + Math.sin(timeSec * 0.62) * 0.07,
        0.2 + Math.sin(timeSec * 0.24) * 0.24,
        Math.cos(timeSec * 0.52) * 0.09
      );
      this.barrelSpin.rotation.set(0, Math.sin(timeSec * 0.22) * 0.2, 0);
      const rs = 1 + 0.05 * Math.sin(timeSec * 1.3);
      this.barrelRipple.scale.set(rs, rs, 1);
      (this.barrelRipple.material as THREE.MeshBasicMaterial).opacity = 0.1 + 0.04 * Math.sin(timeSec * 1.3);
      // Glint frío muy tenue sobre el aro superior del barril
      this.barrelStar.show(0.26 + 0.1 * Math.sin(timeSec * 1.6), new THREE.Vector3(0.34, 0.82 + bob, 0.42), 1.1, cam, 0.3);
    }
  }
}

// ---------------------------------------------------------------------------
// Cámara mediante cameraKit (suave, sin zooms bruscos)
// ---------------------------------------------------------------------------
const pathCache: Partial<Record<number, CameraStop[]>> = {};

function stopsForScene(sceneId: number): CameraStop[] {
  if (pathCache[sceneId]) return pathCache[sceneId]!;
  let stops: CameraStop[];
  switch (sceneId) {
    case 1:
      // Gancho: plano muy cercano y tenso de la radio ya en el frame 0, retroceso inmediato
      // (sin hold estático) y llegada dinámica a la silueta del barco en la niebla.
      stops = [
        { t: 0, p: [5.68, 3.56, 4.3], look: [5.92, 3.45, 3.05], fov: 34 },
        { t: 1.2, p: [6.25, 3.95, 6.2], look: [5.75, 3.45, 2.95], fov: 37, move: 1.2, ease: "soft" },
        { t: 3.4, p: [8.1, 5.0, 12.4], look: [1.6, 3.9, 1.2], fov: 40, move: 2.2, ease: "soft" },
        { t: 6.5, p: [10.0, 6.0, 20.2], look: [-2.6, 4.5, 0], fov: 42, move: 3.1, ease: "soft" },
        { t: 10, p: [8.4, 5.3, 17.6], look: [-2.8, 4.7, 0], fov: 42, move: 3.5, ease: "soft" },
      ];
      break;
    case 2:
      stops = [
        { t: 0, p: [-0.8, 5.4, 9.4], look: [-0.4, 3.55, 0], fov: 42 },
        { t: 10, p: [1.2, 5.2, 9.0], look: [1.6, 3.55, 0], fov: 42, move: 10, ease: "soft" },
      ];
      break;
    case 3:
      stops = [
        { t: 0, p: [0.3, 2.45, 8.0], look: [0.0, 0.85, -1.0], fov: 46 },
        { t: 10, p: [-0.15, 2.3, 7.5], look: [0.0, 0.82, -1.0], fov: 46, move: 10, ease: "soft" },
      ];
      break;
    case 4:
      stops = [
        { t: 0, p: [16.5, 4.4, 15.5], look: [16.5, 2.4, 0], fov: 42 },
        { t: 0.8, p: [16.5, 4.4, 15.5], look: [16.5, 2.4, 0], fov: 42 },
        { t: 10, p: [2.5, 4.9, 9.6], look: [2.4, 2.6, 0], fov: 42, move: 9.2, ease: "soft" },
      ];
      break;
    case 5:
      stops = [
        { t: 0, p: [0.9, 4.8, 9.0], look: [1.3, 3.3, 0.4], fov: 44 },
        { t: 10, p: [2.3, 6.5, 16.2], look: [2.0, 2.4, 0], fov: 44, move: 10, ease: "soft" },
      ];
      break;
    default:
      stops = [
        { t: 0, p: [2.2, 1.4, 3.8], look: [0.05, 0.46, 0], fov: 38 },
        { t: 10, p: [0.8, 0.98, 2.7], look: [0.05, 0.38, 0], fov: 39, move: 10, ease: "soft" },
      ];
      break;
  }
  pathCache[sceneId] = stops;
  return stops;
}

export function updateOurangCamera(frame: number, cam: THREE.PerspectiveCamera) {
  const span = sceneAt(frame);
  const lf = localFrame(frame);
  const timeSec = lf / FPS;
  const target = new THREE.Vector3();
  evalCameraPath(stopsForScene(span.id), timeSec, cam, target);
  if (span.id === 1) {
    // Screen shake sutil sincronizado con el ritmo Morse durante el gancho (frames 0-90):
    // cada punto/raya encendido da un pequeño golpe; las pausas solo dejan un temblor base.
    const hookShake = 1 - smooth(lf, 80, 98);
    if (hookShake > 0.002) {
      const on = morsePulse(lf);
      // Amplitud continua: temblor base + golpe cuando el punto/raya está encendido.
      const amp = (0.013 + 0.023 * on) * hookShake;
      applyShake(cam, timeSec, timeSec, amp);
    }
  } else if (span.id === 3) {
    // Giro 1: golpe de cámara al entrar al puente de mando y segundo beat con los cuerpos
    applyShake(cam, timeSec, 0, 0.08);
    applyShake(cam, timeSec, 6 / FPS, 0.038);
  } else if (span.id === 5) {
    // Giro 2: sacudida fuerte en la detonación + réplica secundaria
    applyShake(cam, timeSec, S5_EXPLOSION / FPS, 0.2);
    applyShake(cam, timeSec, (S5_EXPLOSION + 7) / FPS, 0.085);
  }
}

export function sceneFadeOpacity(frame: number): number {
  return smooth(frame, 1755, 1799.5);
}

export const OURANG_FPS = FPS;
