// Shared stage for the six Somerton chapters: lightweight post chain (neutral tone map + noir grade + light grain),
// 16:9 ThreeCanvas wrapper, audio placement per segment, chapter chrome (header, subtitles), fades and mid-roll cards.
import React, { useEffect, useMemo } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { EffectComposer } from "@react-three/postprocessing";
import { ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { GradeEffect, type GradeParams } from "../videos/bridge/grade";
import { GrainEffect } from "../videos/bridge/lensblur";
import {
  AMBIENCE_FILE,
  AUDIO_AVAILABLE,
  HEIGHT,
  WIDTH,
  type Chapter,
  clamp01,
  mmss,
  mix,
  smoothRamp,
  subtitleAt,
  TOTAL_SEC,
} from "./story";
import { COLORS, FONT_NARROW, FONT_TITLE, FONT_UI, TYPEWRITER } from "./theme";

// Noir grade: crushed blue-black shadows, slightly desaturated mids, warm highlights, generous vignette.
export const GRADE_NOIR: GradeParams = {
  ky: [0, 0.07, 0.21, 0.49, 0.77, 0.925, 1],
  sat: [0.82, 0.94, 1.04],
  tintS: [0.02, -0.004],
  tintM: [0.002, 0.0],
  tintH: [-0.012, 0.014],
  vig: [0.44, 0.34],
};

export const GRADE_NOIR_FLAT: GradeParams = {
  ky: [0.02, 0.1, 0.27, 0.52, 0.77, 0.92, 1],
  sat: [1.0, 1.02, 1.04],
  tintS: [0.008, 0.0],
  tintM: [0.0, 0.0],
  tintH: [-0.006, 0.006],
  vig: [0.26, 0.42],
};

/** Single lightweight composer: Neutral tone mapping -> Noir grade -> film grain. No DOF, no ink, no bloom. */
export const SomertonPost: React.FC<{ grade: GradeParams; seed: number; grain?: number; amount?: number }> = ({ grade, seed, grain = 0.018, amount = 1 }) => {
  const fx = useMemo(
    () => ({
      tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
      grade: new GradeEffect(GRADE_NOIR, 1),
      grain: new GrainEffect({ amount: grain, cellPx: 1.35 }),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  useEffect(() => {
    fx.grade.set(grade);
    fx.grade.amount = amount;
    fx.grain.amount = grain;
    fx.grain.seed = seed;
  }, [fx, grade, amount, grain, seed]);
  return (
    <EffectComposer multisampling={2}>
      <primitive object={fx.tone} dispose={null} />
      <primitive object={fx.grade} dispose={null} />
      <primitive object={fx.grain} dispose={null} />
    </EffectComposer>
  );
};

/** 1920x1080 ThreeCanvas with GPU-friendly GL options (no shadow maps, no stencil, no MSAA in the default framebuffer). */
export const SomertonCanvas: React.FC<{ children: React.ReactNode; fov?: number; far?: number }> = ({ children, fov = 36, far = 320 }) => (
  <ThreeCanvas
    width={WIDTH}
    height={HEIGHT}
    shadows={false}
    dpr={1}
    gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
    camera={{ fov, near: 0.05, far }}
  >
    {children}
  </ThreeCanvas>
);

/** Plays each segment's MP3 at its exact voiceStartFrame (chapter-relative). Silent no-op in estimate mode. */
export const ChapterAudio: React.FC<{ chapter: Chapter }> = ({ chapter }) => {
  if (!AUDIO_AVAILABLE) return null;
  return (
    <>
      {chapter.segments.map((seg) => {
        if (!seg.audioFile) return null;
        const from = seg.voiceStartFrame - chapter.startFrame;
        return (
          <Sequence key={seg.id} from={from} durationInFrames={Math.max(1, seg.audioFrames)} name={`VO ${seg.id}`}>
            <Audio src={staticFile(seg.audioFile)} />
          </Sequence>
        );
      })}
      {AMBIENCE_FILE ? (
        <Sequence from={0} durationInFrames={chapter.durationInFrames} name="ambience">
          <Audio src={staticFile(AMBIENCE_FILE)} loop volume={0.06} />
        </Sequence>
      ) : null}
    </>
  );
};

// ------------------------------------------------------------------------------------------------ top chrome
export const ChapterHeader: React.FC<{ chapter: Chapter; opacity?: number }> = ({ chapter, opacity = 1 }) => {
  const frame = useCurrentFrame();
  const o = opacity * smoothRamp(frame, 8, 26);
  if (o <= 0.001) return null;
  return (
    <div style={{ position: "absolute", left: 68, top: 52, right: 68, display: "flex", justifyContent: "space-between", alignItems: "flex-start", opacity: o, pointerEvents: "none" }}>
      <div style={{ display: "flex", alignItems: "stretch", gap: 16 }}>
        <div style={{ width: 6, background: COLORS.redHi, boxShadow: `0 0 16px ${COLORS.redHi}` }} />
        <div>
          <div style={{ ...TYPEWRITER, fontSize: 22, letterSpacing: 3.2, color: COLORS.amber, textShadow: "0 2px 8px rgba(0,0,0,0.9)" }}>
            EXPEDIENTE {String(chapter.number).padStart(2, "0")} / 06 · SOMERTON
          </div>
          <div style={{ fontFamily: FONT_TITLE, fontWeight: 800, fontSize: 40, lineHeight: 1.02, letterSpacing: 2.2, color: COLORS.ivory, textShadow: "0 3px 14px rgba(0,0,0,0.95)", marginTop: 4 }}>
            {chapter.label}
          </div>
        </div>
      </div>
      <div style={{ textAlign: "right", ...TYPEWRITER, fontSize: 21, letterSpacing: 2.4, color: "rgba(244,238,226,0.78)", textShadow: "0 2px 8px rgba(0,0,0,0.9)" }}>
        <div>TAMÁM SHUD · 1948—2022</div>
        <div style={{ color: "rgba(244,238,226,0.5)", marginTop: 6, fontSize: 18 }}>ARCHIVO FORENSE · {mmss((chapter.startFrame + frame) / 30)} / {mmss(TOTAL_SEC)}</div>
      </div>
    </div>
  );
};

// ------------------------------------------------------------------------------------------------ subtitles
export const Subtitles: React.FC<{ chapter: Chapter; hidden?: boolean; skip?: string[] }> = ({ chapter, hidden, skip }) => {
  const frame = useCurrentFrame();
  const cue = subtitleAt(chapter, frame);
  if (!cue || hidden) return null;
  if (skip && skip.includes(cue.segId)) return null;
  const localFrom = cue.from - chapter.startFrame;
  const localTo = cue.to - chapter.startFrame;
  const o = Math.min(clamp01((frame - localFrom + 1) / 4), clamp01((localTo - frame) / 4));
  if (o <= 0.001) return null;
  const len = cue.text.length;
  const fontSize = len > 104 ? 34 : len > 82 ? 37 : 40;
  const wrapped = wrapSubtitle(cue.text);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 40, display: "flex", justifyContent: "center", opacity: o, pointerEvents: "none" }}>
      <div
        style={{
          maxWidth: 1520,
          padding: "12px 40px 15px",
          background: "linear-gradient(180deg, rgba(5,8,14,0.84) 0%, rgba(4,6,11,0.9) 100%)",
          border: "1px solid rgba(233,224,204,0.16)",
          borderTop: `3px solid rgba(210,58,46,0.85)`,
          borderRadius: 5,
          boxShadow: "0 14px 46px rgba(0,0,0,0.55)",
          textAlign: "center",
          color: COLORS.ivory,
          fontFamily: FONT_UI,
          fontWeight: 700,
          fontSize,
          lineHeight: 1.26,
          textShadow: "0 2px 8px rgba(0,0,0,0.9)",
        }}
      >
        {wrapped.map((l, i) => (
          <div key={i} style={{ whiteSpace: "nowrap" }}>
            {l}
          </div>
        ))}
      </div>
    </div>
  );
};

/** Greedy wrap tuned for 1920px (about 68-74 chars per line at 38-40px Arimo Bold). */
function wrapSubtitle(text: string, maxChars = 70): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if (cur && (cur + " " + w).length > maxChars) {
      lines.push(cur);
      cur = w;
    } else {
      cur = cur ? cur + " " + w : w;
    }
  }
  if (cur) lines.push(cur);
  // balance a 2-line caption so the second line is not a lone word
  if (lines.length === 2 && lines[1].length < 16 && lines[0].length > 36) {
    const a = lines[0].split(" ");
    const moved = a.pop()!;
    lines[0] = a.join(" ");
    lines[1] = moved + " " + lines[1];
  }
  return lines;
}

