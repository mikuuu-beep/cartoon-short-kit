# Checklist obligatorio para cada nuevo Short

Formato de salida: **1080 x 1920 @ 30 fps** (vertical 9:16).

## 1. Enganche (Frame 1, 0–2 s)
- [ ] Acción o fallo visual inmediato desde el primer frame (nada de esperas ni logos).
- [ ] Texto grande en pantalla desde el inicio usando `CleanCaption` (`src/lib/lemo/CleanCaption.tsx`): centrado abajo, sin caja negra, `#FFFDF7` con sombra azul oscura suave.

## 2. Materiales y look
- [ ] `MeshStandardMaterial({ flatShading: true, roughness: 0.9 })` en todos los materiales.
- [ ] Sin texturas (todo color plano / low-poly).
- [ ] Sin negro puro (`#000000`): usar azul/grafito muy oscuro si hace falta contraste.
- [ ] `grain 0` (sin grano de película) en flat shading.

## 3. Iluminación
- [ ] Sol lateral respecto a la cámara.
- [ ] Nunca sol bajo de frente al agua (evita contraluz plano y reflejos quemados).

## 4. Agua y flotación
- [ ] Usar `waveHeight(x, z, t)` de `src/lib/lemo/water.ts` tanto para la malla de agua (`displaceWaterVertices`) como para la altura de barcos/props.
- [ ] Barcos y objetos flotantes sincronizados con la ola: misma `x`, `z`, `t` y función.

## 5. Animación de props y etiquetas
- [ ] Flechas, props y etiquetas entran con `popScale(t, start)` de `src/lib/lemo/motion.ts`.
- [ ] Aterrizajes con `squashOnLand` y subidas/rebotes con `riseBounce` cuando aplique.
- [ ] Todo determinístico: mismo frame -> mismo valor (sin `Math.random()` en render).

## 6. Subtítulos
- [ ] Duración de cada cue `>= max(1.8 s, duración de la voz + 0.6 s)`.
- [ ] No tapar el sujeto principal ni la acción (ajustar `bottom` si hace falta).
- [ ] Texto breve, legible en móvil (sin párrafos largos).

## 7. Audio (3 capas)
- [ ] Ambiente (viento, agua, caverna, etc.).
- [ ] Foley / efectos puntuales.
- [ ] Música con **ducking ~10 dB** bajo la voz.
- [ ] Al menos **2 silencios reales** (cortes de audio, no solo bajar volumen) antes del giro.
- [ ] Mezcla final normalizada a **-14 LUFS**.

## 8. Revisión antes del render final
- [ ] Generar hoja de contacto con stills cada 1–2 s y revisar composición, texto y acción.
- [ ] Corregir lo detectado en la hoja de contacto antes de lanzar el render completo.
- [ ] Ejecutar `npm run tsc` y confirmar que termina sin errores.
