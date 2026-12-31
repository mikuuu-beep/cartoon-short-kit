// Olas determinísticas compartidas entre CPU (flotación de barcos/props) y
// malla de agua (BufferGeometry no indexado con flatShading).

/**
 * Altura de ola (Y relativa a la superficie base) en (x, z, t).
 * Suma de senos/cosenos con direcciones y velocidades distintas.
 * Usa la MISMA función para el agua y para hacer flotar barcos/props.
 */
export function waveHeight(x: number, z: number, t: number): number {
  return (
    0.18 * Math.sin(0.32 * x + 0.18 * z + 1.15 * t) +
    0.12 * Math.cos(0.24 * x - 0.42 * z + 0.9 * t) +
    0.06 * Math.sin(0.75 * x + 0.6 * z - 1.6 * t)
  );
}

/**
 * Desplaza en Y los vértices de un BufferGeometry NO indexado (flat shading).
 * `positions` es el array plano del atributo position (x, y, z por vértice):
 * cada vértice pasa a y = baseY + waveHeight(x, z, t).
 * Al ser no indexado, cada triángulo tiene sus propios vértices; como la altura
 * depende solo de (x, z, t), las caras siguen conectadas sin grietas y se
 * mantiene el aspecto facetado.
 *
 * Después de llamarla: geometry.attributes.position.needsUpdate = true y
 * (si se usa para normales) geometry.computeVertexNormals().
 */
export function displaceWaterVertices(
  positions: Float32Array | number[],
  baseY: number,
  t: number
): void {
  for (let i = 0; i + 2 < positions.length; i += 3) {
    const x = positions[i];
    const z = positions[i + 2];
    positions[i + 1] = baseY + waveHeight(x, z, t);
  }
}
