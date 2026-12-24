import React, { useEffect, useMemo } from "react";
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
import { INK, ToonActor, createBadgeTexture } from "../shared/toonActor";
import {
  createGrassTexture,
  createRoadTexture,
  createSkyTexture,
  makeBench,
  makeBuilding,
  makeBush,
  makeCloud,
  makeDistantHills,
  makeStreetLamp,
  makeToonMat,
  makeTree,
} from "../shared/toonEnv";
import { shotCut } from "../shared/cameraKit";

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

const Inner: React.FC = () => {
  const frame = useCurrentFrame();
  const { camera, scene } = useThree();

  const fx = useMemo(
    () => ({
      ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
      lens: new LensBlur({ maxCoC: 14, nearScale: 1.0 }),
      bloom: makeBloom(),
      tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
      grade: new GradeEffect(GRADES.day, GRADE_STRENGTH.day),
    }),
    [camera, scene]
  );

  useEffect(() => () => fx.ink?.dispose?.(), [fx]);

  const world = useMemo(() => {
    const root = new THREE.Group();

    const skyDayTex = createSkyTexture(LIGHTS.day.top, LIGHTS.day.hor);
    const skyGoldenTex = createSkyTexture(LIGHTS.golden.top, LIGHTS.golden.hor);
    const skyMat = new THREE.MeshBasicMaterial({ map: skyDayTex, side: THREE.BackSide, fog: false });
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(260, 24, 16), skyMat);
    skyDome.userData.noInk = true;
    root.add(skyDome);

    const hemi = new THREE.HemisphereLight(LIGHTS.day.sky, LIGHTS.day.ground, 0.92);
    const sun = new THREE.DirectionalLight(LIGHTS.day.sunCol, 2.25);
    sun.position.set(16, 26, 14);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    root.add(hemi, sun);

    // Suelo y calle texturizados
    const grass = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 240),
      new THREE.MeshToonMaterial({ map: createGrassTexture() })
    );
    grass.rotation.x = -Math.PI / 2;
    grass.position.y = -0.05;
    grass.receiveShadow = true;
    root.add(grass);

    const road = new THREE.Mesh(
      new THREE.BoxGeometry(6.2, 0.16, 120),
      new THREE.MeshToonMaterial({ map: createRoadTexture() })
    );
    road.position.set(0, 0.02, -30);
    road.receiveShadow = true;
    root.add(road);

    for (const side of [-1, 1]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 120), makeToonMat("#9b9187"));
      curb.position.set(side * 3.25, 0.12, -30);
      root.add(curb);
    }

    // Colinas lejanas y nubes en movimiento
    root.add(makeDistantHills());
    const clouds: THREE.Group[] = [];
    for (let i = 0; i < 6; i++) {
      const c = makeCloud(-34 + i * 14, 15 + (i % 3) * 4, -55 - (i % 2) * 18, 0.9 + (i % 2) * 0.35);
      clouds.push(c);
      root.add(c);
    }

    // Farolas, bancos, arbustos y árboles
    for (let i = 0; i < 8; i++) {
      const side = (i % 2 === 0 ? -1 : 1) as 1 | -1;
      root.add(makeStreetLamp(side * 3.65, -2 - i * 8, side));
      if (i % 2 === 0) root.add(makeBench(-side * 4.5, -5 - i * 8, side === 1 ? -Math.PI / 2 : Math.PI / 2));
      root.add(makeBush(side * 4.4, -3 - i * 6.5, 0.8 + (i % 3) * 0.2));
    }
    for (let i = 0; i < 14; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      root.add(makeTree(side * (6.2 + (i % 3) * 2.1), -2 - i * 5.2, 0.85 + (i % 3) * 0.2));
    }

    const palette = ["#e8a598", "#a8c7e5", "#f3d58d", "#c7b8ea"];
    const buildings: THREE.Group[] = [];
    for (let i = 0; i < 8; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const b = makeBuilding(
        side * (7.2 + (i % 2) * 1.6),
        -10 - i * 5.8,
        3.6,
        5.5 + (i % 3) * 2.4,
        3.6,
        palette[i % palette.length]
      );
      buildings.push(b);
      root.add(b);
    }

    // Personajes reutilizables con vistas front / side / back
    const hero = new ToonActor({ jacket: "#3b82f6", pants: "#334155", hair: "#3c2a21", scarf: "#facc15", mood: "neutral" }, 2.3, 3.9);
    const heroLeft = new ToonActor({ jacket: "#f59e0b", pants: "#1e293b", hair: "#2b1d14", mood: "happy" }, 2.0, 3.4);
    const heroRight = new ToonActor({ jacket: "#64748b", pants: "#1e293b", hair: "#4a3728", mood: "worried" }, 2.0, 3.4);
    root.add(hero.mesh, heroLeft.mesh, heroRight.mesh);

    const blob = new THREE.Mesh(
      new THREE.CircleGeometry(0.85, 20),
      new THREE.MeshBasicMaterial({ color: INK, transparent: true, opacity: 0.25 })
    );
    blob.rotation.x = -Math.PI / 2;
    blob.position.set(0, 0.12, 0);
    blob.userData.noInk = true;
    root.add(blob);

    // Polvo sencillo en los pies al correr
    const dustMat = new THREE.MeshBasicMaterial({ color: "#f8f4ec", transparent: true, opacity: 0.75 });
    const dust = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), dustMat);
    dust.userData.noInk = true;
    root.add(dust);

    const initBadge = createBadgeTexture("40A 124D", "#fffdf7", INK);
    const badgeMat = new THREE.SpriteMaterial({ map: initBadge, transparent: true });
    const badge = new THREE.Sprite(badgeMat);
    badge.scale.set(3.0, 1.0, 1);
    badge.position.set(0, 4.45, 0);
    badge.userData.noInk = true;
    badge.visible = false;
    root.add(badge);

    const divider = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 45), makeToonMat("#fffdf7"));
    divider.position.set(0, 0.18, -16);
    root.add(divider);

    const clockGroup = new THREE.Group();
    const clockFace = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.25, 28), makeToonMat("#fffdf7"));
    clockFace.rotation.x = Math.PI / 2;
    const clockRim = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.18, 10, 32), makeToonMat("#ef4444"));
    const clockHand = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.25, 0.2), makeToonMat(INK));
    clockHand.position.set(0, 0.45, 0.18);
    clockGroup.add(clockFace, clockRim, clockHand);
    clockGroup.position.set(0, 4.9, -6.5);
    root.add(clockGroup);

    const dangerTiles: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const tile = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.36, 2.5), makeToonMat("#e11d48"));
      tile.position.set(i % 2 === 0 ? -0.35 : 0.35, 0.25, -4 - i * 4.2);
      dangerTiles.push(tile);
      root.add(tile);
    }

    const sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(9, 32),
      new THREE.MeshBasicMaterial({ color: "#ffe1a8", fog: false })
    );
    sunDisc.position.set(0, 8, -95);
    sunDisc.userData.noInk = true;
    root.add(sunDisc);

    return {
      root, skyMat, skyDayTex, skyGoldenTex, hemi, sun, road, clouds, buildings,
      hero, heroLeft, heroRight, blob, dust, badge, badgeMat, divider, clockGroup, clockHand,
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

  const cam = camera as THREE.PerspectiveCamera;
  const blink = frame % 95 >= 89;

  const setBadge = (text: string, bg: string, fg: string) => {
    const key = `${text}|${bg}|${fg}`;
    if (world.lastBadge === key) return;
    world.badgeMat.map?.dispose?.();
    world.badgeMat.map = createBadgeTexture(text, bg, fg);
    world.badgeMat.needsUpdate = true;
    world.lastBadge = key;
  };

  // Nubes moviéndose lento
  world.clouds.forEach((c, i) => {
    c.position.x = -40 + ((i * 15 + frame * 0.04) % 85);
  });

  const isGolden = frame >= 1230;
  const preset = isGolden ? LIGHTS.golden : LIGHTS.day;
  scene.fog = new THREE.Fog(preset.fog, preset.fogNear, preset.fogFar);
  world.skyMat.map = isGolden ? world.skyGoldenTex : world.skyDayTex;
  world.skyMat.needsUpdate = true;
  world.hemi.color.set(preset.sky);
  world.hemi.groundColor.set(preset.ground);
  world.sun.color.set(preset.sunCol);
  gradeFor(fx.grade, isGolden ? "golden" : "day");

  world.hero.mesh.visible = true;
  world.blob.visible = true;
  world.dust.visible = false;
  world.heroLeft.mesh.visible = false;
  world.heroRight.mesh.visible = false;
  world.divider.visible = false;
  world.clockGroup.visible = false;
  world.sunDisc.visible = false;
  world.road.visible = true;
  world.buildings.forEach((b) => (b.visible = true));
  world.dangerTiles.forEach((t) => (t.visible = false));

  const lookTarget = new THREE.Vector3();
  let heroView: "front" | "side" | "back" = "front";
  let heroFacing: 1 | -1 = 1;
  let walkSpeed = 0.28;

  if (frame < 180) {
    // ESCENA 1: 3 cortes (general de frente -> close-up reloj -> espalda entrando a la calle)
    const hz = -interpolate(frame, [0, 180], [0, 2.4]);
    world.hero.mesh.scale.setScalar(1.22);
    world.hero.mesh.position.set(0, 2.34 + Math.abs(Math.sin(frame * 0.28)) * 0.14, hz);
    world.blob.scale.setScalar(1.18);
    world.blob.position.set(0, 0.12, hz);
    world.badge.position.set(0, 4.45 + Math.sin(frame * 0.16) * 0.08, hz);
    setBadge("40A 124D", "#fffdf7", INK);

    if (frame < 60) {
      heroView = "front";
      shotCut(cam, lookTarget, [1.6, 3.4, hz + 10.2], [0.4, 3.0, hz + 8.4], [0, 2.6, hz], [0, 2.7, hz], frame / 60);
    } else if (frame < 120) {
      heroView = "front";
      shotCut(cam, lookTarget, [-0.4, 3.2, hz + 5.8], [0.3, 3.3, hz + 4.9], [0, 2.9, hz], [0, 3.05, hz], (frame - 60) / 60);
    } else {
      // Toma de espalda mirando hacia la ciudad
      heroView = "back";
      shotCut(cam, lookTarget, [0.5, 2.6, hz + 5.4], [0.0, 2.9, hz + 6.6], [0, 2.8, hz - 6], [0, 3.1, hz - 8], (frame - 120) / 60);
    }
  } else if (frame < 480) {
    // ESCENA 2: El contador baja y los edificios caen; el personaje voltea en perfil
    const local = frame - 180;
    const progress = local / 300;
    const years = Math.max(4, Math.floor(interpolate(local, [0, 250], [38, 4])));
    const hz = -2.4 - progress * 8.5;
    walkSpeed = 0.42;

    world.hero.mesh.position.set(0, 1.92 + Math.abs(Math.sin(frame * walkSpeed)) * 0.16, hz);
    world.blob.scale.setScalar(1.18);
    world.blob.position.set(0, 0.12, hz);
    world.dust.visible = false;
    world.dust.position.set(0, 0.25 + (frame % 10) * 0.03, hz + 0.6);
    world.dust.scale.setScalar(0.7 + ((frame % 10) / 10) * 0.6);
    world.badge.position.set(0, 4.45, hz);
    setBadge(`${years}A 0${(frame % 9) + 1}D`, years < 10 ? "#fee2e2" : "#fef3c7", years < 10 ? "#b91c1c" : INK);

    world.buildings.forEach((b, i) => {
      const drop = interpolate(local, [i * 20, i * 20 + 50], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
      b.position.y = -drop * 7.5;
      b.rotation.z = drop * (i % 2 === 0 ? 0.18 : -0.18);
    });

    const sub = local % 100;
    if (local < 100) {
      heroView = "side";
      heroFacing = 1;
      shotCut(cam, lookTarget, [-4.2, 3.0, hz + 6.4], [-3.2, 2.8, hz + 5.2], [0, 2.4, hz], [0, 2.5, hz], sub / 100);
    } else if (local < 200) {
      heroView = "front";
      shotCut(cam, lookTarget, [0.4, 4.3, hz + 5.8], [-0.4, 4.5, hz + 4.9], [0, 4.35, hz], [0, 4.45, hz], sub / 100);
    } else {
      heroView = "side";
      heroFacing = -1;
      shotCut(cam, lookTarget, [4.2, 2.8, hz + 7.2], [2.4, 3.4, hz + 6.6], [0, 2.3, hz - 2], [0, 2.7, hz - 1], sub / 100);
    }
  } else if (frame < 870) {
    // ESCENA 3: Mundo dividido — se miran uno al otro en perfil
    const local = frame - 480;
    world.hero.mesh.visible = false;
    world.blob.visible = false;
    world.heroLeft.mesh.visible = true;
    world.heroRight.mesh.visible = true;
    world.divider.visible = true;
    world.clockGroup.visible = true;
    world.buildings.forEach((b) => { b.position.y = 0; b.rotation.z = 0; });

    world.heroLeft.mesh.position.set(-1.15, 1.72 + Math.abs(Math.sin(local * 0.4)) * 0.25, -1.5);
    world.heroRight.mesh.position.set(1.15, 1.72, -3.4);
    world.clockHand.rotation.z = -local * 0.05;

    if (local < 120) {
      world.badge.position.set(-1.15, 4.05, -1.5);
      setBadge("VIVE YA", "#fef08a", INK);
      shotCut(cam, lookTarget, [0.0, 3.4, 9.6], [0.0, 3.1, 8.2], [0, 2.9, -2.5], [0, 2.8, -2.5], local / 120);
    } else if (local < 240) {
      world.badge.position.set(-1.15, 4.05, -1.5);
      setBadge("VIVE YA", "#fef08a", INK);
      shotCut(cam, lookTarget, [-2.1, 2.8, 3.8], [-1.3, 2.9, 2.9], [-1.15, 2.5, -1.5], [-1.15, 2.6, -1.5], (local - 120) / 120);
    } else if (local < 320) {
      world.badge.position.set(1.15, 4.05, -3.4);
      setBadge("MIEDO...", "#e2e8f0", INK);
      shotCut(cam, lookTarget, [2.2, 2.6, 2.2], [1.4, 2.9, 1.2], [1.15, 2.4, -3.4], [1.15, 2.6, -3.4], (local - 240) / 80);
    } else {
      world.badge.position.set(0, 4.9, -6.5);
      setBadge("TIC-TAC", "#fee2e2", "#b91c1c");
      shotCut(cam, lookTarget, [0.3, 4.9, 0.2], [-0.2, 4.8, -1.0], [0, 4.9, -6.5], [0, 4.9, -6.5], (local - 320) / 70);
    }

    cam.lookAt(lookTarget);
    world.heroLeft.update({ view: "side", facing: 1, walkPhase: local * 0.4, blink, camPos: cam.position });
    world.heroRight.update({ view: "side", facing: -1, walkPhase: 0, blink, camPos: cam.position });
  } else if (frame < 1230) {
    // ESCENA 4: La trampa — salta plataformas de peligro alternando perfil y espalda
    const local = frame - 870;
    const progress = local / 360;
    const hz = -3 - progress * 16;
    walkSpeed = 0.36;

    world.road.visible = false;
    world.buildings.forEach((b) => (b.visible = false));
    world.dangerTiles.forEach((t, i) => {
      t.visible = true;
      t.rotation.z = Math.sin(local * 0.16 + i) * 0.1;
    });

    world.hero.mesh.position.set(0, 2.0 + Math.abs(Math.sin(local * 0.28)) * 0.45, hz);
    world.blob.position.set(0, 0.45, hz);
    world.badge.position.set(0, 4.75, hz);
    const blinkBadge = Math.floor(local / 10) % 2 === 0;
    setBadge(blinkBadge ? "40A 00D" : "¡PELIGRO!", blinkBadge ? "#dbeafe" : "#fee2e2", blinkBadge ? INK : "#b91c1c");

    const phase = Math.floor(local / 90);
    const pt = (local % 90) / 90;
    if (phase === 0) {
      heroView = "side"; heroFacing = 1;
      shotCut(cam, lookTarget, [3.8, 3.2, hz + 6.4], [2.8, 3.0, hz + 5.6], [0, 2.3, hz], [0, 2.4, hz - 1], pt);
    } else if (phase === 1) {
      heroView = "back";
      shotCut(cam, lookTarget, [0.4, 2.6, hz + 6.0], [-0.4, 2.8, hz + 5.2], [0, 2.5, hz - 5], [0, 2.8, hz - 6], pt);
    } else if (phase === 2) {
      heroView = "front";
      shotCut(cam, lookTarget, [0.4, 4.8, hz + 5.4], [-0.4, 4.6, hz + 4.8], [0, 4.6, hz], [0, 4.7, hz], pt);
    } else {
      heroView = "side"; heroFacing = -1;
      shotCut(cam, lookTarget, [-3.8, 4.2, hz + 7.2], [-2.2, 3.4, hz + 6.2], [0, 2.2, hz - 2], [0, 2.6, hz - 1], pt);
    }
  } else {
    // ESCENA 5: Atardecer — camina de espalda hacia el sol
    const local = frame - 1230;
    const progress = interpolate(local, [0, TOTAL_FRAMES - 1230], [0, 1]);
    const hz = -2 - progress * 4.5;
    walkSpeed = 0.16;

    world.buildings.forEach((b) => (b.visible = false));
    world.sunDisc.visible = true;
    world.hero.mesh.position.set(0, 1.92 + Math.abs(Math.sin(frame * 0.12)) * 0.08, hz);
    world.blob.scale.setScalar(1.18);
    world.blob.position.set(0, 0.12, hz);
    world.badge.position.set(0, 4.45, hz);
    setBadge("00A 01D", "#fef3c7", INK);

    if (local < 120) {
      heroView = "front";
      shotCut(cam, lookTarget, [0.8, 3.2, hz + 6.2], [-0.4, 3.0, hz + 5.4], [0, 2.9, hz], [0, 3.0, hz], local / 120);
    } else {
      heroView = "back";
      shotCut(cam, lookTarget, [0.0, 3.0, hz + 7.5], [0.0, 5.8, hz + 14.0], [0, 3.0, -20], [0, 3.6, -28], (local - 120) / 150);
    }
  }

  if (frame < 480 || frame >= 870) {
    cam.lookAt(lookTarget);
    world.hero.update({ view: heroView, facing: heroFacing, walkPhase: frame * walkSpeed, blink, camPos: cam.position });
  }

  noInkFallback(world.root);
  fx.lens.focus = Math.max(0.5, cam.position.distanceTo(lookTarget));
  fx.lens.cInf = 0.07;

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
      camera={{ fov: 50, near: 0.2, far: 1500 }}
    >
      <Inner />
    </ThreeCanvas>
  </AbsoluteFill>
);
