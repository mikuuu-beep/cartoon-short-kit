import React, { useMemo } from "react";
import * as THREE from "three";

export const FLANNAN_BG = "#0b1626";
export const FLANNAN_FPS = 30;
export const FLANNAN_WALK_SPEED = 1.3;
export const LIGHTHOUSE_POS: [number, number, number] = [2.2, 0, -16];

/** Posición del investigador a lo largo del sendero hacia el faro (-Z). */
export function flannanResearcherAt(
  frame: number,
  totalFrames: number,
  startZ = 4.5
): [number, number, number] {
  const u = Math.max(0, Math.min(1, frame / totalFrames));
  const z = startZ - (u * totalFrames / FLANNAN_FPS) * FLANNAN_WALK_SPEED;
  const x = Math.sin(u * Math.PI * 1.5) * 0.35;
  return [x, 0, z];
}

type RockSpec = {
  position: [number, number, number];
  scale: [number, number, number];
  rotation: [number, number, number];
  color: string;
};

const ROCKS: RockSpec[] = [
  { position: [-4.2, 0.2, 2.5], scale: [1.6, 1.1, 1.4], rotation: [0.2, 0.6, 0.1], color: "#2c3644" },
  { position: [4.6, 0.1, 1.0], scale: [1.3, 0.8, 1.5], rotation: [0.1, 1.1, 0.3], color: "#242d3a" },
  { position: [-3.6, 0.15, -4.5], scale: [1.2, 0.9, 1.1], rotation: [0.4, 0.3, 0.2], color: "#2a3441" },
  { position: [3.8, 0.25, -6.0], scale: [1.5, 1.2, 1.3], rotation: [0.1, 0.9, 0.0], color: "#27303d" },
  { position: [-4.8, 0.3, -11.0], scale: [1.8, 1.5, 1.6], rotation: [0.3, 0.4, 0.2], color: "#222b38" },
  { position: [4.6, 0.2, -14.5], scale: [2.0, 1.4, 1.7], rotation: [0.2, 1.3, 0.1], color: "#283240" },
];

export const FlannanTerrain: React.FC = () => {
  const groundGeo = useMemo(() => {
    const g = new THREE.PlaneGeometry(70, 70, 32, 32);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const pathMask = Math.min(1, Math.max(0, (Math.abs(x) - 2.2) / 4));
      const h =
        (Math.sin(x * 0.55) * Math.cos(z * 0.45) * 0.55 +
          Math.sin(x * 1.3 + z * 0.9) * 0.22) *
        pathMask;
      pos.setY(i, h - 0.02);
    }
    g.computeVertexNormals();
    return g;
  }, []);

  return (
    <>
      {/* Mar */}
      <mesh position={[0, -1.6, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[300, 300]} />
        <meshStandardMaterial color="#09182b" roughness={0.55} metalness={0.1} />
      </mesh>
      {/* Suelo rocoso */}
      <mesh geometry={groundGeo} receiveShadow>
        <meshStandardMaterial color="#2b3544" roughness={0.95} flatShading />
      </mesh>
      {ROCKS.map((r, i) => (
        <mesh
          key={i}
          position={r.position}
          scale={r.scale}
          rotation={r.rotation}
          castShadow
          receiveShadow
        >
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color={r.color} roughness={0.95} flatShading />
        </mesh>
      ))}
    </>
  );
};

