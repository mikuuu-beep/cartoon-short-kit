// "Petrov: la noche en que no respondió la máquina" — 60.0 s vertical micro-documentary (1080x1920, 30 fps, 1800 f).
// One three.js world (bunker.ts for scenes 1-6, 7a and 8 + orbit.ts for scene 7b, both inside the same root) posed per
// frame from the timeline in story.ts. Post chain mirrors Bridge.tsx: InkPass on the world layer, thin-lens DOF,
// bloom (ADD, emissive only) + neutral tone mapping, then the display-referred colour grade. Cut-out cards (Petrov,
// the hand, the canvas labels) live on the NOINK layer so the ink pass never outlines them.
//
// Scenes (global frames @30 fps):
//   1    0- 180  wide dark bunker, rotating red wall light, label on screen, slow zoom to Petrov
//   2  180- 390  retro radar close-up, first red arc towards Moscow, LANZAMIENTO: 1
//   3  390- 630  Petrov in red alarm light -> radar with arcs 2..5 (camera shake on the 5th) -> Petrov reaction
//   4  630- 870  hand hovering by the red emergency phone, countdown 00:03:00 above it
//   5  870-1170  "5 vs CIENTOS" typographic contrast -> Petrov (back) facing the ground-radar monitor: SIN CONTACTOS
//   6 1170-1410  zoom to phone: red beacon dies, cold blue light takes over, hand lifts the handset -> Petrov on the line
//   7 1410-1620  calm blue silhouette of Petrov -> orbit diagram: sun ray bounces off clouds into the satellite
//   8 1620-1800  lights normal, camera pulls back, Petrov alone at the console, final question card
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { NOINK, InkPass, noInkFallback } from "../bridge/ink";
import { LensBlur } from "../bridge/lensblur";
import { GradeEffect, type GradeParams } from "../bridge/grade";
import type { ActorExpression, ActorView } from "../shared/toonActor";
import { applyShake, shotCut } from "../shared/cameraKit";
import { buildBunker } from "./bunker";
import { buildOrbit } from "./orbit";
import { loadFonts } from "./fonts";
import { PetrovOverlays } from "./Overlays";
import {
  FPS,
  S3_ARC_AT,
  S3_BACK_TO_PETROV,
  S3_SHAKE_AT,
  S3_TO_RADAR,
  S5A_END,
  S6_BLUE_AT,
  S6_CUT,
  S6_PICKUP,
  S6_RED_OFF,
  S7_CUT,
  TOTAL_FRAMES,
  ramp,
  smooth,
} from "./story";

export const PETROV_FRAMES = TOTAL_FRAMES;

const S2 = 180;
const S3 = 390;
const S4 = 630;
const S5 = 870;
const S6 = 1170;
const S7 = 1410;
const S8 = 1620;

// ---- look parameters ----------------------------------------------------------------------------
const GRADE_BUNKER: GradeParams = {
  ky: [0, 0.085, 0.24, 0.54, 0.83, 0.95, 1], // S-curve: crushed night shadows, crisp highlights
  sat: [1.16, 1.2, 1.08],
  tintS: [0.012, 0.016], // teal-ish shadows
  tintM: [0.0, 0.006],
  tintH: [-0.006, 0.012], // warm highlights
  vig: [0.34, 0.36],
};

const ALARM_SKY = new THREE.Color("#3a4d82");
const ALARM_GND = new THREE.Color("#0a0f1a");
const ALARM_TINT = new THREE.Color("#ffc7b8");
const BLUE_SKY = new THREE.Color("#5a86c8");
const BLUE_GND = new THREE.Color("#0c1628");
const BLUE_TINT = new THREE.Color("#a9c8ff");
const NORMAL_SKY = new THREE.Color("#dbe7ff");
const NORMAL_GND = new THREE.Color("#4a4038");
const NORMAL_TINT = new THREE.Color("#fff4e6");
const CALM_SKY = new THREE.Color("#25365c");
const CALM_GND = new THREE.Color("#070c16");
const CALM_TINT = new THREE.Color("#16233b");
const MON_GREEN = new THREE.Color("#5fe8b0");
const MON_BLUE = new THREE.Color("#5f9dff");

