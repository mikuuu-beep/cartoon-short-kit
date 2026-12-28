import React, { useMemo } from 'react';
import * as THREE from 'three';

export interface LowPolyPose {
  /** Rotación general de la cadera [x, y, z] en radianes */
  hipsRot?: [number, number, number];
  /** Rotación del torso [x, y, z] */
  torsoRot?: [number, number, number];
  /** Rotación de la cabeza [x, y, z] */
  headRot?: [number, number, number];
  /** Hombros y codos */
  leftArmRot?: [number, number, number];
  leftForearmRot?: [number, number, number];
  rightArmRot?: [number, number, number];
  rightForearmRot?: [number, number, number];
  /** Caderas y rodillas */
  leftLegRot?: [number, number, number];
  leftShinRot?: [number, number, number];
  rightLegRot?: [number, number, number];
  rightShinRot?: [number, number, number];
}

export interface LowPolyActorProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  skinColor?: string;
  shirtColor?: string;
  pantsColor?: string;
  shoeColor?: string;
  hairColor?: string;
  coatLength?: 'normal' | 'long';
  hat?: 'none' | 'fedora' | 'beanie';
  hatColor?: string;
  mustache?: boolean;
  /** Escala vertical de los ojos (0.1 = parpadeo, 1 = normal) */
  blink?: number;
  /** Escala vertical de la boca (hablando / sorpresa) */
  mouthOpen?: number;
  pose?: LowPolyPose;
}

