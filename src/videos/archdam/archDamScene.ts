import * as THREE from "three";

// ---------------------------------------------------------------------------
// ArchDam shared world — paleta, layout y geometría low-poly (flatShading)
//
// Convención de ejes:
//   +X = derecha, +Y = arriba, +Z = hacia la cámara (la cámara mira hacia -Z).
//   La presa está centrada en X=0 y su arco se abre hacia -Z (lado agua).
//   El embalse queda DETRÁS de la presa (detrás del arco) y el río bajo DELANTE.
// ---------------------------------------------------------------------------

export const ARCH_SKY = "#78b8ff";
export const ARCH_SUN = "#fff4d6";
export const ARCH_CONCRETE = "#e5e8ec";
export const ARCH_WATER = "#1fa2c4";
export const ARCH_CREST = "#d9f4fa";
export const ARCH_TERRA_COTTA = "#8f6d4f";
export const ARCH_GREEN = "#5b7c47";
export const ARCH_HELMET_YELLOW = "#ffd34a";
export const ARCH_BLUEPRINT = "#dbeafe";
export const ARCH_CRACK_RED = "#c0392b";
export const ARCH_ARROW_RED = "#ff5a36";
export const ARCH_ARROW_GREEN = "#3ddc84";
export const ARCH_ARROW_YELLOW = "#ffd166";

// ---------------------------------------------------------------------------
// Layout compartido (unidades de mundo)
// ---------------------------------------------------------------------------

/** Centro (eje Z) del círculo que define el arco de la presa. */
export const ARCH_DAM_CENTER_Z = -2.0;
/** Radio de la línea central del arco. */
export const ARCH_DAM_RADIUS = 10.0;
/** Semiángulo del arco (rad). Arco total ≈ 110°. */
export const ARCH_DAM_HALF_ANGLE = 0.96;
/** Altura de la presa (base en Y=0, coronación en Y=6.2). */
export const ARCH_DAM_HEIGHT = 6.2;
/** Espesor de la presa en la coronación. */
export const ARCH_DAM_TOP_THICKNESS = 0.9;
/** Multiplicador de espesor en la base (presa más ancha abajo). */
export const ARCH_DAM_BASE_SCALE = 2.0;
/** X de los extremos del arco (≈ 8.19; quedan incrustados en el cañón). */
export const ARCH_DAM_END_X = ARCH_DAM_RADIUS * Math.sin(ARCH_DAM_HALF_ANGLE);

/** Cara interna del cañón: las paredes empiezan en |X| = 7.6. */
export const ARCH_CANYON_INNER_X = 7.6;
/** Inicio (lado cámara) y fondo del corredor del cañón. */
export const ARCH_CANYON_FRONT_Z = 9.0;
export const ARCH_CANYON_BACK_Z = -31.0;
/** Altura máxima aproximada de las paredes del cañón. */
export const ARCH_CANYON_TOP_Y = 12.2;

/** Borde del embalse (radio ligeramente dentro del muro para no dejar huecos). */
export const ARCH_RESERVOIR_EDGE_RADIUS = ARCH_DAM_RADIUS + 0.3; // 10.3
/** Semiancho del embalse (se mete 0.15 en las paredes del cañón). */
export const ARCH_RESERVOIR_EDGE_X = ARCH_CANYON_INNER_X + 0.15; // 7.75
/** Fondo del embalse (se mete 0.2 en la pared del fondo). */
export const ARCH_RESERVOIR_BACK_Z = ARCH_CANYON_BACK_Z - 0.2; // -31.2
/** Nivel de agua por defecto del embalse. */
export const ARCH_RESERVOIR_DEFAULT_LEVEL = 4.4;
/** Nivel máximo recomendado para las animaciones de crecida. */
export const ARCH_RESERVOIR_MAX_LEVEL = 5.6;

/** Orilla de roca firme donde se paran los personajes. */
export const ARCH_BANK_TOP_Y = 1.25;
export const ARCH_BANK_HALF_WIDTH = ARCH_CANYON_INNER_X + 0.05; // 7.65
export const ARCH_BANK_FRONT_Z = -1.9;
export const ARCH_BANK_BACK_Z = -7.2;

/** Río bajo aguas abajo (delante de la orilla). */
export const ARCH_RIVER_TOP_Y = 0.24;

