// DOM overlays for the Petrov short: crisp subtitles, the 1983 / SERPUKHOV-15 title label, the typographic
// "5 vs CIENTOS" contrast of scene 5a and the final question card. Everything is driven by `frame` (no CSS timers),
// so renders are deterministic at any scale.
import React from "react";
import { AbsoluteFill } from "remotion";
import { CAPTIONS, S8_CARD, clamp01, easeOut, mix, ramp, smooth } from "./story";
import { FONT_ANTON, FONT_BLACK, FONT_SANS, FONT_SUB } from "./fonts";

const RED = "#E53935";

// --------------------------------------------------------------------------------------------- subtitles
export const Subtitles: React.FC<{ frame: number }> = ({ frame }) => {
  const cap = CAPTIONS.find((c) => !c.card && frame >= c.from && frame < c.to);
  if (!cap) return null;
  const o = Math.min(clamp01((frame - cap.from + 1) / 4), clamp01((cap.to - frame) / 4));
  const longest = Math.max(...cap.lines.map((l) => l.length));
  const fontSize = longest > 36 ? 39 : 44;
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 108,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        opacity: o,
      }}
    >
      <div style={{ width: 54, height: 5, borderRadius: 3, background: RED, marginBottom: 10, boxShadow: "0 0 14px rgba(229,57,53,.75)" }} />
      <div
        style={{
          maxWidth: 1010,
          padding: "13px 34px 16px",
          borderRadius: 13,
          background: "rgba(5, 8, 14, 0.84)",
          border: "1px solid rgba(255,255,255,0.09)",
          boxShadow: "0 12px 40px rgba(0,0,0,0.45)",
          textAlign: "center",
          color: "#fbf7ef",
          fontFamily: FONT_SUB,
          fontWeight: 700,
          fontSize,
          lineHeight: 1.22,
          letterSpacing: "-0.1px",
          textShadow: "0 2px 10px rgba(0,0,0,0.85)",
        }}
      >
        {cap.lines.map((l, i) => (
          <div key={i} style={{ whiteSpace: "nowrap" }}>
            {l}
          </div>
        ))}
      </div>
    </div>
  );
};

// --------------------------------------------------------------------------------------------- scene 1 label
export const TimelineLabel: React.FC<{ frame: number }> = ({ frame }) => {
  const o = Math.min(smooth(ramp(frame, 3, 16)), 1 - smooth(ramp(frame, 164, 180)));
  if (o <= 0.001) return null;
  const slide = mix(-26, 0, smooth(ramp(frame, 3, 20)));
  return (
    <div style={{ position: "absolute", left: 62, top: 96, display: "flex", gap: 20, opacity: o, transform: `translateX(${slide}px)` }}>
      <div style={{ width: 9, height: 112, background: RED, borderRadius: 3, boxShadow: "0 0 18px rgba(229,57,53,.8)" }} />
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <div
          style={{
            fontFamily: FONT_ANTON,
            fontSize: 68,
            lineHeight: 1.0,
            letterSpacing: 2.5,
            color: "#f7f0e4",
            textShadow: "0 4px 22px rgba(0,0,0,0.8), 0 0 30px rgba(0,0,0,0.6)",
            whiteSpace: "nowrap",
          }}
        >
          1983 <span style={{ color: RED }}>/</span> SERPUKHOV-15
        </div>
        <div
          style={{
            marginTop: 8,
            fontFamily: FONT_SANS,
            fontWeight: 800,
            fontSize: 29,
            letterSpacing: 5,
            color: "#ffb0a6",
            textShadow: "0 2px 10px rgba(0,0,0,0.9)",
          }}
        >
          26 DE SEPTIEMBRE · 00:15 · URSS
        </div>
      </div>
    </div>
  );
};

// --------------------------------------------------------------------------------------------- scene 5a: 5 vs CIENTOS
const MISSILES = Array.from({ length: 96 }, (_, i) => {
  const col = i % 12;
  const row = Math.floor(i / 12);
  const x = 36 + col * 86 + Math.sin(i * 12.9898) * 16;
  const y = 190 + row * 96 + Math.cos(i * 78.233) * 12;
  return { x, y, rot: 38 + Math.sin(i * 3.1) * 8, delay: (i * 7) % 26, tint: i % 3, size: 30 + (i % 4) * 3 };
});

