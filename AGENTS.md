# AGENTS.md — Reglas del proyecto `cartoon-short-kit`

Cada Short nuevo se produce en **1080 x 1920 @ 30 fps** y debe cumplir estas reglas. Checklist detallado en `guides/CHECKLIST_SHORTS.md`.

## Producción
- **Frame 1 (0–2 s):** acción o fallo visual inmediato + texto grande en pantalla con `CleanCaption` (`src/lib/lemo/CleanCaption.tsx`).
- **Materiales:** `MeshStandardMaterial({ flatShading: true, roughness: 0.9 })`; sin texturas y sin negro puro.
- **Luz:** sol lateral respecto a la cámara; nunca sol bajo de frente al agua.
- **Agua y flotación:** usar `waveHeight(x, z, t)` de `src/lib/lemo/water.ts` para la malla de agua (`displaceWaterVertices`) y para hacer flotar barcos/props, sincronizados.
- **Props y etiquetas:** flechas, props y etiquetas entran con `popScale()` de `src/lib/lemo/motion.ts`.
- **Subtítulos:** duración `>= max(1.8 s, voz + 0.6 s)`, centrados abajo, sin caja negra, `#FFFDF7` con sombra azul oscura suave y sin tapar el sujeto principal.
- **Audio:** 3 capas (ambiente + foley + música); música con ducking ~10 dB bajo la voz; al menos 2 silencios reales antes del giro; mezcla final a -14 LUFS.
- **Acabado:** `grain 0` en flat shading.

## Revisión obligatoria
- Generar una **hoja de contacto** con stills cada 1–2 s antes del render completo.
- Correr `npm run tsc` y confirmar que no hay errores de TypeScript.

## No tocar sin permiso
- Las escenas existentes de `archdam` (`ArchDamBlock1.tsx`, `ArchDamBlock2.tsx`, `ArchDamBlock3.tsx`, `archDamScene.ts`) no se modifican ni borran salvo petición explícita.