export const LowPolyActor: React.FC<LowPolyActorProps> = ({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  skinColor = '#f0c29e',
  shirtColor = '#1e78d6',
  pantsColor = '#1f232b',
  shoeColor = '#f4f4f4',
  hairColor = '#2b1f18',
  coatLength = 'normal',
  hat = 'none',
  hatColor = '#262320',
  mustache = false,
  blink = 1,
  mouthOpen = 0.5,
  pose = {},
}) => {
  // Materiales planos (flatShading) idénticos a tus referencias
  const mats = useMemo(() => {
    const mk = (color: string, roughness = 0.85) =>
      new THREE.MeshStandardMaterial({
        color,
        roughness,
        metalness: 0.05,
        flatShading: true,
      });

    return {
      skin: mk(skinColor, 0.78),
      shirt: mk(shirtColor, 0.85),
      pants: mk(pantsColor, 0.9),
      shoe: mk(shoeColor, 0.7),
      hair: mk(hairColor, 0.92),
      hat: mk(hatColor, 0.88),
      dark: mk('#141414', 0.6),
    };
  }, [skinColor, shirtColor, pantsColor, shoeColor, hairColor, hatColor]);

  // Geometrías reutilizables
  const geos = useMemo(() => {
    // Cabeza facetada de pocos polígonos
    const head = new THREE.IcosahedronGeometry(0.165, 1);
    head.scale(0.92, 1.05, 0.96);

    // Casquete de cabello que cubre la parte superior y baja hasta la nuca
    const hairTop = new THREE.SphereGeometry(0.172, 7, 5, 0, Math.PI * 2, 0, Math.PI * 0.58);
    hairTop.scale(0.95, 1.02, 1.02);

    // Torso ligeramente trapezoidal (más ancho en hombros)
    const torso = new THREE.CylinderGeometry(0.145, 0.12, 0.44, 6);
    torso.scale(1.15, 1, 0.72);

    // Segmentos de brazos y piernas (prismas de 6 caras)
    const upperArm = new THREE.CylinderGeometry(0.052, 0.045, 0.25, 6);
    const forearm = new THREE.CylinderGeometry(0.044, 0.038, 0.25, 6);
    const thigh = new THREE.CylinderGeometry(0.062, 0.052, 0.39, 6);
    const shin = new THREE.CylinderGeometry(0.05, 0.042, 0.39, 6);

    // Zapatilla en cuña alargada hacia adelante (+Z)
    const shoe = new THREE.BoxGeometry(0.095, 0.065, 0.21);

    return { head, hairTop, torso, upperArm, forearm, thigh, shin, shoe };
  }, []);

  return (
    <group position={position} rotation={rotation} scale={scale}>
      {/* CADERA (altura base = longitud de pierna 0.78 + suela 0.06) */}
      <group position={[0, 0.84, 0]} rotation={pose.hipsRot ?? [0, 0, 0]}>
        {/* TORSO */}
        <group position={[0, 0.04, 0]} rotation={pose.torsoRot ?? [0, 0, 0]}>
          <mesh
            geometry={geos.torso}
            material={mats.shirt}
            position={[0, 0.22, 0]}
            castShadow
            receiveShadow
          />

          {/* GABARDINA LARGA */}
          {coatLength === 'long' && (
            <mesh
              material={mats.shirt}
              position={[0, -0.14, 0]}
              scale={[1.15, 1, 0.78]}
              castShadow
              receiveShadow
            >
              <cylinderGeometry args={[0.15, 0.21, 0.36, 6]} />
            </mesh>
          )}

          {/* CUELLO Y CABEZA */}
          <group position={[0, 0.46, 0]} rotation={pose.headRot ?? [0, 0, 0]}>
            {/* Cuello */}
            <mesh position={[0, 0.04, 0]} material={mats.skin} castShadow>
              <cylinderGeometry args={[0.045, 0.05, 0.1, 6]} />
            </mesh>

            {/* Cabeza facetada */}
            <group position={[0, 0.21, 0]}>
              <mesh geometry={geos.head} material={mats.skin} castShadow receiveShadow />

              {/* Cabello */}
              <mesh
                geometry={geos.hairTop}
                material={mats.hair}
                position={[0, 0.015, -0.015]}
                rotation={[-0.18, 0, 0]}
                castShadow
              />

              {/* Sombrero */}
              {hat === 'fedora' && (
                <group position={[0, 0.16, 0]}>
                  <mesh material={mats.hat} castShadow receiveShadow>
                    <cylinderGeometry args={[0.24, 0.24, 0.025, 8]} />
                  </mesh>
                  <mesh
                    material={mats.hat}
                    position={[0, 0.0775, 0]}
                    castShadow
                    receiveShadow
                  >
                    <cylinderGeometry args={[0.13, 0.145, 0.13, 7]} />
                  </mesh>
                </group>
              )}

              {hat === 'beanie' && (
                <group position={[0, 0.045, 0]}>
                  <mesh material={mats.hat} castShadow receiveShadow>
                    <sphereGeometry args={[0.185, 8, 4, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
                  </mesh>
                  <mesh
                    material={mats.hat}
                    position={[0, -0.005, 0]}
                    castShadow
                    receiveShadow
                  >
                    <cylinderGeometry args={[0.19, 0.195, 0.06, 8]} />
                  </mesh>
                </group>
              )}

              {/* Ojos */}
              <mesh
                position={[-0.052, 0.01, 0.145]}
                scale={[1, Math.max(0.1, blink), 1]}
                material={mats.dark}
              >
                <boxGeometry args={[0.024, 0.046, 0.015]} />
              </mesh>
              <mesh
                position={[0.052, 0.01, 0.145]}
                scale={[1, Math.max(0.1, blink), 1]}
                material={mats.dark}
              >
                <boxGeometry args={[0.024, 0.046, 0.015]} />
              </mesh>

              {/* Cejas */}
              <mesh position={[-0.054, 0.056, 0.142]} rotation={[0, 0, 0.12]} material={mats.hair}>
                <boxGeometry args={[0.048, 0.014, 0.015]} />
              </mesh>
              <mesh position={[0.054, 0.056, 0.142]} rotation={[0, 0, -0.12]} material={mats.hair}>
                <boxGeometry args={[0.048, 0.014, 0.015]} />
              </mesh>

              {/* Bigote opcional (estilo señor del cine) */}
              {mustache && (
                <group position={[0, -0.042, 0.148]}>
                  <mesh position={[-0.032, 0, 0]} rotation={[0, 0, 0.25]} material={mats.hair}>
                    <boxGeometry args={[0.068, 0.028, 0.022]} />
                  </mesh>
                  <mesh position={[0.032, 0, 0]} rotation={[0, 0, -0.25]} material={mats.hair}>
                    <boxGeometry args={[0.068, 0.028, 0.022]} />
                  </mesh>
                </group>
              )}

              {/* Boca */}
              <mesh
                position={[0, -0.072, 0.142]}
                scale={[1, Math.max(0.2, mouthOpen), 1]}
                material={mats.dark}
              >
                <boxGeometry args={[0.05, 0.028, 0.015]} />
              </mesh>
            </group>
          </group>

          {/* BRAZO IZQUIERDO */}
          <group position={[0.19, 0.39, 0]} rotation={pose.leftArmRot ?? [0, 0, 0.12]}>
            {/* Manga superior */}
            <mesh
              geometry={geos.upperArm}
              material={mats.shirt}
              position={[0, -0.125, 0]}
              castShadow
            />
            {/* Antebrazo (codo) */}
            <group position={[0, -0.25, 0]} rotation={pose.leftForearmRot ?? [-0.25, 0, 0]}>
              <mesh
                geometry={geos.forearm}
                material={mats.skin}
                position={[0, -0.125, 0]}
                castShadow
              />
            </group>
          </group>

          {/* BRAZO DERECHO */}
          <group position={[-0.19, 0.39, 0]} rotation={pose.rightArmRot ?? [0, 0, -0.12]}>
            <mesh
              geometry={geos.upperArm}
              material={mats.shirt}
              position={[0, -0.125, 0]}
              castShadow
            />
            <group position={[0, -0.25, 0]} rotation={pose.rightForearmRot ?? [-0.25, 0, 0]}>
              <mesh
                geometry={geos.forearm}
                material={mats.skin}
                position={[0, -0.125, 0]}
                castShadow
              />
            </group>
          </group>
        </group>

        {/* PIERNA IZQUIERDA */}
        <group position={[0.078, 0, 0]} rotation={pose.leftLegRot ?? [0, 0, 0]}>
          <mesh
            geometry={geos.thigh}
            material={mats.pants}
            position={[0, -0.195, 0]}
            castShadow
          />
          <group position={[0, -0.39, 0]} rotation={pose.leftShinRot ?? [0, 0, 0]}>
            <mesh
              geometry={geos.shin}
              material={mats.pants}
              position={[0, -0.195, 0]}
              castShadow
            />
            {/* Zapatilla */}
            <mesh
              geometry={geos.shoe}
              material={mats.shoe}
              position={[0, -0.415, 0.045]}
              castShadow
              receiveShadow
            />
          </group>
        </group>

        {/* PIERNA DERECHA */}
        <group position={[-0.078, 0, 0]} rotation={pose.rightLegRot ?? [0, 0, 0]}>
          <mesh
            geometry={geos.thigh}
            material={mats.pants}
            position={[0, -0.195, 0]}
            castShadow
          />
          <group position={[0, -0.39, 0]} rotation={pose.rightShinRot ?? [0, 0, 0]}>
            <mesh
              geometry={geos.shin}
              material={mats.pants}
              position={[0, -0.195, 0]}
              castShadow
            />
            <mesh
              geometry={geos.shoe}
              material={mats.shoe}
              position={[0, -0.415, 0.045]}
              castShadow
              receiveShadow
            />
          </group>
        </group>
      </group>
    </group>
  );
};

export function getWalkPose(frame: number, fps = 30, speed = 1.6): LowPolyPose {
  const t = (frame / fps) * Math.PI * 2 * speed;
  const swing = Math.sin(t) * 0.45;
  const liftL = Math.max(0, Math.sin(t)) * 0.35;
  const liftR = Math.max(0, Math.sin(t + Math.PI)) * 0.35;
  return {
    hipsRot: [0, Math.sin(t) * 0.06, Math.cos(t) * 0.02],
    leftLegRot: [swing, 0, 0],
    leftShinRot: [liftL, 0, 0],
    rightLegRot: [-swing, 0, 0],
    rightShinRot: [liftR, 0, 0],
    leftArmRot: [-swing * 0.8, 0, 0.12],
    leftForearmRot: [-0.25 - Math.max(0, -swing) * 0.3, 0, 0],
    rightArmRot: [swing * 0.8, 0, -0.12],
    rightForearmRot: [-0.25 - Math.max(0, swing) * 0.3, 0, 0],
  };
}