export const FiveVsHundreds: React.FC<{ frame: number }> = ({ frame }) => {
  const lf = frame - 870;
  if (lf < 0 || lf >= 198) return null;
  // hard cut in: the analysis screen is fully opaque (no 3D bleed-through) and unmounts on the cut at 1068
  const env = clamp01(ramp(lf, 0, 4));
  const headOp = smooth(ramp(lf, 6, 18));

  // big red 5
  const p5 = easeOut(ramp(lf, 12, 30));
  const shrink = smooth(ramp(lf, 130, 148));
  const fiveOp = clamp01(ramp(lf, 10, 20));
  const fiveScale = mix(1.32, 1, p5) * mix(1, 0.46, shrink);
  const fiveY = mix(34, 0, p5) + mix(0, -212, shrink);
  const fiveX = Math.sin(lf * 2.1) * 9 * (1 - p5);
  const labelOp = smooth(ramp(lf, 22, 36)) * (1 - smooth(ramp(lf, 126, 138)));
  const strike = smooth(ramp(lf, 132, 146));

  // CIENTOS slam
  const cOp = clamp01(ramp(lf, 140, 146));
  const pC = easeOut(ramp(lf, 142, 158));
  const cScale = mix(1.6, 1, pC) * (1 + 0.025 * ramp(lf, 158, 198));
  const cX = Math.sin(lf * 2.7) * 12 * (1 - pC);
  const underline = easeOut(ramp(lf, 147, 161));
  const label2Op = smooth(ramp(lf, 152, 166));
  const fieldOp = smooth(ramp(lf, 140, 152));

  return (
    <AbsoluteFill style={{ opacity: env, pointerEvents: "none", overflow: "hidden" }}>
      {/* dark stage with scanlines */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse 94% 66% at 50% 42%, #2a0b0f 0%, #120a12 50%, #05070d 100%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          opacity: 0.2,
          background: "repeating-linear-gradient(0deg, rgba(255,255,255,0.05) 0px, rgba(255,255,255,0.05) 1px, transparent 1px, transparent 5px)",
        }}
      />

      {/* field of "hundreds" of missiles behind CIENTOS */}
      {lf >= 140 && (
        <div style={{ position: "absolute", inset: 0, opacity: fieldOp }}>
          {MISSILES.map((m, i) => {
            const op = smooth(ramp(lf, 143 + m.delay, 152 + m.delay)) * (0.34 + 0.34 * Math.abs(Math.sin(i * 1.7)));
            const col = m.tint === 0 ? "#ff4a3d" : m.tint === 1 ? "#ff8a5c" : "#ffc2a8";
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: m.x,
                  top: m.y,
                  width: m.size,
                  height: m.size,
                  background: col,
                  opacity: op,
                  transform: `rotate(${m.rot}deg)`,
                  clipPath: "polygon(50% 0%, 100% 100%, 50% 78%, 0% 100%)",
                  filter: "drop-shadow(0 0 8px rgba(255,80,60,0.55))",
                }}
              />
            );
          })}
        </div>
      )}

      {/* header */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 148,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          gap: 18,
          opacity: headOp,
          fontFamily: FONT_SANS,
          fontWeight: 800,
          fontSize: 34,
          letterSpacing: 9,
          color: "rgba(255,214,208,0.86)",
        }}
      >
        <span style={{ width: 16, height: 16, borderRadius: 8, background: RED, boxShadow: "0 0 18px rgba(229,57,53,0.9)" }} />
        ANÁLISIS · SISTEMA OKO
      </div>

      {/* the 5 */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 248,
          textAlign: "center",
          opacity: fiveOp,
          transform: `translate(${fiveX}px, ${fiveY}px) scale(${fiveScale})`,
          transformOrigin: "50% 38%",
        }}
      >
        <div
          style={{
            fontFamily: FONT_ANTON,
            fontSize: 720,
            lineHeight: 0.9,
            color: "#ff3b30",
            textShadow: "0 0 80px rgba(229,57,53,0.6), 0 16px 0 rgba(0,0,0,0.35)",
          }}
        >
          5
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 985,
          textAlign: "center",
          opacity: labelOp,
          fontFamily: FONT_SANS,
          fontWeight: 800,
          fontSize: 50,
          letterSpacing: 12,
          color: "#ffd4cc",
          textShadow: "0 2px 14px rgba(0,0,0,0.8)",
        }}
      >
        MISILES DETECTADOS
      </div>

      {/* red strike across the 5 */}
      {strike > 0.001 && (
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: 648,
            width: 600 * strike,
            height: 14,
            marginLeft: -300 * strike,
            borderRadius: 7,
            background: "#fff1e8",
            opacity: (1 - smooth(ramp(lf, 150, 160))) * 0.95,
            transform: "rotate(-7deg)",
            boxShadow: "0 0 22px rgba(255,120,100,0.75)",
          }}
        />
      )}

      {/* CIENTOS */}
      {lf >= 139 && (
        <>
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: 676,
              textAlign: "center",
              opacity: cOp,
              transform: `translateX(${cX}px) scale(${cScale})`,
              transformOrigin: "50% 50%",
              whiteSpace: "nowrap",
            }}
          >
            <span
              style={{
                fontFamily: FONT_BLACK,
                fontSize: 196,
                lineHeight: 1,
                letterSpacing: -7,
                color: "#fff5ea",
                textShadow: "0 0 64px rgba(229,57,53,0.8), 0 0 18px rgba(255,110,90,0.55), 0 10px 0 rgba(0,0,0,0.35)",
              }}
            >
              CIENTOS
            </span>
          </div>
          <div
            style={{
              position: "absolute",
              left: "50%",
              top: 898,
              width: 790 * underline,
              height: 14,
              marginLeft: -395 * underline,
              borderRadius: 7,
              background: RED,
              boxShadow: "0 0 26px rgba(229,57,53,0.85)",
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: 944,
              textAlign: "center",
              opacity: label2Op,
              fontFamily: FONT_SANS,
              fontWeight: 800,
              fontSize: 46,
              letterSpacing: 9,
              color: "#ffc9c1",
              textShadow: "0 2px 14px rgba(0,0,0,0.85)",
            }}
          >
            EN UNA GUERRA NUCLEAR REAL
          </div>
        </>
      )}
    </AbsoluteFill>
  );
};