/** Olas low-poly que se desplazan suavemente sobre el mar. */
export const FlannanWaves: React.FC<{ frame: number }> = ({ frame }) => {
  const waves = useMemo(() => {
    const items: { x: number; z: number; w: number; d: number; phase: number }[] = [];
    for (let i = 0; i < 9; i++) {
      items.push({
        x: -14 + (i % 3) * 12 + Math.sin(i * 2.1) * 3,
        z: 8 + Math.floor(i / 3) * 7 + Math.cos(i * 1.7) * 2,
        w: 3.2 + (i % 4) * 0.8,
        d: 1.4 + (i % 3) * 0.5,
        phase: i * 0.9,
      });
    }
    return items;
  }, []);

  return (
    <>
      {waves.map((w, i) => {
        const t = frame / FLANNAN_FPS;
        const sway = Math.sin(t * 0.9 + w.phase) * 0.35;
        const ripple = 0.06 + 0.04 * Math.sin(t * 1.4 + w.phase);
        return (
          <mesh
            key={i}
            position={[w.x + sway, -1.5 + ripple, w.z]}
            rotation={[-Math.PI / 2, 0, Math.sin(t * 0.5 + w.phase) * 0.08]}
          >
            <planeGeometry args={[w.w, w.d]} />
            <meshStandardMaterial
              color="#1b3a5c"
              emissive="#0d2238"
              emissiveIntensity={0.5}
              roughness={0.35}
              transparent
              opacity={0.55}
              flatShading
            />
          </mesh>
        );
      })}
    </>
  );
};

const beamGeo = () => {
  const g = new THREE.ConeGeometry(1.35, 22, 12, 1, true);
  g.translate(0, -11, 0);
  return g;
};

export const Lighthouse: React.FC<{ glow: number; beamRotation?: number }> = ({
  glow,
  beamRotation,
}) => {
  const geo = useMemo(beamGeo, []);
  const lit = glow > 0.001;
  return (
    <group position={LIGHTHOUSE_POS}>
      {/* Base rocosa */}
      <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
        <dodecahedronGeometry args={[2.6, 0]} />
        <meshStandardMaterial color="#232c39" roughness={0.95} flatShading />
      </mesh>
      {/* Torre blanca */}
      <mesh position={[0, 4.2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.0, 1.45, 7.4, 12]} />
        <meshStandardMaterial color="#e8e4da" roughness={0.8} flatShading />
      </mesh>
      {/* Franja roja */}
      <mesh position={[0, 4.6, 0]} castShadow>
        <cylinderGeometry args={[1.13, 1.26, 1.25, 12]} />
        <meshStandardMaterial color="#a3262b" roughness={0.75} flatShading />
      </mesh>
      {/* Galería */}
      <mesh position={[0, 8.0, 0]} castShadow>
        <cylinderGeometry args={[1.32, 1.32, 0.22, 12]} />
        <meshStandardMaterial color="#1c232e" roughness={0.8} flatShading />
      </mesh>
      {/* Cabina de luz */}
      <mesh position={[0, 8.65, 0]} castShadow>
        <cylinderGeometry args={[0.72, 0.72, 1.1, 8]} />
        <meshStandardMaterial
          color={lit ? "#ffdca0" : "#3a3f48"}
          emissive="#ffcf7a"
          emissiveIntensity={lit ? 0.35 + glow * 1.1 : 0.02}
          roughness={0.4}
          flatShading
        />
      </mesh>
      {/* Techo */}
      <mesh position={[0, 9.55, 0]} castShadow>
        <coneGeometry args={[0.95, 0.8, 8]} />
        <meshStandardMaterial color="#1a212b" roughness={0.85} flatShading />
      </mesh>
      <pointLight
        position={[0, 8.65, 0]}
        color="#ffcf7a"
        intensity={6 * glow}
        distance={22}
        decay={2}
      />
      {beamRotation !== undefined && lit && (
        <group position={[0, 8.65, 0]} rotation={[0, beamRotation, 0]}>
          <mesh geometry={geo} rotation={[0, 0, -Math.PI / 2]}>
            <meshBasicMaterial
              color="#fff0c0"
              transparent
              opacity={0.13}
              depthWrite={false}
              side={THREE.DoubleSide}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
          <group rotation={[0, Math.PI, 0]}>
            <mesh geometry={geo} rotation={[0, 0, -Math.PI / 2]}>
              <meshBasicMaterial
                color="#fff0c0"
                transparent
                opacity={0.09}
                depthWrite={false}
                side={THREE.DoubleSide}
                blending={THREE.AdditiveBlending}
              />
            </mesh>
          </group>
        </group>
      )}
    </group>
  );
};
