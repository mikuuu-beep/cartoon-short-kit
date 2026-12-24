import React, { useEffect, useRef } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";

const TOTAL_FRAMES = 1500;

function createCountdownTexture(text: string, color: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Fondo redondeado semitransparente
  ctx.fillStyle = "rgba(8, 12, 24, 0.85)";
  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(12, 16, canvas.width - 24, canvas.height - 32, 24);
  ctx.fill();
  ctx.stroke();

  // Texto del contador
  ctx.fillStyle = color;
  ctx.font = "bold 68px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 4);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function buildCharacter(bodyColor: number, accentColor: number) {
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.4 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f8, roughness: 0.35 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 0.35,
  });

  // Torso
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.45, 1.0, 8, 16), bodyMat);
  torso.position.y = 1.6;
  group.add(torso);

  // Cabeza
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.46, 20, 20), headMat);
  head.position.y = 2.75;
  group.add(head);

  // Bufanda / detalle de cuello
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.09, 10, 24), accentMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 2.25;
  group.add(collar);

  // Piernas
  const legGeo = new THREE.CapsuleGeometry(0.16, 0.7, 6, 12);
  const leftLeg = new THREE.Mesh(legGeo, bodyMat);
  leftLeg.position.set(-0.22, 0.55, 0);
  const rightLeg = new THREE.Mesh(legGeo, bodyMat);
  rightLeg.position.set(0.22, 0.55, 0);
  group.add(leftLeg, rightLeg);

  group.userData = { leftLeg, rightLeg, head };
  return group;
}