// --------------------------------------------------------------------------------------------- scene 8: final card
export const FinalCard: React.FC<{ frame: number }> = ({ frame }) => {
  if (frame < S8_CARD) return null;
  const cue = CAPTIONS.find((c) => c.card);
  if (!cue) return null;
  const pin = smooth(ramp(frame, S8_CARD, S8_CARD + 14));
  const cardOp = clamp01(ramp(frame, S8_CARD, S8_CARD + 8));
  const y = mix(80, 0, pin);
  const qOp = smooth(ramp(frame, cue.from - 2, cue.from + 9));
  const qY = mix(24, 0, smooth(ramp(frame, cue.from - 2, cue.from + 11)));
  const chipA = smooth(ramp(frame, cue.from + 14, cue.from + 28));
  const chipB = smooth(ramp(frame, cue.from + 20, cue.from + 34));

  const [line1, line2] = cue.lines;
  // "¿Habrías confiado en tu instinto" -> highlight the last word; "o en la máquina?" -> highlight the last word
  const cut1 = line1.lastIndexOf(" ");
  const cut2 = line2.lastIndexOf(" ");
  const w1a = line1.slice(0, cut1 + 1);
  const w1b = line1.slice(cut1 + 1);
  const w2a = line2.slice(0, cut2 + 1);
  const w2b = line2.slice(cut2 + 1);

  const chip = (label: string, color: string, bg: string, k: number) => (
    <div
      style={{
        opacity: k,
        transform: `translateY(${mix(16, 0, k)}px)`,
        display: "flex",
        alignItems: "center",
        gap: 12,
        padding: "7px 28px 8px",
        borderRadius: 999,
        border: `2px solid ${color}`,
        background: bg,
        fontFamily: FONT_SANS,
        fontWeight: 800,
        fontSize: 34,
        letterSpacing: 5,
        color,
      }}
    >
      <span style={{ width: 12, height: 12, borderRadius: 6, background: color, boxShadow: `0 0 12px ${color}` }} />
      {label}
    </div>
  );

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          left: "50%",
          bottom: 104,
          width: 952,
          boxSizing: "border-box",
          transform: `translateX(-50%) translateY(${y}px)`,
          opacity: cardOp,
          padding: "25px 44px 28px",
          borderRadius: 22,
          background: "linear-gradient(180deg, rgba(9,12,22,0.95) 0%, rgba(6,8,16,0.97) 100%)",
          border: "2px solid rgba(229,57,53,0.78)",
          boxShadow: "0 0 0 1px rgba(255,255,255,0.05) inset, 0 28px 90px rgba(0,0,0,0.7), 0 0 70px rgba(229,57,53,0.18)",
          textAlign: "center",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontFamily: FONT_SANS, fontWeight: 800, fontSize: 30, letterSpacing: 4.5 }}>
          <span style={{ display: "flex", alignItems: "center", gap: 13, color: "#ff9489" }}>
            <span style={{ width: 13, height: 13, background: RED, boxShadow: "0 0 14px rgba(229,57,53,0.9)" }} />
            STANISLAV PETROV · 26.09.1983
          </span>
          <span style={{ color: "#8fa3c0" }}>SERPUKHOV-15</span>
        </div>
        <div
          style={{
            marginTop: 12,
            fontFamily: FONT_ANTON,
            fontSize: 62,
            lineHeight: 1.02,
            letterSpacing: 2.2,
            color: "#fff6ea",
            textShadow: "0 4px 24px rgba(0,0,0,0.7)",
          }}
        >
          LA NOCHE QUE SALVÓ AL MUNDO
        </div>
        <div
          style={{
            height: 2,
            margin: "17px 0 0",
            background: "linear-gradient(90deg, rgba(229,57,53,0) 0%, rgba(229,57,53,0.9) 50%, rgba(229,57,53,0) 100%)",
          }}
        />
        <div style={{ marginTop: 15, opacity: qOp, transform: `translateY(${qY}px)` }}>
          <div style={{ fontFamily: FONT_ANTON, fontSize: 62, lineHeight: 1.08, letterSpacing: 0.6, color: "#fff6ea", whiteSpace: "nowrap" }}>
            <span>{w1a}</span>
            <span style={{ color: "#ffc46b", textShadow: "0 0 26px rgba(255,196,107,0.45)" }}>{w1b}</span>
          </div>
          <div style={{ fontFamily: FONT_ANTON, fontSize: 62, lineHeight: 1.08, letterSpacing: 0.6, color: "#fff6ea", whiteSpace: "nowrap" }}>
            <span>{w2a}</span>
            <span style={{ color: "#7cc0ff", textShadow: "0 0 26px rgba(124,192,255,0.5)" }}>{w2b}</span>
          </div>
        </div>
        <div style={{ marginTop: 20, display: "flex", justifyContent: "center", gap: 24 }}>
          {chip("INSTINTO", "#ffc46b", "rgba(255,196,107,0.10)", chipA)}
          {chip("MÁQUINA", "#7cc0ff", "rgba(124,192,255,0.10)", chipB)}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// --------------------------------------------------------------------------------------------- overlay stack
export const PetrovOverlays: React.FC<{ frame: number }> = ({ frame }) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <TimelineLabel frame={frame} />
    <FiveVsHundreds frame={frame} />
    {/* soft cinema vignette under the text so subtitles and labels stay at full contrast */}
    <AbsoluteFill
      style={{
        background: "radial-gradient(ellipse 78% 70% at 50% 46%, rgba(0,0,0,0) 58%, rgba(0,0,0,0.34) 100%)",
      }}
    />
    <Subtitles frame={frame} />
    <FinalCard frame={frame} />
  </AbsoluteFill>
);