// ------------------------------------------------------------------------------------------------ frame
export type ChapterFrameProps = {
  chapter: Chapter;
  ready: boolean;
  children?: React.ReactNode; // DOM overlays specific to the chapter
  header?: boolean;
  headerOpacity?: number;
  hideSubtitles?: boolean;
  /** Segments whose captions are replaced by a bespoke chapter overlay (e.g. seg_05 «Se acabó»). */
  skipSubtitleSegments?: string[];
  midroll?: string | null;
  fadeInFrames?: number;
  fadeOutFrames?: number;
  holdBlackFrames?: number;
  background?: string;
};

/**
 * Common chapter chrome: canvas + overlay children + header + subtitles + fades to black.
 * Mid-roll chapters fade out over ~1.2 s and show a minimal "PAUSA · MID-ROLL #n" card on black.
 */
export const ChapterFrame: React.FC<ChapterFrameProps> = ({
  chapter,
  ready,
  children,
  header = true,
  headerOpacity = 1,
  hideSubtitles = false,
  skipSubtitleSegments,
  midroll = null,
  fadeInFrames = 15,
  fadeOutFrames = 22,
  holdBlackFrames = 1,
  background = COLORS.black,
}) => {
  const frame = useCurrentFrame();
  const L = chapter.durationInFrames;
  const fadeIn = 1 - smoothRamp(frame, 0, fadeInFrames);
  // Fade to pure black ends `holdBlackFrames` before the last frame, so mid-roll chapters can show a held pause card.
  const fadeEnd = L - holdBlackFrames;
  const fadeOut = smoothRamp(frame, fadeEnd - fadeOutFrames, fadeEnd);
  const black = Math.max(fadeIn, fadeOut);
  const midrollO = midroll ? smoothRamp(black, 0.8, 0.985) : 0;
  return (
    <AbsoluteFill style={{ background, overflow: "hidden" }}>
      {ready ? (
        <AbsoluteFill>
          <ChapterAudio chapter={chapter} />
          {children}
        </AbsoluteFill>
      ) : null}
      {/* soft bottom + top gradients so chrome and subtitles sit on clean contrast */}
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          background:
            "linear-gradient(180deg, rgba(3,6,11,0.5) 0%, rgba(3,6,11,0) 15%, rgba(3,6,11,0) 74%, rgba(3,6,11,0.55) 100%)",
        }}
      />
      {header ? <ChapterHeader chapter={chapter} opacity={headerOpacity} /> : null}
      <Subtitles chapter={chapter} hidden={hideSubtitles} skip={skipSubtitleSegments} />
      {/* fade to black + mid-roll pause card */}
      {black > 0.001 ? <AbsoluteFill style={{ background: "#000000", opacity: clamp01(black * 1.06), pointerEvents: "none" }} /> : null}
      {midroll && midrollO > 0.001 ? (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: midrollO, pointerEvents: "none" }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
            <div style={{ width: 74, height: 4, background: COLORS.redHi }} />
            <div style={{ ...TYPEWRITER, fontSize: 26, letterSpacing: 8, color: COLORS.amber }}>PAUSA</div>
            <div style={{ fontFamily: FONT_TITLE, fontWeight: 800, fontSize: 58, letterSpacing: 4, color: COLORS.ivory }}>{midroll.toUpperCase()}</div>
            <div style={{ ...TYPEWRITER, fontSize: 20, letterSpacing: 4, color: "rgba(244,238,226,0.55)" }}>TAMÁM SHUD · DOCUMENTAL</div>
            <div style={{ width: 74, height: 4, background: COLORS.redHi }} />
          </div>
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------------------------------------ small DOM helpers
/** Typewriter tag that fades/slides in over [from, from+fadeIn] and out before `to`. */
export const FadeTag: React.FC<{ frame: number; from: number; to: number; children: React.ReactNode; style?: React.CSSProperties; fade?: number; slide?: number }> = ({ frame, from, to, children, style, fade = 12, slide = 14 }) => {
  if (frame < from || frame >= to) return null;
  const k = Math.min(smoothRamp(frame, from, from + fade), 1 - smoothRamp(frame, to - fade, to));
  if (k <= 0.001) return null;
  return <div style={{ opacity: k, transform: `translateY(${mix(slide, 0, k)}px)`, ...style }}>{children}</div>;
};

/** Small typed label used on evidence cards: amber kicker + ivory text. */
export const Tag: React.FC<{ kicker?: string; text: string; color?: string; kickerColor?: string; size?: number }> = ({ kicker, text, color = COLORS.ivory, kickerColor = COLORS.amber, size = 30 }) => (
  <div style={{ display: "inline-flex", flexDirection: "column", gap: 4, padding: "10px 18px 12px", background: "rgba(4,7,12,0.78)", border: `1px solid rgba(233,224,204,0.2)`, borderLeft: `4px solid ${kickerColor}` }}>
    {kicker ? <div style={{ ...TYPEWRITER, fontSize: Math.round(size * 0.56), letterSpacing: 3, color: kickerColor }}>{kicker}</div> : null}
    <div style={{ fontFamily: FONT_NARROW, fontWeight: 700, fontSize: size, letterSpacing: 1.4, color, lineHeight: 1.1 }}>{text}</div>
  </div>
);

/** "REPRODUCCIÓN" style archival marker in a corner. */
export const ArchiveMark: React.FC<{ text: string; opacity?: number; style?: React.CSSProperties }> = ({ text, opacity = 1, style }) => (
  <div style={{ ...TYPEWRITER, fontSize: 20, letterSpacing: 3, color: "rgba(244,238,226,0.62)", opacity, ...style }}>{text}</div>
);

/** Inline typewriter key/value row for cards and dossiers. */
export const TypeRow: React.FC<{ k: string; v: string; color?: string; vColor?: string; size?: number }> = ({ k, v, color = "rgba(244,238,226,0.55)", vColor = COLORS.ivory, size = 24 }) => (
  <div style={{ display: "flex", gap: 14, alignItems: "baseline", ...TYPEWRITER, fontSize: size, letterSpacing: 1.6 }}>
    <span style={{ color, minWidth: 132 }}>{k}</span>
    <span style={{ color: vColor }}>{v}</span>
  </div>
);

export const clamp = clamp01;
