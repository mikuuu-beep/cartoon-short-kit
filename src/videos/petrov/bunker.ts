// Bunker set for the Petrov micro-documentary: one cold Soviet control room at night, used by scenes 1-6, 7a and 8.
// All solid geometry uses the shared toon material from toonEnv.ts, a shared ToonActor (extended with uniform,
// cap and moustache) plays Petrov, and the screens / timer / hand are procedural canvas textures.
import * as THREE from "three";
import { NOINK } from "../bridge/ink";
import { ToonActor } from "../shared/toonActor";
import { makeToonMat } from "../shared/toonEnv";
import {
  drawConsolePanel,
  drawGroundRadar,
  drawHand,
  drawPhoneLabel,
  drawRadar,
  drawTimer,
  drawWallSign,
  type RadarState,
} from "./textures";

const makeCanvas = (w: number, h: number) => {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  return { canvas, ctx };
};

const texOf = (canvas: HTMLCanvasElement) => {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

export type Bunker = ReturnType<typeof buildBunker>;

export function buildBunker() {
  const group = new THREE.Group();
  group.name = "bunker";

  const box = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    group.add(m);
    return m;
  };
  const cyl = (rt: number, rb: number, h: number, mat: THREE.Material, x: number, y: number, z: number, seg = 14) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z);
    group.add(m);
    return m;
  };

  // ------------------------------------------------------------------ room shell
  const floorMat = makeToonMat("#232c3c");
  const wallMat = makeToonMat("#1b2536");
  const ribMat = makeToonMat("#28364d");
  const ribDark = makeToonMat("#1f2b3e");
  const steelMat = makeToonMat("#34445e");
  const darkMat = makeToonMat("#141a26");

  box(18.6, 0.3, 20.0, floorMat, 0, -0.15, 0); // floor
  box(18.6, 8.5, 0.4, wallMat, 0, 4.25, -9.7); // back (radar) wall
  box(18.6, 8.5, 0.4, wallMat, 0, 4.25, 9.7); // front wall (seen behind Petrov)
  box(0.4, 8.5, 20.0, wallMat, -9.2, 4.25, 0); // left wall
  box(0.4, 8.5, 20.0, wallMat, 9.2, 4.25, 0); // right wall
  box(19.0, 0.4, 20.4, darkMat, 0, 8.3, 0); // ceiling

  // floor walkway strip (lighter tiles leading to the console)
  box(2.6, 0.03, 16.0, makeToonMat("#2d3a50"), 0, 0.012, -0.6);
  for (let i = 0; i < 9; i++) box(2.64, 0.035, 0.06, makeToonMat("#1d283a"), 0, 0.016, -8.0 + i * 1.9);

  // back wall ribs + beams
  for (const x of [-8.3, -6.2, -4.3, 4.3, 6.2, 8.3]) box(0.3, 8.2, 0.42, ribMat, x, 4.1, -9.42);
  box(18.4, 0.3, 0.45, ribMat, 0, 7.35, -9.42);
  box(18.4, 0.3, 0.45, ribMat, 0, 0.9, -9.42);

  // front wall ribs + beams
  for (const x of [-8.3, -6.2, -1.9, 1.9, 6.4, 8.3]) box(0.3, 8.2, 0.42, ribMat, x, 4.1, 9.42);
  box(18.4, 0.3, 0.45, ribMat, 0, 7.35, 9.42);
  box(18.4, 0.3, 0.45, ribMat, 0, 0.9, 9.42);

  // ceiling beams, cable trays
  for (let i = 0; i < 6; i++) box(18.6, 0.42, 0.34, ribDark, 0, 7.96, -8.0 + i * 3.2);
  for (const x of [-4.6, 4.6]) box(0.28, 0.16, 19.6, ribDark, x, 7.6, 0);

  // left wall: pipes and valves
  for (const [py, pr] of [[6.1, 0.13], [6.5, 0.1], [6.9, 0.15]] as Array<[number, number]>) {
    const p = cyl(pr, pr, 19.4, makeToonMat("#2c3b54"), -8.82, py, 0, 12);
    p.rotation.x = Math.PI / 2;
  }
  for (const z of [-5.5, 0.5, 6.0]) {
    const v = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.045, 8, 16), makeToonMat("#b33a32"));
    v.position.set(-8.72, 4.9, z);
    v.rotation.y = Math.PI / 2;
    group.add(v);
  }

  // right wall: electrical cabinets with tiny status LEDs
  const ledMats = [makeToonMat("#0f1b16"), makeToonMat("#43d17a"), makeToonMat("#f2b632"), makeToonMat("#E53935")];
  for (let i = 0; i < 6; i++) {
    const z = -8.0 + i * 3.1;
    box(0.55, 3.1, 1.7, i % 2 ? makeToonMat("#2e3f58") : makeToonMat("#27364c"), 8.72, 1.55, z);
    box(0.08, 0.5, 0.5, ribDark, 8.43, 2.55, z);
    for (let k = 0; k < 3; k++) {
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.07, 0.07), ledMats[(i + k) % 4]);
      led.position.set(8.48, 2.68 - k * 0.13, z + 0.1 - k * 0.09);
      led.layers.set(NOINK);
      group.add(led);
    }
  }

  // ------------------------------------------------------------------ main radar wall
  const radarCv = makeCanvas(1024, 1024);
  const radarTex = texOf(radarCv.canvas);
  const radarState: RadarState = { sweep: 0, time: 0, arcs: [0, 0, 0, 0, 0], counter: 1, alert: 0, blink: 0 };
  drawRadar(radarCv.ctx, radarState);
  box(5.25, 5.25, 0.36, makeToonMat("#0c1320"), 0, 4.3, -9.46);
  const radarMat = new THREE.MeshBasicMaterial({ map: radarTex });
  radarMat.color.setRGB(1.32, 1.32, 1.32);
  const radarScreen = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 4.8), radarMat);
  radarScreen.position.set(0, 4.3, -9.265);
  group.add(radarScreen);
  // corner bolts on the radar frame
  for (const [bx, by] of [[-2.48, 1.83], [2.48, 1.83], [-2.48, 6.77], [2.48, 6.77]]) {
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 8), steelMat);
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(bx, by, -9.26);
    group.add(bolt);
  }

  // side monitors on the back wall
  const sideTex = (title: string, rows: string[], accent: string) => {
    const c = makeCanvas(512, 384);
    const g = c.ctx;
    g.fillStyle = "#04130e";
    g.fillRect(0, 0, 512, 384);
    g.fillStyle = "rgba(0,0,0,0.22)";
    for (let y = 0; y < 384; y += 4) g.fillRect(0, y, 512, 1.5);
    g.strokeStyle = accent;
    g.lineWidth = 6;
    g.strokeRect(10, 10, 492, 364);
    g.fillStyle = accent;
    g.font = '800 34px "PetrovSans", "Arial Narrow", Arial, sans-serif';
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(title, 256, 58);
    g.strokeStyle = "rgba(255,255,255,0.18)";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(30, 92);
    g.lineTo(482, 92);
    g.stroke();
    g.textAlign = "left";
    g.font = '800 27px "PetrovSans", "Arial Narrow", Arial, sans-serif';
    rows.forEach((r, i) => {
      const y = 136 + i * 62;
      g.fillStyle = i === 1 ? "#ff6b60" : "rgba(200, 250, 220, 0.88)";
      g.fillText(r, 36, y);
      g.fillStyle = i === 1 ? accent : "rgba(67, 209, 122, 0.65)";
      g.fillRect(36, y + 22, 380 * (0.55 + 0.4 * Math.abs(Math.sin(i * 1.7 + 0.5))), 5);
    });
    g.fillStyle = "rgba(160, 235, 185, 0.65)";
    g.font = '800 20px "PetrovSans", "Arial Narrow", Arial, sans-serif';
    g.textAlign = "center";
    g.fillText("● EN LÍNEA   ·   CANAL 04", 256, 346);
    const t = texOf(c.canvas);
    const m = new THREE.MeshBasicMaterial({ map: t });
    m.color.setRGB(1.15, 1.15, 1.15);
    return m;
  };
  for (const [sx, title, rows, accent] of [
    [-3.85, "TRAYECTORIA ORBITAL", ["OKO-1 · EN LÍNEA", "ENLACE: ESTABLE", "ÓRBITA: NOMINAL"], "#43d17a"],
    [3.85, "DEFENSA AÉREA", ["SECTOR MOSCÚ", "ALERTA: MÁXIMA", "RESPUESTA: EN ESPERA"], "#f2b632"],
  ] as Array<[number, string, string[], string]>) {
    box(2.0, 1.52, 0.18, makeToonMat("#0c1320"), sx, 4.62, -9.44);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.84, 1.38), sideTex(title, rows, accent));
    scr.position.set(sx, 4.62, -9.34);
    group.add(scr);
  }

  // ------------------------------------------------------------------ console desk
  const deskTopMat = makeToonMat("#3a4b66");
  const deskBodyMat = makeToonMat("#223048");
  box(6.7, 0.14, 1.32, deskTopMat, 0, 1.1, -0.42); // surface y = 1.17
  box(6.44, 1.03, 0.12, deskBodyMat, 0, 0.54, 0.17);
  box(6.44, 0.06, 0.135, makeToonMat("#b3312d"), 0, 0.99, 0.168); // red trim
  box(0.14, 1.03, 1.18, deskBodyMat, -3.19, 0.54, -0.42);
  box(0.14, 1.03, 1.18, deskBodyMat, 3.19, 0.54, -0.42);

  // sloped switchboard at the back of the desk
  const panel = new THREE.Group();
  const panelBack = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.56, 0.12), makeToonMat("#1b2638"));
  panel.add(panelBack);
  const panelCv = makeCanvas(1024, 96);
  drawConsolePanel(panelCv.ctx);
  const panelMat = new THREE.MeshBasicMaterial({ map: texOf(panelCv.canvas), alphaTest: 0.05, transparent: true });
  panelMat.color.setRGB(1.25, 1.25, 1.25);
  const panelFace = new THREE.Mesh(new THREE.PlaneGeometry(6.3, 0.5), panelMat);
  panelFace.position.z = 0.063;
  panel.add(panelFace);
  panel.position.set(0, 1.43, -0.84);
  panel.rotation.x = -0.62;
  group.add(panel);

  // gooseneck microphone
  const micMat = makeToonMat("#1c222d");
  cyl(0.13, 0.15, 0.05, micMat, -1.5, 1.195, -0.5, 14);
  const stem = cyl(0.024, 0.024, 0.56, micMat, -1.5, 1.44, -0.6, 8);
  stem.rotation.x = -0.42;
  const micHead = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), micMat);
  micHead.scale.set(1, 1.45, 1);
  micHead.position.set(-1.5, 1.7, -0.72);
  group.add(micHead);

  // banker lamp with warm bulb (colour contrast against the cold room)
  const lampGreen = makeToonMat("#2f6b4f");
  cyl(0.17, 0.2, 0.05, micMat, -2.55, 1.195, -0.62, 14);
  cyl(0.026, 0.03, 0.5, micMat, -2.55, 1.46, -0.62, 8);
  const arm = cyl(0.022, 0.022, 0.5, micMat, -2.4, 1.72, -0.62, 8);
  arm.rotation.z = 1.12;
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.26, 16, 1, true), lampGreen);
  shade.material = new THREE.MeshToonMaterial({ color: "#2f6b4f", side: THREE.DoubleSide });
  shade.position.set(-2.2, 1.72, -0.62);
  shade.rotation.z = -0.42;
  group.add(shade);
  const bulbMat = new THREE.MeshBasicMaterial({ color: "#ffe6b0" });
  bulbMat.color.multiplyScalar(1.9);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), bulbMat);
  bulb.position.set(-2.24, 1.64, -0.62);
  bulb.layers.set(NOINK);
  group.add(bulb);

  // papers + pencil
  const p1 = box(0.52, 0.02, 0.38, makeToonMat("#e7dfc9"), -0.5, 1.18, -0.62);
  p1.rotation.y = 0.16;
  const p2 = box(0.46, 0.02, 0.34, makeToonMat("#c9d4e4"), -0.42, 1.195, -0.6);
  p2.rotation.y = -0.12;
  const pencil = box(0.03, 0.03, 0.3, makeToonMat("#f2b632"), -0.1, 1.19, -0.5);
  pencil.rotation.y = 0.7;

  // ------------------------------------------------------------------ emergency phone
  const phoneRed = makeToonMat("#E53935");
  const phoneDark = makeToonMat("#1a1d26");
  const phoneHot = makeToonMat("#ff5a4e");
  const phone = new THREE.Group();
  phone.position.set(1.15, 1.17, -0.5);
  group.add(phone);
  const pBox = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    phone.add(m);
    return m;
  };
  pBox(0.88, 0.06, 0.64, phoneDark, 0, 0.03, 0);
  pBox(0.8, 0.19, 0.56, phoneRed, 0, 0.155, 0);
  pBox(0.7, 0.05, 0.16, phoneRed, 0, 0.275, 0.16);
  pBox(0.7, 0.05, 0.16, phoneRed, 0, 0.275, -0.16);
  // label plate on the front face
  const labelCv = makeCanvas(512, 128);
  drawPhoneLabel(labelCv.ctx);
  const labelMat = new THREE.MeshBasicMaterial({ map: texOf(labelCv.canvas), transparent: true, alphaTest: 0.1 });
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.165), labelMat);
  label.position.set(0, 0.155, 0.286);
  phone.add(label);

  // handset (own group so it can be lifted in scene 6)
  const handset = new THREE.Group();
  phone.add(handset);
  handset.position.set(0, 0.365, 0);
  const hsBar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.085, 0.17), phoneHot);
  handset.add(hsBar);
  for (const sx of [-1, 1]) {
    const cup = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), phoneHot);
    cup.scale.set(1, 0.72, 1.3);
    cup.position.set(sx * 0.27, -0.02, 0);
    handset.add(cup);
    for (const sz of [-1, 1]) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.035, 12), phoneDark);
      cap.rotation.x = Math.PI / 2;
      cap.position.set(sx * 0.27, -0.02, sz * 0.155);
      handset.add(cap);
    }
  }
  // coiled cord stub hanging from the handset's left end
  for (let k = 0; k < 4; k++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.017, 8, 14), phoneDark);
    ring.position.set(-0.36 - k * 0.035, -0.09 - k * 0.065, 0.03 + k * 0.02);
    ring.rotation.x = Math.PI / 2;
    handset.add(ring);
  }
  // fixed coiled cord looping in front of the base
  const cord = new THREE.Group();
  phone.add(cord);
  for (let k = 0; k < 9; k++) {
    const t = k / 8;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.017, 8, 14), phoneDark);
    ring.position.set(-0.43 - Math.sin(t * Math.PI) * 0.16, 0.06 + t * 0.08, 0.27 + t * 0.07);
    ring.rotation.x = Math.PI / 2;
    cord.add(ring);
  }
  // second handset held at Petrov's ear (scene 6b): cup sits on his right ear (image right)
  const earSet = new THREE.Group();
  const earCup = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), phoneHot);
  earCup.scale.set(1, 1.12, 0.85);
  earSet.add(earCup);
  const earBar = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.46, 0.16), phoneHot);
  earBar.position.set(0.02, -0.34, 0.03);
  earBar.rotation.z = 0.18;
  earSet.add(earBar);
  const earMouth = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), phoneHot);
  earMouth.scale.set(1, 1.05, 0.9);
  earMouth.position.set(-0.09, -0.66, 0.06);
  earSet.add(earMouth);
  const earCord = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.02, 8, 14), phoneDark);
  earCord.position.set(0.06, -0.82, 0.06);
  earSet.add(earCord);
  earSet.position.set(0.52, 2.64, -1.02);
  group.add(earSet);
  earSet.visible = false;

  // phone label plate on the desk front (under the phone)
  const deskLabelMat = new THREE.MeshBasicMaterial({ map: texOf(labelCv.canvas), transparent: true, alphaTest: 0.1 });
  const deskLabel = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.25), deskLabelMat);
  deskLabel.position.set(1.15, 0.6, 0.236);
  group.add(deskLabel);

  // desk beacon (red lamp beside the phone)
  cyl(0.17, 0.21, 0.08, phoneDark, 2.3, 1.21, -0.55, 16);
  cyl(0.045, 0.055, 0.3, phoneDark, 2.3, 1.4, -0.55, 10);
  cyl(0.16, 0.18, 0.1, phoneDark, 2.3, 1.6, -0.55, 16);
  const deskBeaconMat = new THREE.MeshBasicMaterial({ color: "#E53935" });
  deskBeaconMat.color.multiplyScalar(2.4);
  const deskDome = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.24, 16), deskBeaconMat);
  deskDome.position.set(2.3, 1.77, -0.55);
  group.add(deskDome);
  const deskCap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 10), deskBeaconMat);
  deskCap.scale.set(1, 0.75, 1);
  deskCap.position.set(2.3, 1.89, -0.55);
  group.add(deskCap);

  // timer panel above the phone (red countdown, shown only in scene 4)
  const timerCv = makeCanvas(640, 220);
  const timerTex = texOf(timerCv.canvas);
  drawTimer(timerCv.ctx, 180, 0);
  const timerMat = new THREE.MeshBasicMaterial({ map: timerTex, transparent: true, alphaTest: 0.05 });
  timerMat.color.setRGB(1.45, 1.45, 1.45);
  const timerGroup = new THREE.Group();
  timerGroup.position.set(1.15, 2.12, -0.98);
  group.add(timerGroup);
  const timerPanel = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.365), timerMat);
  timerGroup.add(timerPanel);
  const timerBack = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.42, 0.06), makeToonMat("#1a1d26"));
  timerBack.position.z = -0.045;
  timerGroup.add(timerBack);
  const timerArm = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.62, 0.07), phoneDark);
  timerArm.position.set(0, -0.46, -0.06);
  timerGroup.add(timerArm);
  timerGroup.visible = false;

  // ------------------------------------------------------------------ ceiling rotating beacon + beams
  const beaconPos = new THREE.Vector3(0, 6.75, -2.3);
  cyl(0.05, 0.05, 1.3, darkMat, beaconPos.x, beaconPos.y + 1.0, beaconPos.z, 8);
  cyl(0.34, 0.36, 0.26, darkMat, beaconPos.x, beaconPos.y + 0.32, beaconPos.z, 16);
  const ceilingBeaconMat = new THREE.MeshBasicMaterial({ color: "#E53935" });
  ceilingBeaconMat.color.multiplyScalar(2.6);
  const ceilDome = new THREE.Mesh(new THREE.SphereGeometry(0.27, 18, 12), ceilingBeaconMat);
  ceilDome.position.set(beaconPos.x, beaconPos.y, beaconPos.z);
  group.add(ceilDome);
  box(0.5, 0.1, 1.2, darkMat, beaconPos.x, beaconPos.y + 0.42, beaconPos.z);

  const spinGroup = new THREE.Group();
  spinGroup.position.copy(beaconPos);
  group.add(spinGroup);
  const beamMat = new THREE.MeshBasicMaterial({
    color: "#ff2f2a",
    transparent: true,
    opacity: 0.055,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const beamPivot = new THREE.Group();
  beamPivot.rotation.z = -0.3;
  spinGroup.add(beamPivot);
  const beamGeo = new THREE.ConeGeometry(2.1, 9.0, 28, 1, true);
  const beamA = new THREE.Mesh(beamGeo, beamMat);
  beamA.rotation.z = Math.PI / 2;
  beamA.position.x = 4.5;
  beamPivot.add(beamA);
  const beamB = new THREE.Mesh(beamGeo, beamMat);
  beamB.rotation.z = -Math.PI / 2;
  beamB.position.x = -4.5;
  beamPivot.add(beamB);

  // ------------------------------------------------------------------ front (+z) wall: sign, monitor, blast door
  const signCv = makeCanvas(1024, 256);
  drawWallSign(signCv.ctx);
  const signMat = new THREE.MeshBasicMaterial({ map: texOf(signCv.canvas), transparent: true, alphaTest: 0.08 });
  signMat.color.setRGB(1.1, 1.1, 1.1);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.3), signMat);
  sign.position.set(0.1, 5.82, 9.27);
  sign.rotation.y = Math.PI;
  group.add(sign);

  // ground radar monitor (shows "SIN CONTACTOS"), placed right of centre so it sits behind Petrov in scene 5b
  const groundCv = makeCanvas(640, 480);
  const groundTex = texOf(groundCv.canvas);
  drawGroundRadar(groundCv.ctx, 0, 0);
  box(2.85, 2.16, 0.2, makeToonMat("#0c1320"), 5.3, 3.7, 9.4);
  const groundMat = new THREE.MeshBasicMaterial({ map: groundTex });
  groundMat.color.setRGB(1.2, 1.2, 1.2);
  const groundScreen = new THREE.Mesh(new THREE.PlaneGeometry(2.62, 1.965), groundMat);
  groundScreen.position.set(5.3, 3.7, 9.29);
  groundScreen.rotation.y = Math.PI;
  group.add(groundScreen);

  // blast door (left side of the front wall)
  box(2.7, 5.2, 0.26, makeToonMat("#3a4b66"), -4.35, 2.6, 9.42);
  box(2.2, 4.5, 0.12, makeToonMat("#2c3c56"), -4.35, 2.45, 9.26);
  box(3.0, 0.28, 0.4, makeToonMat("#1c2638"), -4.35, 5.34, 9.34);
  const wheelMat = makeToonMat("#b33a32");
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.07, 10, 24), wheelMat);
  wheel.position.set(-4.35, 2.7, 9.17);
  group.add(wheel);
  for (const rot of [0, Math.PI / 2]) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.07, 0.08), wheelMat);
    spoke.position.set(-4.35, 2.7, 9.17);
    spoke.rotation.z = rot;
    group.add(spoke);
  }

  // ------------------------------------------------------------------ ceiling tubes (emissive, dim in alarm / bright in normal light)
  const tubeMat = new THREE.MeshBasicMaterial({ color: "#dbe9ff" });
  const tubePositions: Array<[number, number]> = [
    [0, -6.4], [0, -1.9], [0, 2.6], [0, 7.1], [-5.4, -4.0], [5.4, -4.0], [-5.4, 3.6], [5.4, 3.6],
  ];
  for (const [tx, tz] of tubePositions) {
    box(0.26, 0.1, 2.5, darkMat, tx, 8.05, tz);
    const tube = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 2.25), tubeMat);
    tube.position.set(tx, 7.975, tz);
    group.add(tube);
  }

  // ------------------------------------------------------------------ Petrov + chair + hand props
  // Seated behind the console, facing the camera: card centre at y 1.69 puts the waist on the desk top (1.17)
  // and the floor line at the bottom of the card, so the desk front hides his legs.
  const petrov = new ToonActor(
    { jacket: "#465a3b", pants: "#2a3227", hair: "#3a2a1e", mood: "neutral", uniform: true, mustache: true, cap: "#465a3b" },
    2.25,
    3.82
  );
  petrov.mesh.position.set(0, 1.69, -1.18);
  group.add(petrov.mesh);

  const chairMat = makeToonMat("#1e2635");
  box(0.98, 0.12, 0.86, chairMat, 0, 1.04, -1.95);
  box(0.98, 1.55, 0.13, makeToonMat("#232d40"), 0, 1.9, -2.42);
  box(0.42, 0.14, 0.08, makeToonMat("#2c3a52"), 0, 2.55, -2.39);
  cyl(0.075, 0.075, 1.0, darkMat, 0, 0.55, -1.95, 10);
  cyl(0.42, 0.46, 0.06, darkMat, 0, 0.04, -1.95, 16);

  const handCv = makeCanvas(1024, 512);
  drawHand(handCv.ctx);
  const handMat = new THREE.MeshBasicMaterial({
    map: texOf(handCv.canvas),
    transparent: true,
    alphaTest: 0.3,
    side: THREE.DoubleSide,
  });
  const hand = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.75), handMat);
  hand.rotation.order = "YXZ";
  hand.position.set(1.62, 1.2, -0.08);
  hand.visible = false;
  group.add(hand);
  // hand holding the handset at Petrov's ear (scene 6b)
  const earHand = new THREE.Mesh(new THREE.PlaneGeometry(1.5 * 0.72, 0.75 * 0.72), handMat);
  earHand.visible = false;
  group.add(earHand);

  // ------------------------------------------------------------------ lights
  const hemi = new THREE.HemisphereLight("#46679c", "#0b1220", 0.62);
  group.add(hemi);
  const key = new THREE.DirectionalLight("#9db9e6", 0.6);
  key.position.set(5, 12, 8);
  group.add(key);
  const monitorLight = new THREE.PointLight("#73e6b4", 0, 22, 1.6);
  monitorLight.position.set(0, 3.8, -6.0);
  group.add(monitorLight);
  const redDesk = new THREE.PointLight("#ff3b30", 0, 8, 1.7);
  redDesk.position.set(2.3, 1.95, -0.35);
  group.add(redDesk);
  const redSpin = new THREE.PointLight("#ff3b30", 0, 36, 1.55);
  redSpin.position.set(4.6, -1.2, 0);
  spinGroup.add(redSpin);
  const blueDesk = new THREE.PointLight("#4aa3ff", 0, 11, 1.6);
  blueDesk.position.set(0.7, 2.65, 1.25);
  group.add(blueDesk);
  const warmLight = new THREE.PointLight("#ffd6a5", 0, 28, 1.35);
  warmLight.position.set(0, 6.7, 0.4);
  group.add(warmLight);

  // ------------------------------------------------------------------ per-frame update
  const drawRadarFrame = () => {
    radarState.sweep = radarState.time * 1.35;
    drawRadar(radarCv.ctx, radarState);
    radarTex.needsUpdate = true;
  };

  return {
    group,
    petrov,
    hand,
    earHand,
    handMat,
    handset,
    cord,
    earSet,
    timerGroup,
    phone,
    timerPanel,
    timerTex,
    groundTex,
    deskBeaconMat,
    ceilingBeaconMat,
    beamMat,
    tubeMat,
    radarMat,
    redSpin,
    redDesk,
    blueDesk,
    monitorLight,
    warmLight,
    hemi,
    key,
    spinGroup,
    radarState,
    radarScreen,
    timerMat,
    drawRadarFrame,
    updateGround: (time: number) => {
      drawGroundRadar(groundCv.ctx, time * 1.9, time);
      groundTex.needsUpdate = true;
    },
    updateTimer: (seconds: number, pulse: number) => {
      drawTimer(timerCv.ctx, seconds, pulse);
      timerTex.needsUpdate = true;
    },
  };
}
