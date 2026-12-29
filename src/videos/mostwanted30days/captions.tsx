// Overlays HTML de "MostWanted30Days" (1920x1080, zona segura 16:9).
// Siempre hermanos de <ThreeCanvas/> dentro de <AbsoluteFill/>.
// Incluye:
//   - Marcador fijo (HUD) arriba a la derecha: DÍA X · $XX · XX %
//   - Tarjeta de capítulo arriba a la izquierda
//   - Subtítulos/frases clave abajo con cambios secos (sin fades largos)
//   - Overlays diegéticos breves (SMS Intro, Yogur, TV, Cajero, Arven, $100M, Faltan 4 días)
import React from "react";
import { AbsoluteFill } from "remotion";
import {
  CH1_TRUCK_OPEN_TO,
  CH1_YOGURT_CARD_TO,
  CH1_YOGURT_TEXT,
  CH2_ATM_FROM,
  CH2_ATM_TEXT,
  CH2_ATM_TO,
  CH3_ARVEN_FROM,
  CH3_ARVEN_TEXT,
  CH3_ARVEN_TO,
  CH5_CALENDAR_FROM,
  CH5_CALENDAR_TEXT,
  CH5_CALENDAR_TO,
  CH5_PAPER_FROM,
  CH5_PAPER_TO,
  CH6_BREACH_FRAME,
  INTRO_MSG_FROM,
  INTRO_MSG_TEXT,
  INTRO_MSG_TO,
  INTRO_REPLY_FROM,
  INTRO_REPLY_TEXT,
  OUTRO_FROM,
  captionAt,
  hudStateAt,
  phaseAt,
  type CaptionTone,
  type StatusColor,
} from "./story";

const DISPLAY_FONT = '"Arial Black", "Helvetica Neue", Impact, Arial, sans-serif';
const UI_FONT = 'Arial, "Helvetica Neue", Helvetica, sans-serif';

const STATUS_STYLE: Record<StatusColor, { text: string; border: string; bg: string; glow: string }> = {
  red: {
    text: "#ff3b2c",
    border: "#ff3b2c",
    bg: "rgba(22, 4, 6, 0.9)",
    glow: "0 0 28px rgba(255, 45, 36, 0.55)",
  },
  yellow: {
    text: "#ffd93b",
    border: "#ffd93b",
    bg: "rgba(28, 22, 4, 0.92)",
    glow: "0 0 28px rgba(255, 217, 59, 0.5)",
  },
  amber: {
    text: "#ffbe66",
    border: "#e89238",
    bg: "rgba(28, 17, 7, 0.88)",
    glow: "0 0 22px rgba(232, 146, 56, 0.35)",
  },
  cold: {
    text: "#bfe0ff",
    border: "#5c9ce6",
    bg: "rgba(6, 14, 24, 0.88)",
    glow: "0 0 18px rgba(92, 156, 230, 0.3)",
  },
};

const CAPTION_COLORS: Record<CaptionTone, string> = {
  white: "#ffffff",
  yellow: "#ffd93b",
  red: "#ff4232",
  amber: "#ffbe66",
};