/** Posiciones de los pies de los personajes sobre la orilla (Y = BANK_TOP_Y). */
export const ARCH_CHARACTER_SPOTS: Record<
  "engineer" | "rivalA" | "rivalB",
  [number, number, number]
> = {
  engineer: [-3.6, ARCH_BANK_TOP_Y, -4.6],
  rivalA: [0.3, ARCH_BANK_TOP_Y, -3.6],
  rivalB: [2.85, ARCH_BANK_TOP_Y, -3.7],
};

// ---------------------------------------------------------------------------
// Materiales (todos flatShading: true)
// ---------------------------------------------------------------------------

export function createConcreteMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: ARCH_CONCRETE,
    roughness: 0.72,
    metalness: 0.02,
    flatShading: true,
  });
}

export function createWaterMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: ARCH_WATER,
    emissive: ARCH_WATER,
    emissiveIntensity: 0.1,
    roughness: 0.32,
    metalness: 0.08,
    flatShading: true,
  });
}

export function createCrestMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: ARCH_CREST,
    emissive: ARCH_CREST,
    emissiveIntensity: 0.12,
    roughness: 0.5,
    transparent: true,
    opacity: 0.85,
    flatShading: true,
  });
}

export function createTerracottaMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: ARCH_TERRA_COTTA,
    roughness: 0.95,
    metalness: 0.02,
    flatShading: true,
  });
}

export function createGreenMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: ARCH_GREEN,
    roughness: 0.95,
    metalness: 0.02,
    flatShading: true,
  });
}

export interface ArchDamMaterials {
  concrete: THREE.MeshStandardMaterial;
  water: THREE.MeshStandardMaterial;
  crest: THREE.MeshStandardMaterial;
  terracotta: THREE.MeshStandardMaterial;
  green: THREE.MeshStandardMaterial;
}

export function createArchDamMaterials(): ArchDamMaterials {
  return {
    concrete: createConcreteMaterial(),
    water: createWaterMaterial(),
    crest: createCrestMaterial(),
    terracotta: createTerracottaMaterial(),
    green: createGreenMaterial(),
  };
}

// ---------------------------------------------------------------------------
// Geometría: presa de arco SÓLIDA y continua (una sola pared curva cerrada)
// ---------------------------------------------------------------------------

/**
 * Una única pared curva y cerrada mediante ExtrudeGeometry:
 * - planta en arco circular (radio ARCH_DAM_RADIUS) centrada en (0, c) en el
 *   plano de la forma; al rotar -90° en X, el arco se abre hacia -Z (agua).
 * - se extruye en altura y se acuña radialmente (más gruesa en la base).
 * No hay columnas ni huecos: es un sólido continuo de ancho ≈ 0.9–1.8.
 */
export function createArchDamGeometry(): THREE.BufferGeometry {
  const thickness = ARCH_DAM_TOP_THICKNESS;
  const halfAngle = ARCH_DAM_HALF_ANGLE;
  const R = ARCH_DAM_RADIUS;
  const H = ARCH_DAM_HEIGHT;
  const c = -ARCH_DAM_CENTER_Z; // centro del arco en espacio de forma (2.0)
  const rOuter = R + thickness / 2;
  const rInner = R - thickness / 2;
  const steps = 28;

  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= steps; i++) {
    const phi = -halfAngle + (2 * halfAngle * i) / steps;
    pts.push(new THREE.Vector2(rOuter * Math.sin(phi), c + rOuter * Math.cos(phi)));
  }
  for (let i = steps; i >= 0; i--) {
    const phi = -halfAngle + (2 * halfAngle * i) / steps;
    pts.push(new THREE.Vector2(rInner * Math.sin(phi), c + rInner * Math.cos(phi)));
  }

  const shape = new THREE.Shape(pts);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: H,
    bevelEnabled: false,
    steps: 1,
    curveSegments: 1,
  });

  // Acuñado: espesor crece hacia la base, en dirección radial al centro del arco.
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const sx = pos.getX(i);
    const sy = pos.getY(i);
    const ez = pos.getZ(i);
    const dy = sy - c;
    const r = Math.hypot(sx, dy);
    if (r > 1e-5) {
      const f = THREE.MathUtils.clamp(ez / H, 0, 1);
      const k = THREE.MathUtils.lerp(ARCH_DAM_BASE_SCALE, 1.0, f);
      const rNew = R + (r - R) * k;
      const s = rNew / r;
      pos.setXY(i, sx * s, c + dy * s);
    }
  }

  // La extrusión (Z forma) pasa a ser altura (+Y); el plano de la forma pasa a XZ.
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

