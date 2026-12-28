// Overlays HTML de "Ourang Medan" (siempre hermanos de <ThreeCanvas/> dentro de <AbsoluteFill/>,
// nunca dentro del canvas 3D):
//   - Hook 0-90: "TODOS LOS OFICIALES ESTÁN MUERTOS... YO MUERO" con entrada tipo golpe.
//   - Subtítulos 90-1800: frases cortas sincronizadas con las 6 escenas (CAPTIONS en story.ts).
//   - Screen flashes: luz fría al entrar al puente (frame 600) y destello blanco/naranja en la detonación.
import React from "react";
import { AbsoluteFill } from "remotion";
import {
  HOOK_END,
  S3_FLASH_FROM,
  S3_FLASH_LEN,
  S5_BOOM_FRAME,
  captionAt,
  clamp01,
  easeOutCubic,
  type CaptionTone,
} from "./story";

const DISPLAY_FONT = '"Arial Black", "Helvetica Neue", Impact, Arial, sans-serif';
const CAPTION_FONT = 'Arial, "Helvetica Neue", Helvetica, sans-serif';

// Zona segura de Shorts (1080x1920): tercio medio-bajo, por encima de la UI inferior.
const SAFE_BOTTOM = 430;
const SAFE_SIDE = 46;

const TONE_COLOR: Record<CaptionTone, string> = {
  white: "#ffffff",
  yellow: "#ffd83a",
  red: "#ff4636",
};

// ---------------------------------------------------------------------------
// Gancho 0-90: entrada rápida tipo golpe (escala 1.3 -> 1 + jitter inicial + flash rojo)
// ---------------------------------------------------------------------------
const HookOverlay: React.FC<{ frame: number }> = ({ frame }) => {
  const slam = easeOutCubic(clamp01(frame / 9));
  // Ya legible en el frame 0 (sin fade-in lento): 0.8 -> 1 en los primeros 3 frames.
  const opacity = 0.8 + 0.2 * clamp01(frame / 3);
  const scale = 1.3 - 0.3 * slam + (frame > 10 ? 0.011 * Math.sin(frame * 0.52) : 0);
  const hit = frame < 12 ? Math.sin(frame * 2.4) * (12 - frame) * 1.15 : 0;
  const pulse = 0.5 + 0.5 * Math.sin(frame * 0.9);
  const glow = 0.28 + 0.16 * pulse;

  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        justifyContent: "flex-end",
        alignItems: "center",
        paddingBottom: SAFE_BOTTOM + 10,
        paddingLeft: 40,
        paddingRight: 40,
        boxSizing: "border-box",
      }}
    >
      <div
        style={{
          opacity,
          width: "100%",
          maxWidth: 1000,
          boxSizing: "border-box",
          transform: `translate(${hit.toFixed(2)}px, 0px) scale(${scale.toFixed(4)})`,
          transformOrigin: "50% 100%",
          background: "rgba(5, 5, 8, 0.82)",
          borderLeft: "12px solid #ff3a2e",
          borderRadius: 10,
          padding: "24px 30px 22px 30px",
          boxShadow: `0 18px 52px rgba(0,0,0,0.78), 0 0 64px rgba(255,44,26,${glow.toFixed(3)})`,
          textAlign: "left",
        }}
      >
        <div
          style={{
            fontFamily: DISPLAY_FONT,
            fontWeight: 900,
            fontSize: 64,
            lineHeight: 1.04,
            color: "#ffffff",
            letterSpacing: -1.5,
            whiteSpace: "pre-line",
            textShadow: "0 5px 0 #000000, 0 0 22px rgba(0,0,0,0.95)",
          }}
        >
          {"TODOS LOS OFICIALES\nESTÁN MUERTOS..."}
        </div>
        <div
          style={{
            fontFamily: DISPLAY_FONT,
            fontWeight: 900,
            fontSize: 118,
            lineHeight: 1.02,
            marginTop: 8,
            color: "#ff3b2c",
            letterSpacing: -2,
            whiteSpace: "nowrap",
            textShadow: "0 6px 0 #000000, 0 0 28px rgba(255,44,24,0.6)",
            WebkitTextStroke: "2px #1c0503",
          }}
        >
          YO MUERO
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Subtítulos 90-1800: placa oscura semitransparente + texto grande blanco/amarillo/rojo
// ---------------------------------------------------------------------------
const CueOverlay: React.FC<{ frame: number }> = ({ frame }) => {
  const cue = captionAt(frame);
  if (!cue) return null;

  const local = frame - cue.from;
  const dur = cue.to - cue.from;
  const enter = easeOutCubic(clamp01(local / 6));
  const exit = cue.to < 1800 ? 1 - clamp01((local - (dur - 4)) / 4) : 1;
  const opacity = clamp01(local / 4) * exit;
  const scale = 0.94 + 0.06 * enter;
  const lift = (1 - enter) * 20;

  const color = TONE_COLOR[cue.tone];

  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        justifyContent: "flex-end",
        alignItems: "center",
        paddingBottom: SAFE_BOTTOM,
        paddingLeft: SAFE_SIDE,
        paddingRight: SAFE_SIDE,
        boxSizing: "border-box",
      }}
    >
      <div
        style={{
          opacity,
          transform: `translateY(${lift.toFixed(2)}px) scale(${scale.toFixed(4)})`,
          transformOrigin: "50% 100%",
          maxWidth: 988,
          background: "rgba(4, 8, 14, 0.74)",
          border: "2px solid rgba(255,255,255,0.12)",
          borderRadius: 12,
          padding: "16px 26px 18px 26px",
          boxShadow: "0 12px 34px rgba(0,0,0,0.6)",
          textAlign: "center",
        }}
      >
        <div
          style={{
            fontFamily: CAPTION_FONT,
            fontWeight: 900,
            fontSize: 64,
            lineHeight: 1.08,
            letterSpacing: -0.5,
            color,
            whiteSpace: "pre-line",
            textShadow: "0 4px 0 #000000, 0 0 18px rgba(0,0,0,0.95)",
          }}
        >
          {cue.text}
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const CaptionsOverlay: React.FC<{ frame: number }> = ({ frame }) => {
  if (frame < 0 || frame >= 1800) return null;
  if (frame < HOOK_END) return <HookOverlay frame={frame} />;
  return <CueOverlay frame={frame} />;
};