const _focus = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _tipLocal = new THREE.Vector3();
const _earTip = new THREE.Vector3();
const _tint = new THREE.Color();

const wavg = (wsum: number, r: number, vr: number, bl: number, vb: number, n: number, vn: number, ca: number, vc: number) =>
  (r * vr + bl * vb + n * vn + ca * vc) / wsum;

const blendColor = (
  out: THREE.Color,
  wsum: number,
  r: number,
  cR: THREE.Color,
  bl: number,
  cB: THREE.Color,
  n: number,
  cN: THREE.Color,
  ca: number,
  cC: THREE.Color
) => {
  out.setRGB(
    wavg(wsum, r, cR.r, bl, cB.r, n, cN.r, ca, cC.r),
    wavg(wsum, r, cR.g, bl, cB.g, n, cN.g, ca, cC.g),
    wavg(wsum, r, cR.b, bl, cB.b, n, cN.b, ca, cC.b)
  );
  return out;
};

/** Bloom for emissive / HDR sources only; the mip chain always starts at 540x960 so glows scale with the frame. */
const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.46, luminanceThreshold: 1.0, luminanceSmoothing: 0.22, mipmapBlur: true, levels: 6, radius: 0.62 });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

/** A/B switches for test stills only (inputProps `{ post: { ink: false, lens: false, ... } }`); all on by default. */
type PostToggles = { ink: boolean; lens: boolean; pre: boolean; bloom: boolean; grade: boolean };
const readToggles = (): PostToggles => ({ ink: true, lens: true, pre: true, bloom: true, grade: true, ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}) });
const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;