// ---------------------------------------------------------------------------
// Geometría: embalse (solo detrás de la presa), cresta blanca y río bajo
// ---------------------------------------------------------------------------

/**
 * Superficie plana del embalse (Y local = 0, se coloca con mesh.position.y).
 * Ocupa la región detrás de la cara aguas arriba del arco, entre las paredes
 * del cañón, con los bordes metidos dentro de presa/paredes para no dejar gaps.
 */
export function createReservoirGeometry(): THREE.BufferGeometry {
  const c = -ARCH_DAM_CENTER_Z;
  const R = ARCH_RESERVOIR_EDGE_RADIUS;
  const edgeX = ARCH_RESERVOIR_EDGE_X;
  const backS = -ARCH_RESERVOIR_BACK_Z; // coordenada de forma = -z mundo
  const steps = 28;

  const arcY = (x: number) => c + Math.sqrt(Math.max(0, R * R - x * x));
  const pts: THREE.Vector2[] = [];
  pts.push(new THREE.Vector2(-edgeX, backS));
  pts.push(new THREE.Vector2(-edgeX, arcY(-edgeX)));
  for (let i = 1; i <= steps; i++) {
    const x = -edgeX + (2 * edgeX * i) / steps;
    pts.push(new THREE.Vector2(x, arcY(x)));
  }
  pts.push(new THREE.Vector2(edgeX, backS));

  const geo = new THREE.ShapeGeometry(new THREE.Shape(pts));
  geo.rotateX(-Math.PI / 2);
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Franja blanca de cresta (#d9f4fa) que flota sobre el embalse siguiendo el
 * arco de la presa. Se coloca en mesh.position.y = nivel + 0.035.
 */
export function createReservoirCrestGeometry(): THREE.BufferGeometry {
  const c = -ARCH_DAM_CENTER_Z;
  const rInner = ARCH_RESERVOIR_EDGE_RADIUS + 0.02;
  const rOuter = ARCH_RESERVOIR_EDGE_RADIUS + 0.68;
  const maxX = ARCH_CANYON_INNER_X - 0.45;
  const phiMax = Math.asin(Math.min(0.95, maxX / rOuter));
  const steps = 28;

  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= steps; i++) {
    const phi = -phiMax + (2 * phiMax * i) / steps;
    pts.push(new THREE.Vector2(rOuter * Math.sin(phi), c + rOuter * Math.cos(phi)));
  }
  for (let i = steps; i >= 0; i--) {
    const phi = -phiMax + (2 * phiMax * i) / steps;
    pts.push(new THREE.Vector2(rInner * Math.sin(phi), c + rInner * Math.cos(phi)));
  }

  const geo = new THREE.ShapeGeometry(new THREE.Shape(pts));
  geo.rotateX(-Math.PI / 2);
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Río bajo aguas abajo (delante de la orilla). Caja de poca altura cuyo tope
 * local es y=0; se coloca en mesh.position.y = ARCH_RIVER_TOP_Y.
 * Se extiende entre las paredes del cañón y se mete bajo la orilla.
 */
export function createDownstreamRiverGeometry(): THREE.BufferGeometry {
  const halfWidth = ARCH_CANYON_INNER_X + 0.15; // se mete en las paredes
  const frontZ = ARCH_CANYON_FRONT_Z; // 9.0
  const backZ = ARCH_BANK_FRONT_Z - 0.15; // -2.05, se mete bajo la orilla
  const depth = frontZ - backZ;
  const centerZ = (frontZ + backZ) / 2;
  const geo = new THREE.BoxGeometry(halfWidth * 2, ARCH_RIVER_TOP_Y, depth);
  geo.translate(0, -ARCH_RIVER_TOP_Y / 2, centerZ);
  geo.computeBoundingSphere();
  return geo;
}

// ---------------------------------------------------------------------------
// Helpers de construcción de roca low-poly
// ---------------------------------------------------------------------------

function hash01(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function addRock(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  sx: number,
  sy: number,
  sz: number,
  rotY = 0
): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  mesh.rotation.y = rotY;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

const CANYON_SEGMENTS = 10;
const WALL_TERRA_HEIGHTS = [8.6, 9.5, 7.9, 9.0, 10.2, 8.7, 9.3, 7.7, 9.7, 8.9];
const WALL_CAP_HEIGHTS = [1.9, 2.4, 1.7, 2.2, 2.5, 2.0, 2.3, 1.8, 2.4, 2.1];
const WALL_WIDTHS = [8.6, 10.2, 8.2, 9.4, 10.8, 8.8, 9.8, 8.0, 9.6, 9.0];

/**
 * Cañón sólido: dos paredes enormes (terracota abajo, verde arriba) que
 * flanquean todo el corredor, pared de fondo que cierra el embalse y suelo
 * continuo. Los extremos del arco (|X| ≈ 8.19) quedan incrustados en las
 * paredes (cara interna en |X| = 7.6).
 */
export function buildCanyonGroup(
  terracottaMat: THREE.Material,
  greenMat: THREE.Material
): THREE.Group {
  const group = new THREE.Group();
  group.name = "canyon";
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitDodeca = new THREE.DodecahedronGeometry(1, 0);

  const span = ARCH_CANYON_FRONT_Z - ARCH_CANYON_BACK_Z; // 40
  const segLen = span / CANYON_SEGMENTS; // 4
  const segDepth = segLen + 0.5; // solape entre segmentos

  for (const sign of [-1, 1] as const) {
    for (let i = 0; i < CANYON_SEGMENTS; i++) {
      const idx = sign < 0 ? i : (i + 4) % CANYON_SEGMENTS;
      const h = WALL_TERRA_HEIGHTS[idx];
      const capH = WALL_CAP_HEIGHTS[idx];
      const w = WALL_WIDTHS[idx];
      const zc = ARCH_CANYON_FRONT_Z - segLen * (i + 0.5);
      const rotY = (i % 2 === 0 ? 1 : -1) * 0.018 * sign;

      // Pared principal terracota (cara interna en |X| ≈ 7.6)
      addRock(
        group, unitBox, terracottaMat,
        sign * (ARCH_CANYON_INNER_X + w / 2 - 0.02),
        h / 2,
        zc,
        w, h, segDepth,
        rotY
      );

      // Banda superior verde
      const capW = w * 0.92;
      addRock(
        group, unitBox, greenMat,
        sign * (ARCH_CANYON_INNER_X + capW / 2 + 0.12),
        h + capH / 2 - 0.25,
        zc,
        capW, capH, segDepth - 0.1,
        rotY
      );

      // Montes bajos low-poly sobre la cresta verde
      for (let k = 0; k < 2; k++) {
        const hsh = hash01(idx * 7.3 + i * 3.1 + k * 5.7 + (sign > 0 ? 19.4 : 0));
        const mh = hash01(idx * 2.7 + k * 9.1 + (sign > 0 ? 5.5 : 1.3));
        const mx = sign * (ARCH_CANYON_INNER_X + capW * (0.28 + 0.42 * mh));
        const mz = zc + (k === 0 ? -1 : 1) * (0.6 + hsh * 0.7);
        addRock(
          group, unitDodeca, greenMat,
          mx,
          h + capH - 0.45 + hsh * 0.3,
          mz,
          1.5 + hsh * 1.0,
          1.15 + hsh * 0.7,
          1.5 + (1 - hsh) * 0.9,
          hsh * 3
        );
      }
    }

    // Rocas sueltas en el borde del río bajo (zona delantera, fuera de la orilla)
    for (let b = 0; b < 4; b++) {
      const hsh = hash01(b * 4.7 + (sign > 0 ? 11.3 : 2.9));
      addRock(
        group, unitDodeca, terracottaMat,
        sign * (ARCH_CANYON_INNER_X - 0.55 + hsh * 0.35),
        0.35 + hsh * 0.25,
        -0.4 + b * 1.6 + hsh * 0.5,
        0.75 + hsh * 0.55,
        0.65 + hsh * 0.45,
        0.75 + (1 - hsh) * 0.5,
        hsh * 2.4
      );
    }
  }

  // Pared de fondo que cierra completamente el embalse
  addRock(group, unitBox, terracottaMat, 0, 5, -33.5, 46, 10, 5, 0);
  addRock(group, unitBox, greenMat, 0, 11.05, -33.45, 46, 2.2, 4.8, 0);
  for (let i = 0; i < 5; i++) {
    const hsh = hash01(i * 6.1 + 3.3);
    addRock(
      group, unitDodeca, greenMat,
      -16 + i * 8,
      11.9 + hsh * 0.4,
      -33.2,
      2.6 + hsh * 1.3,
      1.7 + hsh,
      2.2 + (1 - hsh),
      hsh * 2.8
    );
  }

  // Suelo continuo del cañón (cara superior en Y=0)
  addRock(group, unitBox, terracottaMat, 0, -0.5, -13.25, 46, 1.0, 47.5, 0);

  return group;
}

/**
 * Orilla/plataforma de roca firme delante de la presa, con la cara superior
 * plana en Y = ARCH_BANK_TOP_Y (los personajes se apoyan ahí). Incluye faldón
 * de rocas hacia el río y pequeños matojos verdes en las esquinas traseras.
 */
export function buildBankGroup(
  terracottaMat: THREE.Material,
  greenMat: THREE.Material
): THREE.Group {
  const group = new THREE.Group();
  group.name = "bank";
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitDodeca = new THREE.DodecahedronGeometry(1, 0);

  const halfW = ARCH_BANK_HALF_WIDTH; // 7.65
  const width = halfW * 2; // 15.3
  const zFront = ARCH_BANK_FRONT_Z; // -1.9
  const zBack = ARCH_BANK_BACK_Z; // -7.2
  const depth = zFront - zBack; // 5.3
  const zc = (zFront + zBack) / 2;
  const topY = ARCH_BANK_TOP_Y; // 1.25

  // Plataforma principal (tope plano y despejado para los personajes)
  addRock(group, unitBox, terracottaMat, 0, topY / 2, zc, width, topY, depth, 0);

  // Faldón de rocas bajas hacia el río (rompe la línea recta del borde delantero)
  const skirtCount = 5;
  const skirtW = width / skirtCount + 0.35;
  for (let i = 0; i < skirtCount; i++) {
    const hsh = hash01(i * 5.3 + 1.7);
    const x = -width / 2 + (i + 0.5) * (width / skirtCount);
    addRock(
      group, unitBox, terracottaMat,
      x,
      0.42 + hsh * 0.1,
      zFront + 0.12 + hsh * 0.12,
      skirtW,
      0.84 + hsh * 0.24,
      1.15,
      (i % 2 === 0 ? 1 : -1) * 0.05
    );
  }

  // Rocas facetadas en los costados (siempre por debajo del nivel de la orilla)
  for (const sign of [-1, 1] as const) {
    for (let i = 0; i < 2; i++) {
      const hsh = hash01(i * 8.1 + (sign > 0 ? 4.2 : 0.9));
      addRock(
        group, unitDodeca, terracottaMat,
        sign * (halfW - 0.1),
        0.55 + hsh * 0.1,
        -2.4 - i * 2.2,
        0.9,
        0.75 + hsh * 0.2,
        1.2,
        hsh * 2
      );
    }
    // Matojo verde discreto en la esquina trasera (fuera de la zona de personajes)
    addRock(
      group, unitDodeca, greenMat,
      sign * (halfW - 0.9),
      topY + 0.12,
      zBack + 0.55,
      0.55,
      0.38,
      0.5,
      sign * 0.6
    );
  }

  return group;
}

// ---------------------------------------------------------------------------
// Constructores individuales de mallas (para usar directo en R3F con <primitive>)
// ---------------------------------------------------------------------------

export function createArchDamMesh(materials?: ArchDamMaterials): THREE.Mesh {
  const mat = materials?.concrete ?? createConcreteMaterial();
  const mesh = new THREE.Mesh(createArchDamGeometry(), mat);
  mesh.name = "arch-dam-solid";
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function createReservoirMesh(
  level: number = ARCH_RESERVOIR_DEFAULT_LEVEL,
  materials?: ArchDamMaterials
): THREE.Mesh {
  const mat = materials?.water ?? createWaterMaterial();
  const mesh = new THREE.Mesh(createReservoirGeometry(), mat);
  mesh.name = "reservoir-water";
  mesh.position.y = level;
  mesh.receiveShadow = true;
  return mesh;
}

export function createReservoirCrestMesh(
  level: number = ARCH_RESERVOIR_DEFAULT_LEVEL,
  materials?: ArchDamMaterials
): THREE.Mesh {
  const mat = materials?.crest ?? createCrestMaterial();
  const mesh = new THREE.Mesh(createReservoirCrestGeometry(), mat);
  mesh.name = "reservoir-crest";
  mesh.position.y = level + 0.035;
  return mesh;
}

export function createDownstreamRiverMesh(materials?: ArchDamMaterials): THREE.Mesh {
  const mat = materials?.water ?? createWaterMaterial();
  const mesh = new THREE.Mesh(createDownstreamRiverGeometry(), mat);
  mesh.name = "downstream-river";
  mesh.position.y = ARCH_RIVER_TOP_Y;
  mesh.receiveShadow = true;
  return mesh;
}

export function createCanyonGroup(materials?: ArchDamMaterials): THREE.Group {
  return buildCanyonGroup(
    materials?.terracotta ?? createTerracottaMaterial(),
    materials?.green ?? createGreenMaterial()
  );
}

export function createBankGroup(materials?: ArchDamMaterials): THREE.Group {
  return buildBankGroup(
    materials?.terracotta ?? createTerracottaMaterial(),
    materials?.green ?? createGreenMaterial()
  );
}

// ---------------------------------------------------------------------------
// Mundo completo compartido (presa + cañón + orilla + embalse + río bajo)
// ---------------------------------------------------------------------------

export interface ArchDamWorldOptions {
  /** Nivel inicial del embalse (Y). Por defecto ARCH_RESERVOIR_DEFAULT_LEVEL. */
  waterLevel?: number;
  /** Opacidad inicial de la cresta blanca (0 = oculta). Por defecto 0.85. */
  crestOpacity?: number;
}

export interface ArchDamWorld {
  group: THREE.Group;
  dam: THREE.Mesh;
  reservoir: THREE.Mesh;
  crest: THREE.Mesh;
  river: THREE.Mesh;
  canyon: THREE.Group;
  bank: THREE.Group;
  materials: ArchDamMaterials;
  /** Sube/baja el embalse (y su cresta) sin mover el río bajo ni la orilla. */
  setWaterLevel(level: number): void;
  /** Ajusta la opacidad de la cresta blanca (0 la oculta). */
  setCrestOpacity(opacity: number): void;
  dispose(): void;
}

export function buildArchDamWorld(options: ArchDamWorldOptions = {}): ArchDamWorld {
  const materials = createArchDamMaterials();
  const level = options.waterLevel ?? ARCH_RESERVOIR_DEFAULT_LEVEL;
  const crestOpacity = options.crestOpacity ?? materials.crest.opacity;

  const canyon = buildCanyonGroup(materials.terracotta, materials.green);
  const bank = buildBankGroup(materials.terracotta, materials.green);
  const dam = createArchDamMesh(materials);
  const reservoir = createReservoirMesh(level, materials);
  const crest = createReservoirCrestMesh(level, materials);
  const river = createDownstreamRiverMesh(materials);

  materials.crest.opacity = THREE.MathUtils.clamp(crestOpacity, 0, 1);
  crest.visible = crestOpacity > 0.01;

  const group = new THREE.Group();
  group.name = "arch-dam-world";
  group.add(canyon, bank, dam, reservoir, crest, river);

  const setWaterLevel = (next: number) => {
    const y = THREE.MathUtils.clamp(next, 0.3, ARCH_DAM_HEIGHT + 0.3);
    reservoir.position.y = y;
    crest.position.y = y + 0.035;
  };

  const setCrestOpacity = (opacity: number) => {
    const o = THREE.MathUtils.clamp(opacity, 0, 1);
    materials.crest.opacity = o;
    crest.visible = o > 0.01;
  };

  const dispose = () => {
    const geometries = new Set<THREE.BufferGeometry>();
    const disposedMats = new Set<THREE.Material>();
    group.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      if (mesh.geometry) geometries.add(mesh.geometry);
      const m = mesh.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(m)) m.forEach((mm) => disposedMats.add(mm));
      else if (m) disposedMats.add(m);
    });
    geometries.forEach((g) => g.dispose());
    disposedMats.forEach((m) => m.dispose());
  };

  return {
    group,
    dam,
    reservoir,
    crest,
    river,
    canyon,
    bank,
    materials,
    setWaterLevel,
    setCrestOpacity,
    dispose,
  };
}