// ---------------------------------------------------------------------------
// Screen flashes HTML: golpe frío escena 3 + pico de detonación escena 5
// ---------------------------------------------------------------------------
export const ScreenFlashOverlay: React.FC<{ frame: number }> = ({ frame }) => {
  // Escena 3 (frame 600): flash frío azulado que decae rápido
  const coldAge = frame - S3_FLASH_FROM;
  const cold = coldAge >= 0 && coldAge < S3_FLASH_LEN ? Math.pow(1 - coldAge / S3_FLASH_LEN, 2.4) * 0.62 : 0;

  // Escena 5 (frame 1350 = 1200 + S5_EXPLOSION): blanco incandescente -> naranja
  const boomAge = frame - S5_BOOM_FRAME;
  const boomWhite = boomAge >= 0 && boomAge < 8 ? Math.pow(1 - boomAge / 8, 1.8) * 0.92 : 0;
  const boomOrange = boomAge >= 0 && boomAge < 46 ? Math.pow(1 - boomAge / 46, 1.7) * 0.46 : 0;

  if (cold <= 0.001 && boomWhite <= 0.001 && boomOrange <= 0.001) return null;

  return (
    <>
      {cold > 0.001 && (
        <AbsoluteFill
          style={{
            background: "radial-gradient(circle at 50% 42%, #f4f9ff 0%, #bcdcff 45%, #6c99cf 100%)",
            opacity: cold,
            pointerEvents: "none",
          }}
        />
      )}
      {boomOrange > 0.001 && (
        <AbsoluteFill
          style={{
            background: "radial-gradient(circle at 50% 52%, #ffd27a 0%, #ff8a2a 38%, #d53812 100%)",
            opacity: boomOrange,
            mixBlendMode: "screen",
            pointerEvents: "none",
          }}
        />
      )}
      {boomWhite > 0.001 && (
        <AbsoluteFill
          style={{
            background: "#fff8ea",
            opacity: boomWhite,
            pointerEvents: "none",
          }}
        />
      )}
    </>
  );
};