// ---------------------------------------------------------------------------
// Marcador fijo superior derecho: DÍA X · $XX · XX %
// ---------------------------------------------------------------------------
const LiveHud: React.FC<{ frame: number }> = ({ frame }) => {
  const hud = hudStateAt(frame);
  const style = STATUS_STYLE[hud.statusColor];
  const blinkOn = !hud.blink || Math.floor(frame / 6) % 2 === 0;

  return (
    <div
      style={{
        position: "absolute",
        top: 38,
        right: 48,
        display: "flex",
        alignItems: "center",
        gap: 14,
        padding: "14px 26px",
        borderRadius: 10,
        background: hud.isBreach ? "rgba(68, 4, 6, 0.96)" : style.bg,
        border: `3px solid ${style.border}`,
        boxShadow: `0 12px 30px rgba(0,0,0,0.65), ${style.glow}`,
        opacity: hud.isDoubt ? (blinkOn ? 1 : 0.42) : 1,
      }}
    >
      <div
        style={{
          width: 14,
          height: 14,
          borderRadius: "50%",
          background: style.text,
          boxShadow: `0 0 12px ${style.text}`,
          opacity: blinkOn ? 1 : 0.2,
        }}
      />
      <div
        style={{
          fontFamily: DISPLAY_FONT,
          fontWeight: 900,
          fontSize: 34,
          letterSpacing: 1.2,
          color: hud.isBreach ? "#ffffff" : style.text,
          textShadow: "0 3px 0 #000000",
          whiteSpace: "nowrap",
        }}
      >
        {hud.displayText}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Tarjeta de capítulo superior izquierda
// ---------------------------------------------------------------------------
const ChapterCard: React.FC<{ frame: number }> = ({ frame }) => {
  const phase = phaseAt(frame);
  const accent = STATUS_STYLE[phase.statusColor].border;

  return (
    <div
      style={{
        position: "absolute",
        top: 38,
        left: 48,
        background: "rgba(5, 8, 14, 0.84)",
        borderLeft: `8px solid ${accent}`,
        borderRadius: 8,
        padding: "12px 24px 12px 20px",
        boxShadow: "0 10px 26px rgba(0,0,0,0.6)",
      }}
    >
      <div
        style={{
          fontFamily: UI_FONT,
          fontWeight: 700,
          fontSize: 18,
          letterSpacing: 2.4,
          color: "rgba(255,255,255,0.72)",
          textTransform: "uppercase",
        }}
      >
        {phase.label}
      </div>
      <div
        style={{
          fontFamily: DISPLAY_FONT,
          fontWeight: 900,
          fontSize: 34,
          letterSpacing: -0.4,
          color: "#ffffff",
          textShadow: "0 3px 0 #000000",
          marginTop: 2,
        }}
      >
        {phase.title}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Overlays diegéticos breves (cambios secos)
// ---------------------------------------------------------------------------
const ContextOverlays: React.FC<{ frame: number }> = ({ frame }) => {
  // Intro: SMS entrante -> respuesta "Lo prometo"
  if (frame >= INTRO_MSG_FROM && frame < INTRO_MSG_TO) {
    return (
      <div
        style={{
          position: "absolute",
          right: 64,
          top: "30%",
          maxWidth: 580,
          display: "flex",
          flexDirection: "column",
          gap: 14,
        }}
      >
        <div
          style={{
            background: "rgba(18, 22, 30, 0.94)",
            border: "2px solid rgba(255,255,255,0.22)",
            borderRadius: "18px 18px 18px 4px",
            padding: "18px 24px",
            fontFamily: UI_FONT,
            fontSize: 30,
            fontWeight: 700,
            color: "#ffffff",
            boxShadow: "0 12px 30px rgba(0,0,0,0.65)",
          }}
        >
          {INTRO_MSG_TEXT}
        </div>
        {frame >= INTRO_REPLY_FROM && (
          <div
            style={{
              alignSelf: "flex-end",
              background: "#c8231d",
              borderRadius: "18px 18px 4px 18px",
              padding: "14px 26px",
              fontFamily: DISPLAY_FONT,
              fontSize: 32,
              fontWeight: 900,
              color: "#ffffff",
              boxShadow: "0 10px 26px rgba(200,35,29,0.5)",
            }}
          >
            {INTRO_REPLY_TEXT}
          </div>
        )}
      </div>
    );
  }

  // Capítulo 1: pausa seca del camión de yogur
  if (frame >= CH1_TRUCK_OPEN_TO && frame < CH1_YOGURT_CARD_TO) {
    return (
      <AbsoluteFill
        style={{
          justifyContent: "flex-start",
          alignItems: "center",
          paddingTop: 185,
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            background: "rgba(6, 12, 24, 0.92)",
            border: "5px solid #ffd93b",
            borderRadius: 12,
            padding: "24px 48px",
            fontFamily: DISPLAY_FONT,
            fontSize: 64,
            fontWeight: 900,
            color: "#ffd93b",
            letterSpacing: 1,
            textShadow: "0 6px 0 #000000",
            boxShadow: "0 18px 50px rgba(0,0,0,0.8)",
          }}
        >
          {CH1_YOGURT_TEXT}
        </div>
      </AbsoluteFill>
    );
  }

  // Capítulo 2: sello CUENTA BLOQUEADA
  if (frame >= CH2_ATM_FROM && frame < CH2_ATM_TO) {
    return (
      <div
        style={{
          position: "absolute",
          left: 64,
          top: "32%",
          background: "rgba(70, 5, 8, 0.92)",
          border: "4px solid #ff3b2c",
          borderRadius: 10,
          padding: "14px 28px",
          fontFamily: DISPLAY_FONT,
          fontSize: 38,
          fontWeight: 900,
          color: "#ff5c4d",
          letterSpacing: 1.5,
          boxShadow: "0 14px 36px rgba(0,0,0,0.75)",
        }}
      >
        {CH2_ATM_TEXT}
      </div>
    );
  }

  // Capítulo 3: etiqueta FUNDACIÓN ARVEN
  if (frame >= CH3_ARVEN_FROM && frame < CH3_ARVEN_TO) {
    return (
      <div
        style={{
          position: "absolute",
          right: 64,
          top: "26%",
          background: "rgba(10, 14, 22, 0.92)",
          borderLeft: "8px solid #ff3b2c",
          borderRadius: 8,
          padding: "14px 26px",
          fontFamily: DISPLAY_FONT,
          fontSize: 34,
          fontWeight: 900,
          color: "#ffffff",
          letterSpacing: 1.4,
          boxShadow: "0 12px 32px rgba(0,0,0,0.7)",
        }}
      >
        {CH3_ARVEN_TEXT}
      </div>
    );
  }

  // Capítulo 5: recompensa $100M
  if (frame >= CH5_PAPER_FROM && frame < CH5_PAPER_TO) {
    return (
      <div
        style={{
          position: "absolute",
          left: 64,
          top: "28%",
          background: "rgba(244, 234, 210, 0.96)",
          border: "4px solid #8f1d14",
          borderRadius: 8,
          padding: "16px 30px",
          boxShadow: "0 16px 40px rgba(0,0,0,0.65)",
        }}
      >
        <div
          style={{
            fontFamily: UI_FONT,
            fontSize: 18,
            fontWeight: 900,
            letterSpacing: 2,
            color: "#3b2c20",
          }}
        >
          RECOMPENSA ACTUALIZADA
        </div>
        <div
          style={{
            fontFamily: DISPLAY_FONT,
            fontSize: 64,
            fontWeight: 900,
            color: "#b81d1d",
            lineHeight: 1.05,
          }}
        >
          $100M
        </div>
      </div>
    );
  }

  // Capítulo 5: calendario "Faltan 4 días"
  if (frame >= CH5_CALENDAR_FROM && frame < CH5_CALENDAR_TO) {
    return (
      <div
        style={{
          position: "absolute",
          right: 64,
          top: "28%",
          background: "rgba(42, 26, 12, 0.94)",
          border: "4px solid #ffbe66",
          borderRadius: 10,
          padding: "16px 30px",
          fontFamily: DISPLAY_FONT,
          fontSize: 42,
          fontWeight: 900,
          color: "#ffd98a",
          boxShadow: "0 14px 36px rgba(0,0,0,0.65)",
        }}
      >
        {CH5_CALENDAR_TEXT}
      </div>
    );
  }

  return null;
};

// ---------------------------------------------------------------------------
// Subtítulos / frases clave abajo (cambios secos, alto contraste)
// ---------------------------------------------------------------------------
const SubtitleBar: React.FC<{ frame: number }> = ({ frame }) => {
  const cue = captionAt(frame);
  if (!cue) return null;

  return (
    <div
      style={{
        position: "absolute",
        bottom: 58,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        paddingLeft: 80,
        paddingRight: 80,
      }}
    >
      <div
        style={{
          background: "rgba(4, 7, 12, 0.88)",
          border: "2px solid rgba(255,255,255,0.16)",
          borderRadius: 10,
          padding: "14px 34px",
          maxWidth: 1520,
          textAlign: "center",
          boxShadow: "0 10px 30px rgba(0,0,0,0.75)",
        }}
      >
        <div
          style={{
            fontFamily: DISPLAY_FONT,
            fontWeight: 900,
            fontSize: 42,
            lineHeight: 1.12,
            color: CAPTION_COLORS[cue.tone],
            textShadow: "0 4px 0 #000000",
          }}
        >
          {cue.text}
        </div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Destello de luces policiales (roja/azul) tras el salto a 100 % en Día 30
// ---------------------------------------------------------------------------
const PoliceFlashOverlay: React.FC<{ frame: number }> = ({ frame }) => {
  if (frame < CH6_BREACH_FRAME || frame >= OUTRO_FROM) return null;
  const isRed = Math.floor((frame - CH6_BREACH_FRAME) / 5) % 2 === 0;
  const alpha = frame < CH6_BREACH_FRAME + 20 ? 0.34 : 0.16;

  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        background: isRed
          ? `radial-gradient(circle at 20% 45%, rgba(255, 32, 32, ${alpha}) 0%, rgba(255, 32, 32, 0) 60%)`
          : `radial-gradient(circle at 80% 45%, rgba(30, 110, 255, ${alpha}) 0%, rgba(30, 110, 255, 0) 60%)`,
      }}
    />
  );
};

export const MostWantedOverlays: React.FC<{ frame: number }> = ({ frame }) => {
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <PoliceFlashOverlay frame={frame} />
      <ChapterCard frame={frame} />
      <LiveHud frame={frame} />
      <ContextOverlays frame={frame} />
      <SubtitleBar frame={frame} />
    </AbsoluteFill>
  );
};
