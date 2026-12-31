import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { clamp01, popScale } from "./motion";

export interface CaptionCue {
  startSec: number;
  endSec: number;
  text: string;
}

export interface CleanCaptionProps {
  cues: CaptionCue[];
  /** Distancia desde el borde inferior en px (por defecto 240, zona segura 9:16). */
  bottom?: number;
  /** Tamaño de fuente en px (por defecto 56 para evitar líneas huérfanas en 9:16). */
  fontSize?: number;
}

// Sombra azul oscura suave, sin caja negra detrás del texto.
const TEXT_SHADOW =
  "0 4px 18px rgba(8, 24, 48, 0.55), 0 2px 6px rgba(8, 24, 48, 0.45), 0 1px 2px rgba(8, 24, 48, 0.5)";

/**
 * Subtítulos limpios para shorts 9:16:
 * - centrados abajo, sin caja negra;
 * - texto blanco cálido #FFFDF7 con sombra azul oscura suave;
 * - entrada con popScale() y fade corto de salida;
 * - siempre determinístico respecto al frame actual.
 */
export const CleanCaption: React.FC<CleanCaptionProps> = ({
  cues,
  bottom = 240,
  fontSize = 56,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const time = frame / fps;

  const active = cues.find(
    (cue) => time >= cue.startSec && time < cue.endSec
  );
  if (!active) return null;

  const elapsed = time - active.startSec;
  const remaining = active.endSec - time;
  const scale = popScale(time, active.startSec);
  const opacity = clamp01(elapsed / 0.12) * clamp01(remaining / 0.15);

  return (
    <AbsoluteFill
      style={{
        justifyContent: "flex-end",
        alignItems: "center",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom,
          display: "flex",
          justifyContent: "center",
          padding: "0 64px",
          transform: `scale(${scale})`,
          transformOrigin: "50% 100%",
          opacity,
        }}
      >
        <span
          style={{
            color: "#FFFDF7",
            fontFamily:
              "'Inter', 'Arial Black', 'Segoe UI', system-ui, sans-serif",
            fontWeight: 800,
            fontSize,
            lineHeight: 1.08,
            letterSpacing: "-0.5px",
            textAlign: "center",
            whiteSpace: "pre-line",
            textShadow: TEXT_SHADOW,
          }}
        >
          {active.text}
        </span>
      </div>
    </AbsoluteFill>
  );
};