const Inner: React.FC<{ on: PostToggles }> = ({ on }) => {
  const frame = useCurrentFrame();
  const { camera, scene } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const target = useMemo(() => new THREE.Vector3(), []);

  const world = useMemo(() => {
    const root = new THREE.Group();
    root.name = "petrov-root";
    const bunker = buildBunker();
    const orbit = buildOrbit();
    orbit.group.visible = false;
    root.add(bunker.group, orbit.group);
    return { root, bunker, orbit };
  }, []);

  const fx = useMemo(
    () => ({
      ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
      lens: new LensBlur({ maxCoC: 24, nearScale: 1.15 }),
      bloom: makeBloom(),
      tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
      grade: new GradeEffect(GRADE_BUNKER, 0.86),
    }),
    [camera, scene]
  );
  useEffect(() => () => fx.ink?.dispose?.(), [fx]);

  const post = useMemo(() => {
    const passes: React.ReactElement[] = [];
    if (on.ink) passes.push(<primitive key="ink" object={fx.ink} dispose={null} />);
    if (on.lens && on.pre) passes.push(<primitive key="lensPre" object={fx.lens.pre} dispose={null} />);
    if (on.lens) passes.push(<primitive key="lensMain" object={fx.lens.main} dispose={null} />);
    if (on.bloom) passes.push(<primitive key="bloom" object={fx.bloom} dispose={null} />);
    passes.push(<primitive key="tone" object={fx.tone} dispose={null} />);
    if (on.grade) passes.push(<primitive key="grade" object={fx.grade} dispose={null} />);
    return <EffectComposer multisampling={4}>{passes}</EffectComposer>;
  }, [fx, on]);

  const f = frame;
  const t = f / FPS;
  const b = world.bunker;
  const w = world;

  // ------------------------------------------------------------------ camera + staging per scene
  let sf = 0;
  for (const s of [
    [0, S2],
    [S2, S3],
    [S3, S4],
    [S4, S5],
    [S5, S6],
    [S6, S7],
    [S7, S8],
    [S8, TOTAL_FRAMES + 1],
  ]) {
    if (f >= s[0] && f < s[1]) sf = f - s[0];
  }

  let view: ActorView = "front";
  let expr: ActorExpression = "neutral";
  let showPetrov = true;
  let showHand = false;
  let handTipX = 0;
  let handTipY = 0;
  let handTipZ = 0;
  let handScale = 0.6;
  let handTheta = -0.05;
  let showEar = false;
  let hideHandset = false;
  let handsetLift = 0;
  let orbitMode = false;
  let lensCoc = 3;
  let timerVisible = false;
  let timerSeconds = 180;
  let roll = 0;
  _earTip.set(0, 0, 0);
  _focus.copy(target);

  if (f < S2) {
    // Scene 1 — wide dark bunker, slow zoom to Petrov at the console
    const u = smooth(ramp(sf, 4, 176));
    shotCut(cam, target, [5.9, 6.2, 8.1], [2.25, 3.55, 2.95], [-0.8, 3.3, -2.6], [0.0, 3.0, -1.45], u);
    lensCoc = 2.5;
    _focus.set(0, 2.7, -1.2);
  } else if (f < S3) {
    // Scene 2 — radar close-up, first arc drawing towards Moscow
    const u = smooth(ramp(sf, 0, 210));
    shotCut(cam, target, [0.22, 4.72, -0.15], [-0.1, 4.5, -0.85], [0.0, 4.55, -9.265], [0.0, 4.42, -9.265], u);
    showPetrov = false;
    lensCoc = 0;
  } else if (f < S4) {
    // Scene 3 — red-lit Petrov -> radar arcs 2..5 (shake on the fifth) -> Petrov reaction
    if (sf < S3_TO_RADAR) {
      const u = smooth(ramp(sf, 0, S3_TO_RADAR));
      shotCut(cam, target, [0.62, 3.0, 2.62], [0.36, 2.9, 2.05], [0.0, 2.66, -1.15], [0.02, 2.64, -1.15], u);
      expr = "worried";
      lensCoc = 9;
      _focus.set(0, 2.62, -1.15);
    } else if (sf < S3_BACK_TO_PETROV) {
      const u = smooth(ramp(sf, S3_TO_RADAR, S3_BACK_TO_PETROV));
      shotCut(cam, target, [-0.05, 4.45, -0.75], [-0.12, 4.38, -1.0], [0, 4.45, -9.265], [0, 4.37, -9.265], u);
      applyShake(cam, sf / FPS, S3_SHAKE_AT / FPS, 0.085);
      showPetrov = false;
      lensCoc = 0;
    } else {
      const u = smooth(ramp(sf, S3_BACK_TO_PETROV, 240));
      shotCut(cam, target, [0.2, 2.84, 2.0], [0.1, 2.8, 1.62], [0.05, 2.66, -1.15], [0.05, 2.66, -1.15], u);
      expr = "worried";
      lensCoc = 10;
      _focus.set(0, 2.64, -1.15);
    }
  } else if (f < S5) {
    // Scene 4 — hand by the red phone, countdown above
    const u = smooth(ramp(sf, 0, 240));
    shotCut(cam, target, [1.98, 2.3, 3.3], [1.5, 2.05, 2.25], [1.15, 1.78, -0.55], [1.15, 1.86, -0.55], u);
    showPetrov = false;
    showHand = true;
    timerVisible = true;
    timerSeconds = 180 - 118 * smooth(ramp(sf, 0, 240));
    const k = smooth(ramp(sf, 0, 240));
    handTipX = 1.74 + (1.44 - 1.74) * k + Math.sin(sf * 0.11) * 0.012;
    handTipY = 1.88 + (1.7 - 1.88) * k + Math.sin(sf * 0.14 + 1) * 0.01;
    handTipZ = -0.3 + (-0.42 + 0.3) * k;
    handScale = 0.6;
    handTheta = -0.05;
    lensCoc = 5;
    _focus.set(1.15, 1.6, -0.5);
  } else if (f < S6) {
    // Scene 5 — 5 vs CIENTOS (DOM overlay) then Petrov's back facing the ground-radar monitor
    if (sf < S5A_END) {
      const u = smooth(ramp(sf, 0, S5A_END));
      shotCut(cam, target, [1.05, 3.0, 2.85], [0.85, 2.9, 2.45], [0.0, 2.7, -1.15], [0.0, 2.7, -1.15], u);
      expr = "worried";
      lensCoc = 4;
      _focus.set(0, 2.6, -1.15);
    } else {
      const l = sf - S5A_END;
      const u = smooth(ramp(l, 0, 102));
      shotCut(cam, target, [-1.0, 3.02, -5.7], [-0.72, 2.96, -5.0], [1.4, 2.95, 1.2], [1.4, 2.95, 1.2], u);
      view = "back";
      expr = "neutral";
      lensCoc = 4;
      _focus.set(5.3, 3.7, 9.29);
    }
  } else if (f < S7) {
    // Scene 6 — zoom to phone; red blink dies, blue light takes over, handset lifted; then Petrov on the line
    if (sf < S6_CUT) {
      const u = smooth(ramp(sf, 0, 92));
      shotCut(cam, target, [2.28, 2.42, 3.15], [1.5, 2.05, 2.12], [1.15, 1.74, -0.55], [1.15, 1.8, -0.55], u);
      showPetrov = false;
      lensCoc = 5;
      _focus.set(1.15, 1.62, -0.5);
      if (sf >= 102) {
        showHand = true;
        handScale = 0.62;
        const reach = smooth(ramp(sf, 104, S6_PICKUP));
        const lift = smooth(ramp(sf, S6_PICKUP, S6_CUT));
        handsetLift = lift;
        handTipX = 1.94 + (1.38 - 1.94) * reach + 0.62 * lift + Math.sin(sf * 0.2) * 0.008 * (1 - reach);
        handTipY = 1.8 + (1.58 - 1.8) * reach + 1.15 * lift + Math.cos(sf * 0.17) * 0.007 * (1 - reach);
        handTipZ = -0.3 + (-0.42 + 0.3) * reach + 0.35 * lift;
        handTheta = -0.05 - 0.5 * lift;
      }
    } else {
      const l = sf - S6_CUT;
      const u = smooth(ramp(l, 0, 90));
      shotCut(cam, target, [1.1, 2.86, 2.25], [0.86, 2.82, 1.72], [0.24, 2.72, -1.15], [0.26, 2.73, -1.15], u);
      expr = "worried";
      showEar = true;
      hideHandset = true;
      _earTip.set(0.61, 2.64 + Math.sin(l * 0.09) * 0.006, -0.98);
      lensCoc = 9;
      _focus.set(0.24, 2.68, -1.15);
    }
  } else if (f < S8) {
    // Scene 7 — calm silhouette (7a) -> orbit diagram (7b)
    if (sf < S7_CUT) {
      const u = smooth(ramp(sf, 0, S7_CUT));
      shotCut(cam, target, [1.55, 1.58, 2.65], [1.25, 1.68, 2.35], [-0.35, 2.32, -2.8], [-0.35, 2.38, -2.8], u);
      lensCoc = 5;
      _focus.set(-0.1, 2.5, -1.15);
      roll = -0.018;
    } else {
      orbitMode = true;
      const l = sf - S7_CUT;
      const u = smooth(ramp(l, 0, 120));
      shotCut(cam, target, [60.1, 1.78, 19.6], [60.0, 1.66, 18.7], [60.0, 1.62, 0], [60.0, 1.55, 0], u);
      showPetrov = false;
      lensCoc = 0;
      _focus.set(60, 1.6, 0);
    }
  } else {
    // Scene 8 — normal lighting, camera pulls back, Petrov alone, final card
    const u = smooth(ramp(sf, 0, 180));
    shotCut(cam, target, [1.0, 2.85, 2.15], [2.35, 4.2, 7.35], [0.0, 2.62, -1.2], [-0.05, 2.95, -1.7], u);
    lensCoc = 2.5;
    _focus.set(0, 2.6, -1.15);
  }

  cam.fov = 40;
  cam.updateProjectionMatrix();
  cam.lookAt(target);
  if (roll !== 0) cam.rotation.z += roll;
  cam.layers.enable(NOINK);

  // ------------------------------------------------------------------ groups, actors, props
  scene.fog = null;
  b.group.visible = !orbitMode;
  w.orbit.group.visible = orbitMode;
  if (orbitMode) w.orbit.update(sf - S7_CUT, cam);

  b.petrov.mesh.visible = showPetrov;
  if (showPetrov) {
    b.petrov.update({ view, expression: expr, walkPhase: 0, blink: f % 103 >= 98, camPos: cam.position });
  }
  b.earSet.visible = showEar;

  b.handset.visible = !hideHandset;
  const restY = 0.365;
  b.handset.position.set(0.62 * handsetLift, restY + 1.15 * handsetLift, 0.35 * handsetLift);
  b.handset.rotation.set(0.22 * handsetLift, 0.25 * handsetLift, -0.45 * handsetLift);

  const placeHand = (mesh: THREE.Mesh, meshScale: number, tipScale: number, tx: number, ty: number, tz: number, theta: number) => {
    mesh.scale.setScalar(meshScale);
    mesh.quaternion.copy(cam.quaternion);
    if (theta !== 0) mesh.rotateZ(theta);
    _tipLocal.set(-0.36 * tipScale, 0.063 * tipScale, 0).applyQuaternion(mesh.quaternion);
    mesh.position.set(tx, ty, tz).sub(_tipLocal);
  };
  b.hand.visible = showHand;
  if (showHand) placeHand(b.hand, handScale, handScale, handTipX, handTipY, handTipZ, handTheta);
  b.earHand.visible = showEar;
  if (showEar) placeHand(b.earHand, 1, 0.72, _earTip.x, _earTip.y, _earTip.z, -0.04 + Math.sin(f * 0.05) * 0.008);

  b.timerGroup.visible = timerVisible;
  if (timerVisible) b.updateTimer(timerSeconds, 0.5 + 0.5 * Math.sin(t * 9));

  // ------------------------------------------------------------------ radar boards + ground monitor
  const arcs = [0, 0, 0, 0, 0];
  let counter = 0;
  let alert = 0;
  if (f >= S2 && f < S7) {
    arcs[0] = smooth(ramp(f, 190, 300));
    const l3 = Math.min(239, Math.max(0, f - S3));
    arcs[1] = smooth(ramp(l3, S3_ARC_AT[1], S3_ARC_AT[1] + 16));
    arcs[2] = smooth(ramp(l3, S3_ARC_AT[2], S3_ARC_AT[2] + 16));
    arcs[3] = smooth(ramp(l3, S3_ARC_AT[3], S3_ARC_AT[3] + 16));
    arcs[4] = smooth(ramp(l3, S3_ARC_AT[4], S3_ARC_AT[4] + 16));
    counter = Math.max(1, arcs.filter((p) => p > 0.04).length);
    alert = smooth(ramp(f, 184, 214));
  }
  const redBlink = 0.5 + 0.5 * Math.tanh(Math.sin((2 * Math.PI * t) / 1.05) * 2.6);
  b.radarState.time = t;
  b.radarState.arcs = arcs;
  b.radarState.counter = counter;
  b.radarState.alert = alert;
  b.radarState.blink = redBlink;
  b.drawRadarFrame();
  b.updateGround(t);

  // ------------------------------------------------------------------ lighting mix
  let redW = 0;
  let blueW = 0;
  let normalW = 0;
  let calmW = 0;
  if (f < S5) {
    redW = smooth(ramp(f, 0, 16)); // fade up from black over the first half second
  } else if (f < S6) {
    redW = 0.82;
  } else if (f < S7) {
    const s6 = f - S6;
    redW = 1 - smooth(ramp(s6, S6_RED_OFF, S6_RED_OFF + 16));
    blueW = smooth(ramp(s6, S6_BLUE_AT, S6_BLUE_AT + 36));
  } else if (f < S8) {
    calmW = 1;
    blueW = 0.2;
  } else {
    normalW = 1;
  }
  const wsum = redW + blueW + normalW + calmW || 1;

  blendColor(b.hemi.color, wsum, redW, ALARM_SKY, blueW, BLUE_SKY, normalW, NORMAL_SKY, calmW, CALM_SKY);
  blendColor(b.hemi.groundColor, wsum, redW, ALARM_GND, blueW, BLUE_GND, normalW, NORMAL_GND, calmW, CALM_GND);
  blendColor(_tint, wsum, redW, ALARM_TINT, blueW, BLUE_TINT, normalW, NORMAL_TINT, calmW, CALM_TINT);
  b.petrov.setTint(_tint);

  b.hemi.intensity = wavg(wsum, redW, 0.42, blueW, 0.64, normalW, 1.18, calmW, 0.3);
  b.key.intensity = wavg(wsum, redW, 0.42, blueW, 0.46, normalW, 1.2, calmW, 0.06);
  b.tubeMat.color.setRGB(
    wavg(wsum, redW, 0.13, blueW, 0.34, normalW, 1.95, calmW, 0.1),
    wavg(wsum, redW, 0.17, blueW, 0.52, normalW, 2.05, calmW, 0.16),
    wavg(wsum, redW, 0.3, blueW, 0.95, normalW, 2.3, calmW, 0.34)
  );
  b.warmLight.intensity = normalW * 30;
  b.monitorLight.intensity = redW * (3.0 + 5.2 * alert) + blueW * 3.0 + normalW * 4.5 + calmW * 5.5;
  b.monitorLight.color.copy(MON_GREEN).lerp(MON_BLUE, Math.max(0, Math.min(1, calmW * 0.9 + blueW * 0.15)));
  b.redDesk.intensity = redW * (7 + 26 * (0.3 + 0.7 * redBlink));
  b.redSpin.intensity = redW * (40 + 26 * redBlink);
  b.spinGroup.visible = redW > 0.01;
  b.spinGroup.rotation.y = t * (1.05 + 0.4 * redW);
  b.beamMat.opacity = 0.062 * redW * (0.4 + 0.6 * redBlink);
  const beacon = 0.12 + redW * (0.25 + 2.35 * redBlink);
  b.deskBeaconMat.color.setRGB(0.898 * beacon, 0.224 * beacon, 0.208 * beacon);
  b.ceilingBeaconMat.color.setRGB(0.898 * beacon, 0.224 * beacon, 0.208 * beacon);
  b.blueDesk.intensity = blueW * 26 + calmW * 9;
  b.radarMat.color.setScalar(wavg(wsum, redW, 1.34, blueW, 1.15, normalW, 1.26, calmW, 0.62));

  // ------------------------------------------------------------------ post uniforms
  noInkFallback(world.root);
  cam.getWorldDirection(_fwd);
  fx.lens.focus = Math.max(0.3, _focus.sub(cam.position).dot(_fwd));
  fx.lens.cInf = orbitMode ? 0 : lensCoc;
  fx.grade.set(GRADE_BUNKER);
  fx.grade.amount = orbitMode ? 0.7 : 0.86;

  return (
    <>
      <primitive object={world.root} dispose={null} />
      {post}
    </>
  );
};

export const Petrov: React.FC = () => {
  const frame = useCurrentFrame();
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("petrov fonts"));
  const on = useMemo(readToggles, []);
  useEffect(() => {
    let alive = true;
    loadFonts().then(() => {
      if (!alive) return;
      setReady(true);
      continueRender(handle);
    });
    return () => {
      alive = false;
    };
  }, [handle]);

  const dpr = dprOverride();
  return (
    <AbsoluteFill style={{ background: "#04060c" }}>
      {ready && (
        <ThreeCanvas
          width={1080}
          height={1920}
          {...(dpr ? { dpr } : {})}
          shadows
          gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
          camera={{ fov: 40, near: 0.08, far: 400 }}
        >
          <Inner on={on} />
        </ThreeCanvas>
      )}
      <PetrovOverlays frame={frame} />
    </AbsoluteFill>
  );
};