export const UltimoDia: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const stateRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    hero: THREE.Group;
    heroLeft: THREE.Group;
    heroRight: THREE.Group;
    timerSprite: THREE.Sprite;
    timerMat: THREE.SpriteMaterial;
    lastText: string;
    lastColor: string;
    buildings: THREE.Mesh[];
    particles: THREE.Mesh[];
    dangerTiles: THREE.Mesh[];
    clockHand: THREE.Mesh;
    damageBarFill: THREE.Mesh;
    damageBarGroup: THREE.Group;
    divider: THREE.Mesh;
    road: THREE.Mesh;
    horizonSun: THREE.Mesh;
  } | null>(null);

  // Inicializar escena una sola vez
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
    });
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x090c18);
    scene.fog = new THREE.FogExp2(0x090c18, 0.022);

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 200);

    // Luces
    const ambient = new THREE.AmbientLight(0x8aa4ff, 0.65);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.4);
    keyLight.position.set(6, 14, 10);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0xff4d6d, 3.0, 40);
    rimLight.position.set(-6, 5, -8);
    scene.add(rimLight);

    // Suelo / camino principal
    const road = new THREE.Mesh(
      new THREE.BoxGeometry(10, 0.4, 90),
      new THREE.MeshStandardMaterial({ color: 0x151a2e, roughness: 0.7 })
    );
    road.position.set(0, -0.2, -25);
    scene.add(road);

    // Líneas laterales brillantes
    const railMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.9,
    });
    const leftRail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 90), railMat);
    leftRail.position.set(-4.8, 0.05, -25);
    const rightRail = leftRail.clone();
    rightRail.position.x = 4.8;
    scene.add(leftRail, rightRail);

    // Personaje principal
    const hero = buildCharacter(0x1e293b, 0x38bdf8);
    scene.add(hero);

    // Personajes para Escena 3 (Mundo dividido)
    const heroLeft = buildCharacter(0x0ea5e9, 0xfacc15);
    heroLeft.position.set(-2.4, 0, -2);
    heroLeft.visible = false;
    scene.add(heroLeft);

    const heroRight = buildCharacter(0x334155, 0xff4d6d);
    heroRight.position.set(2.4, 0, -2);
    heroRight.visible = false;
    scene.add(heroRight);

    // Cronómetro flotante sobre el personaje
    const initialTex = createCountdownTexture("40A 00D", "#38bdf8");
    const timerMat = new THREE.SpriteMaterial({
      map: initialTex ?? undefined,
      transparent: true,
    });
    const timerSprite = new THREE.Sprite(timerMat);
    timerSprite.scale.set(4.6, 1.45, 1);
    timerSprite.position.set(0, 4.1, 0);
    scene.add(timerSprite);

    // Escena 2: Edificios de oficina que caen/se apagan
    const buildings: THREE.Mesh[] = [];
    for (let i = 0; i < 12; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const h = 5 + (i % 4) * 2.5;
      const bMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        emissive: 0x0f172a,
        emissiveIntensity: 0.4,
        roughness: 0.5,
      });
      const b = new THREE.Mesh(new THREE.BoxGeometry(2.6, h, 2.6), bMat);
      b.position.set(side * (6.8 + (i % 3) * 1.4), h / 2, -6 - i * 4.2);
      b.userData = { baseY: h / 2 };
      buildings.push(b);
      scene.add(b);
    }

    // Escena 3: Separador central y partículas de velocidad
    const divider = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.25, 60),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xffffff,
        emissiveIntensity: 0.7,
      })
    );
    divider.position.set(0, 0.12, -18);
    divider.visible = false;
    scene.add(divider);

    const particles: THREE.Mesh[] = [];
    const pGeo = new THREE.BoxGeometry(0.18, 0.18, 1.8);
    const pMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xfacc15,
      emissiveIntensity: 1.0,
    });
    for (let i = 0; i < 18; i++) {
      const p = new THREE.Mesh(pGeo, pMat);
      p.position.set(-4.2 + (i % 4) * 1.1, 0.6 + (i % 5) * 0.7, -i * 2.6);
      p.visible = false;
      particles.push(p);
      scene.add(p);
    }

    // Reloj gigante para lado derecho (Escena 3)
    const clockRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.3, 0.18, 12, 36),
      new THREE.MeshStandardMaterial({
        color: 0xff4d6d,
        emissive: 0xff4d6d,
        emissiveIntensity: 0.6,
      })
    );
    clockRing.position.set(2.5, 4.2, -10);
    clockRing.visible = false;
    scene.add(clockRing);

    const clockHand = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 1.9, 0.14),
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.6 })
    );
    clockHand.position.set(2.5, 4.2, -9.9);
    clockHand.visible = false;
    scene.add(clockHand);

    // Guardar referencia del anillo en userData de clockHand
    clockHand.userData = { clockRing };

    // Escena 4: Plataforma rota / inestable y barra de daño
    const dangerTiles: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const tile = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 0.35, 3.0),
        new THREE.MeshStandardMaterial({
          color: 0x334155,
          emissive: 0x7f1d1d,
          emissiveIntensity: 0.25,
        })
      );
      tile.position.set((i % 2 === 0 ? -0.4 : 0.4), -0.05, -2 - i * 4.0);
      tile.visible = false;
      dangerTiles.push(tile);
      scene.add(tile);
    }

    const damageBarGroup = new THREE.Group();
    const barBg = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.35, 0.1),
      new THREE.MeshBasicMaterial({ color: 0x1e293b })
    );
    const damageBarFill = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.22, 0.14),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    damageBarFill.position.z = 0.04;
    damageBarGroup.add(barBg, damageBarFill);
    damageBarGroup.position.set(0, 5.1, 0);
    damageBarGroup.visible = false;
    scene.add(damageBarGroup);

    // Escena 5: Sol / horizonte
    const horizonSun = new THREE.Mesh(
      new THREE.SphereGeometry(8, 32, 32),
      new THREE.MeshBasicMaterial({ color: 0xff6b6b })
    );
    horizonSun.position.set(0, 6, -72);
    horizonSun.visible = false;
    scene.add(horizonSun);

    stateRef.current = {
      renderer,
      scene,
      camera,
      hero,
      heroLeft,
      heroRight,
      timerSprite,
      timerMat,
      lastText: "40A 00D",
      lastColor: "#38bdf8",
      buildings,
      particles,
      dangerTiles,
      clockHand,
      damageBarFill,
      damageBarGroup,
      divider,
      road,
      horizonSun,
    };

    return () => {
      timerMat.map?.dispose?.();
      timerMat.dispose?.();
      renderer.dispose?.();
      stateRef.current = null;
    };
  }, [width, height]);

  // Actualizar estado por frame
  useEffect(() => {
    const s = stateRef.current;
    if (!s) return;

    const {
      renderer,
      scene,
      camera,
      hero,
      heroLeft,
      heroRight,
      timerSprite,
      timerMat,
      buildings,
      particles,
      dangerTiles,
      clockHand,
      damageBarFill,
      damageBarGroup,
      divider,
      road,
      horizonSun,
    } = s;
    const clockRing = clockHand.userData.clockRing as THREE.Mesh;

    const updateTimer = (text: string, color: string) => {
      if (s.lastText === text && s.lastColor === color) return;
      const tex = createCountdownTexture(text, color);
      if (tex) {
        timerMat.map?.dispose?.();
        timerMat.map = tex;
        timerMat.needsUpdate = true;
        s.lastText = text;
        s.lastColor = color;
      }
    };

    const animateWalk = (char: THREE.Group, speed: number) => {
      const { leftLeg, rightLeg } = char.userData;
      const swing = Math.sin(frame * speed) * 0.45;
      leftLeg.rotation.x = swing;
      rightLeg.rotation.x = -swing;
    };

    // Reset de visibilidad
    hero.visible = true;
    heroLeft.visible = false;
    heroRight.visible = false;
    divider.visible = false;
    clockHand.visible = false;
    clockRing.visible = false;
    damageBarGroup.visible = false;
    horizonSun.visible = false;
    road.visible = true;
    buildings.forEach((b) => (b.visible = false));
    particles.forEach((p) => (p.visible = false));
    dangerTiles.forEach((t) => (t.visible = false));

    if (frame < 180) {
      // ESCENA 1 (0 - 6s): Gancho - zoom hacia personaje con contador
      const t = interpolate(frame, [0, 180], [0, 1]);
      hero.position.set(0, 0, -t * 3.0);
      animateWalk(hero, 0.22);

      timerSprite.visible = true;
      timerSprite.position.set(0, 4.15 + Math.sin(frame * 0.1) * 0.1, hero.position.z);
      updateTimer("40A 124D", "#38bdf8");

      camera.position.set(0, interpolate(frame, [0, 180], [4.5, 3.2]), interpolate(frame, [0, 180], [12, 6.2]));
      camera.lookAt(0, 2.5, hero.position.z);
      scene.background = new THREE.Color(0x090c18);
    } else if (frame < 480) {
      // ESCENA 2 (6 - 16s): Economía - contador baja rápido y edificios caen
      const local = frame - 180;
      const progress = local / 300;
      const yearsLeft = Math.max(4, Math.floor(interpolate(local, [0, 260], [38, 4])));

      hero.position.set(0, 0, -progress * 8);
      animateWalk(hero, 0.28);

      timerSprite.visible = true;
      timerSprite.position.set(0, 4.15, hero.position.z);
      updateTimer(`${yearsLeft}A 0${(frame % 9) + 1}D`, yearsLeft < 10 ? "#ff4d6d" : "#facc15");

      buildings.forEach((b, i) => {
        b.visible = true;
        const dropStart = i * 18;
        const drop = interpolate(local, [dropStart, dropStart + 60], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        b.position.y = b.userData.baseY - drop * 6.5;
        b.rotation.z = drop * (i % 2 === 0 ? 0.25 : -0.25);
        const mat = b.material as THREE.MeshStandardMaterial;
        mat.emissiveIntensity = interpolate(drop, [0, 1], [0.45, 0.0]);
      });

      camera.position.set(Math.sin(progress * Math.PI) * 3.2, 4.0, hero.position.z + 11.5);
      camera.lookAt(0, 2.4, hero.position.z - 4);
      scene.background = new THREE.Color(0x140b18);
    } else if (frame < 870) {
      // ESCENA 3 (16 - 29s): Mundo dividido en dos carriles
      const local = frame - 480;
      hero.visible = false;
      heroLeft.visible = true;
      heroRight.visible = true;
      divider.visible = true;
      clockHand.visible = true;
      clockRing.visible = true;
      timerSprite.visible = false;

      // Lado izquierdo: rápido y dinámico
      heroLeft.position.set(-2.3, 0, -2 + Math.sin(local * 0.08) * 1.2);
      animateWalk(heroLeft, 0.48);

      particles.forEach((p, i) => {
        p.visible = true;
        p.position.z = ((local * 0.8 + i * 2.5) % 36) - 28;
      });

      // Lado derecho: quieto viendo el reloj gigante
      heroRight.position.set(2.3, 0, -2);
      clockHand.rotation.z = -local * 0.04;

      camera.position.set(0, 4.2, 11.5);
      camera.lookAt(0, 2.5, -5);
      scene.background = new THREE.Color(0x0b1021);
    } else if (frame < 1230) {
      // ESCENA 4 (29 - 41s): La trampa - cruza plataforma rota mientras daño parpadea
      const local = frame - 870;
      const progress = local / 360;
      road.visible = false;

      hero.position.set(0, 0.15 + Math.abs(Math.sin(local * 0.25)) * 0.2, -progress * 18);
      animateWalk(hero, 0.36);

      dangerTiles.forEach((t, i) => {
        t.visible = true;
        const wobble = Math.sin(local * 0.15 + i * 1.2) * 0.18;
        t.rotation.z = wobble;
        const mat = t.material as THREE.MeshStandardMaterial;
        mat.emissiveIntensity = 0.25 + Math.abs(Math.sin(local * 0.2 + i)) * 0.7;
      });

      timerSprite.visible = true;
      timerSprite.position.set(0, 4.0, hero.position.z);
      updateTimer("40A 00D", "#38bdf8");

      damageBarGroup.visible = true;
      damageBarGroup.position.set(0, 5.15, hero.position.z);
      const blink = Math.floor(local / 8) % 2 === 0;
      const fillScale = interpolate(local, [0, 360], [0.2, 1.0]);
      damageBarFill.scale.x = fillScale;
      damageBarFill.position.x = -(1.6 * (1 - fillScale));
      (damageBarFill.material as THREE.MeshBasicMaterial).color.setHex(blink ? 0xef4444 : 0xf97316);

      camera.position.set(4.5, 3.6, hero.position.z + 8.5);
      camera.lookAt(0, 2.3, hero.position.z - 2);
      scene.background = new THREE.Color(0x1b0b0e);
    } else {
      // ESCENA 5 (41 - 50s): Cierre - cámara sube hacia el horizonte
      const local = frame - 1230;
      const progress = interpolate(local, [0, TOTAL_FRAMES - 1230], [0, 1]);

      hero.position.set(0, 0, -2 - progress * 4);
      animateWalk(hero, 0.12);

      horizonSun.visible = true;
      timerSprite.visible = true;
      timerSprite.position.set(0, 4.2, hero.position.z);
      updateTimer("00A 01D", "#facc15");

      camera.position.set(0, interpolate(progress, [0, 1], [3.4, 9.5]), interpolate(progress, [0, 1], [6.5, 19.5]));
      camera.lookAt(0, 2.8, -24);
      scene.background = new THREE.Color(0x130d24);
    }

    renderer.render(scene, camera);
  }, [frame]);

  return (
    <AbsoluteFill style={{ backgroundColor: "#090c18" }}>
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        style={{ width: "100%", height: "100%", display: "block" }}
      />
    </AbsoluteFill>
  );
};
