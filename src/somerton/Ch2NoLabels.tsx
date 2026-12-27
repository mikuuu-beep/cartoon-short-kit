// Chapter 2 — "Un hombre sin etiquetas" (0:49–2:50). Thirteen shots on four sets:
//   evidence table (wide / lateral truck / close / empty), autopsy sheet, toxicology sheet, Adelaide station
//   with the unclaimed suitcase, open suitcase + orange waxed thread (detail / zoom), the T. KEANE tie,
//   national records search, investigator close-up.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import { ChapterFrame, FadeTag, GRADE_NOIR, SomertonCanvas, SomertonPost, Tag, TypeRow } from "./stage";
import { CHAPTER_BY_ID, evalCamMove, progress, smoothRamp, spanWindow, type CamMove, type Chapter } from "./story";
import { COLORS, FONT_BLACK, FONT_NARROW, FONT_TITLE, TYPEWRITER } from "./theme";
import { useSomertonFonts } from "./fonts";
import { CH2_OFFSETS, applyCh2State, buildCh2World, type Ch2Shot } from "./worldCh2";
import { disposeObject } from "./kit";

const CH = CHAPTER_BY_ID.ch2;

function windows(ch: Chapter) {
  return {
    tableWide: spanWindow(ch, "seg_07"),
    tableTruck: spanWindow(ch, "seg_08"),
    tableDetail: spanWindow(ch, "seg_09"),
    report: spanWindow(ch, "seg_10"),
    tableEmpty: spanWindow(ch, "seg_11"),
    autopsy: spanWindow(ch, "seg_12"),
    tox: spanWindow(ch, "seg_13"),
    station: spanWindow(ch, "seg_14"),
    caseDetail: spanWindow(ch, "seg_15"),
    caseZoom: spanWindow(ch, "seg_16"),
    tie: spanWindow(ch, "seg_17"),
    records: spanWindow(ch, "seg_18"),
    investigator: spanWindow(ch, "seg_19"),
  } satisfies Record<Ch2Shot, ReturnType<typeof spanWindow>>;
}
type Wins = ReturnType<typeof windows>;
const ORDER: Ch2Shot[] = ["tableWide", "tableTruck", "tableDetail", "report", "tableEmpty", "autopsy", "tox", "station", "caseDetail", "caseZoom", "tie", "records", "investigator"];

const MOVES: Record<Ch2Shot, CamMove> = {
  tableWide: { from: [3.7, 3.0, 6.3], to: [2.1, 2.0, 4.4], lookFrom: [0.0, 1.3, -0.35], lookTo: [-0.1, 1.1, -0.2], fovFrom: 36, fovTo: 34 },
  tableTruck: { from: [-2.45, 1.9, 2.3], to: [1.3, 1.74, 2.15], lookFrom: [-2.0, 1.02, 0.05], lookTo: [0.82, 1.03, 0.1], fovFrom: 34, fovTo: 33, ease: 0 },
  tableDetail: { from: [1.55, 1.48, 1.75], to: [0.7, 1.3, 1.4], lookFrom: [0.58, 1.03, 0.14], lookTo: [0.42, 1.03, 0.12], fovFrom: 33, fovTo: 31 },
  report: { from: [0.15, 2.85, 2.35], to: [-0.05, 2.2, 1.8], lookFrom: [-0.22, 1.0, 0.2], lookTo: [-0.34, 1.0, 0.18], fovFrom: 35, fovTo: 32 },
  tableEmpty: { from: [-0.2, 2.45, 4.7], to: [-0.7, 2.12, 5.2], lookFrom: [0.1, 1.12, -0.25], lookTo: [0.05, 1.1, -0.25], fovFrom: 35, fovTo: 35 },
  autopsy: { from: [0.14, 2.42, 1.85], to: [-0.08, 1.9, 1.42], lookFrom: [-0.28, 1.0, 0.16], lookTo: [-0.4, 1.0, 0.16], fovFrom: 34, fovTo: 31 },
  tox: { from: [1.92, 2.55, 2.05], to: [1.72, 1.95, 1.5], lookFrom: [1.5, 1.0, 0.2], lookTo: [1.42, 1.0, 0.2], fovFrom: 34, fovTo: 31 },
  station: { from: [-1.05, 2.35, 6.6], to: [-0.45, 1.62, 4.2], lookFrom: [-0.35, 1.55, -3.4], lookTo: [-0.42, 1.22, -2.8], fovFrom: 37, fovTo: 34 },
  caseDetail: { from: [0.05, 2.5, 2.8], to: [-0.07, 1.98, 2.08], lookFrom: [-0.3, 1.1, 0.16], lookTo: [-0.22, 1.1, 0.16], fovFrom: 36, fovTo: 33 },
  caseZoom: { from: [0.62, 1.75, 1.8], to: [0.25, 1.44, 1.3], lookFrom: [0.08, 1.16, 0.2], lookTo: [0.06, 1.17, 0.2], fovFrom: 33, fovTo: 29 },
  tie: { from: [-1.9, 2.8, 3.3], to: [-0.75, 1.72, 1.85], lookFrom: [0.1, 1.0, 0.28], lookTo: [0.5, 1.0, 0.34], fovFrom: 35, fovTo: 31 },
  records: { from: [1.0, 2.0, 2.3], to: [0.62, 1.68, 1.8], lookFrom: [0.74, 1.0, 0.38], lookTo: [0.7, 1.0, 0.38], fovFrom: 33, fovTo: 31 },
  investigator: { from: [0.64, 1.64, 1.36], to: [0.42, 1.52, 0.68], lookFrom: [0.2, 1.42, -1.85], lookTo: [0.2, 1.39, -1.85], fovFrom: 34, fovTo: 31 },
};
const OFFSET_X: Record<Ch2Shot, number> = {
  tableWide: 0, tableTruck: 0, tableDetail: 0, report: 0, tableEmpty: 0, autopsy: 0, tox: 0, investigator: 0,
  station: CH2_OFFSETS.station, caseDetail: CH2_OFFSETS.suitcase, caseZoom: CH2_OFFSETS.suitcase, tie: CH2_OFFSETS.tie, records: CH2_OFFSETS.tie,
};

const Inner: React.FC<{ shot: Ch2Shot }> = ({ shot }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const world = useMemo(() => buildCh2World(), []);
  const wins = useMemo(() => windows(CH), []);
  const fogs = useMemo(
    () => ({
      table: new THREE.FogExp2("#060b14", 0.03),
      station: new THREE.FogExp2("#0c1a2c", 0.036),
      room: new THREE.FogExp2("#05080e", 0.045),
    }),
    []
  );
  useEffect(() => () => disposeObject(world.root), [world]);

  const win = wins[shot];
  const u = progress(f, win.from, win.to);
  const c = evalCamMove(MOVES[shot], u);
  const ox = OFFSET_X[shot];
  cam.position.set(c.pos[0] + ox, c.pos[1], c.pos[2]);
  cam.lookAt(c.look[0] + ox, c.look[1], c.look[2]);
  cam.fov = c.fov;
  cam.updateProjectionMatrix();

  const isStation = shot === "station";
  const isRoom = shot === "tie" || shot === "records" || shot === "caseDetail" || shot === "caseZoom";
  scene.fog = isStation ? fogs.station : isRoom ? fogs.room : fogs.table;
  scene.background = new THREE.Color(isStation ? "#060d18" : "#04070d");
  applyCh2State(world, shot, f / 30);

  return (
    <>
      <primitive object={world.root} dispose={null} />
      <SomertonPost grade={GRADE_NOIR} seed={f} grain={0.02} />
    </>
  );
};

// ------------------------------------------------------------------------------------------------ overlay cards
const Card: React.FC<{ style?: React.CSSProperties; accent?: string; children: React.ReactNode }> = ({ style, accent = COLORS.amber, children }) => (
  <div style={{ padding: "22px 30px 24px", background: "linear-gradient(180deg, rgba(6,10,17,0.87) 0%, rgba(4,7,12,0.93) 100%)", border: "1px solid rgba(233,224,204,0.18)", borderLeft: `5px solid ${accent}`, boxShadow: "0 22px 64px rgba(0,0,0,0.55)", ...style }}>{children}</div>
);

const Kicker: React.FC<{ children: React.ReactNode; color?: string; size?: number }> = ({ children, color = COLORS.amber, size = 21 }) => (
  <div style={{ ...TYPEWRITER, fontSize: size, letterSpacing: 3.2, color, marginBottom: 8 }}>{children}</div>
);

const Headline: React.FC<{ children: React.ReactNode; size?: number; color?: string }> = ({ children, size = 54, color = COLORS.ivory }) => (
  <div style={{ fontFamily: FONT_TITLE, fontWeight: 800, fontSize: size, lineHeight: 1.02, letterSpacing: 2, color, textShadow: "0 3px 14px rgba(0,0,0,0.8)" }}>{children}</div>
);

const Sub: React.FC<{ children: React.ReactNode; size?: number; color?: string }> = ({ children, size = 26, color = "rgba(244,238,226,0.78)" }) => (
  <div style={{ fontFamily: FONT_NARROW, fontWeight: 700, fontSize: size, letterSpacing: 1.2, color, marginTop: 10, lineHeight: 1.25 }}>{children}</div>
);

const Ch2Overlays: React.FC<{ wins: Wins }> = ({ wins }) => {
  const f = useCurrentFrame();
  const w = wins;
  return (
    <>
      {/* seg_07 — evidence table establishing */}
      <FadeTag frame={f} from={w.tableWide.from + 12} to={w.tableWide.to - 4} style={{ position: "absolute", left: 74, top: 176 }}>
        <Tag kicker="MESA DE EVIDENCIAS · 1948" text="EVIDENCIAS PERSONALES" size={36} />
      </FadeTag>

      {/* seg_08 — lateral truck over the objects */}
      <FadeTag frame={f} from={w.tableTruck.from + 10} to={w.tableTruck.to - 6} style={{ position: "absolute", left: 74, top: 176 }}>
        <Tag kicker="SIN PROCEDENCIA CONOCIDA" text="OBJETOS SIN PROCEDENCIA" size={36} />
      </FadeTag>
      <FadeTag frame={f} from={w.tableTruck.from + 30} to={w.tableTruck.to - 8} style={{ position: "absolute", right: 74, top: 196, textAlign: "right" }}>
        <div style={{ ...TYPEWRITER, fontSize: 22, letterSpacing: 2.4, color: "rgba(244,238,226,0.88)", lineHeight: 1.8, textShadow: "0 2px 8px rgba(0,0,0,0.95)" }}>
          <div>01 · BILLETE DE TREN — SIN USAR</div>
          <div>02 · BOLETO DE AUTOBÚS</div>
          <div>03 · PEINE DE ALUMINIO — EE. UU.</div>
          <div>04 · CHICLES &nbsp;·&nbsp; 05 · FÓSFOROS</div>
          <div style={{ color: COLORS.amberHot }}>06 · CIGARRILLOS — TABACO DE OTRA MARCA</div>
        </div>
      </FadeTag>

      {/* seg_09 — close-up, nothing to identify him */}
      <FadeTag frame={f} from={w.tableDetail.from + 4} to={w.tableDetail.to - 2} style={{ position: "absolute", left: 74, top: 176 }}>
        <Headline size={46}>NADA QUE DIGA DE DÓNDE VINO</Headline>
      </FadeTag>

      {/* seg_10 — autopsy / anthropometric report */}
      <FadeTag frame={f} from={w.report.from + 12} to={w.report.to - 10} style={{ position: "absolute", left: 1150, top: 214, width: 690 }}>
        <Card>
          <Kicker>PERITAJE FORENSE · 1948</Kicker>
          <Headline size={62}>40–45 AÑOS</Headline>
          <div style={{ fontFamily: FONT_NARROW, fontWeight: 700, fontSize: 32, letterSpacing: 2, color: COLORS.amberHot, marginTop: 2 }}>COMPLEXIÓN ATLÉTICA</div>
          <div style={{ height: 2, background: "linear-gradient(90deg, rgba(255,180,92,0.7), rgba(255,180,92,0))", margin: "16px 0 14px" }} />
          <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
            <TypeRow k="MANOS" v="no curtidas: no parece obrero" size={23} />
            <TypeRow k="PANTORRILLAS" v="«como de bailarín»" size={23} />
            <TypeRow k="FOTOS" v="repartidas por los periódicos" size={23} />
            <TypeRow k="HUELLAS" v="enviadas a los archivos" size={23} />
          </div>
        </Card>
      </FadeTag>

      {/* seg_11 — nobody claims him */}
      <FadeTag frame={f} from={w.tableEmpty.from + 8} to={w.tableEmpty.to - 4} style={{ position: "absolute", left: 74, top: 176 }}>
        <Tag kicker="SIN RECLAMACIONES" text="NADIE LO RECLAMA" size={36} />
        <div style={{ fontFamily: FONT_NARROW, fontWeight: 700, fontSize: 27, color: "rgba(244,238,226,0.8)", marginTop: 12, marginLeft: 6 }}>Nadie lo conoce.</div>
      </FadeTag>

      {/* seg_12 — autopsy */}
      <FadeTag frame={f} from={w.autopsy.from + 12} to={w.autopsy.to - 8} style={{ position: "absolute", left: 1150, top: 214, width: 690 }}>
        <Card accent={COLORS.redHi}>
          <Kicker color={COLORS.redHi}>PASO 1 · AUTOPSIA · 1948</Kicker>
          <Headline size={58}>EL CUERPO INQUIETA</Headline>
          <div style={{ height: 2, background: "linear-gradient(90deg, rgba(210,58,46,0.8), rgba(210,58,46,0))", margin: "16px 0 14px" }} />
          <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
            <TypeRow k="ÓRGANOS" v="congestionados" size={23} />
            <TypeRow k="ESTÓMAGO" v="presencia de sangre" size={23} />
            <TypeRow k="PATÓLOGO" v="no fue una muerte natural" size={23} />
            <TypeRow k="INTUICIÓN" v="veneno" vColor={COLORS.amberHot} size={23} />
          </div>
        </Card>
      </FadeTag>

      {/* seg_13 — toxicology negative */}
      <FadeTag frame={f} from={w.tox.from + 8} to={w.tox.to - 6} style={{ position: "absolute", left: 1100, top: 220, width: 740 }}>
        <Card accent="#3c8a55">
          <Kicker color="#7fc895">PASO 2 · TOXICOLOGÍA</Kicker>
          <Headline size={78} color={COLORS.ivory}>NEGATIVO</Headline>
          <div style={{ marginTop: 12, padding: "8px 14px", display: "inline-block", border: "3px solid #3c8a55", color: "#8fd6a3", ...TYPEWRITER, fontSize: 30, letterSpacing: 4, transform: "rotate(-2deg)" }}>SIN RESULTADOS</div>
          <Sub size={27}>Los análisis no encuentran absolutamente nada.</Sub>
        </Card>
      </FadeTag>

      {/* seg_14 — Adelaide station */}
      <FadeTag frame={f} from={w.station.from + 18} to={w.station.to - 8} style={{ position: "absolute", left: 74, top: 176 }}>
        <Tag kicker="6 SEMANAS DESPUÉS · 1949" text="ESTACIÓN DE ADELAIDA" size={38} />
        <div style={{ fontFamily: FONT_NARROW, fontWeight: 700, fontSize: 28, color: "rgba(244,238,226,0.86)", marginTop: 12, marginLeft: 6, textShadow: "0 2px 10px rgba(0,0,0,0.95)" }}>Una maleta que nadie fue a retirar · dejada el día anterior a la muerte</div>
      </FadeTag>

      {/* seg_15 — suitcase contents */}
      <FadeTag frame={f} from={w.caseDetail.from + 10} to={w.caseDetail.to - 8} style={{ position: "absolute", left: 74, top: 176, width: 640 }}>
        <Card>
          <Kicker>MALETA · CONTENIDO</Kicker>
          <Headline size={44} color={COLORS.amberHot}>HILO NARANJA ENCERADO</Headline>
          <div style={{ height: 2, background: "linear-gradient(90deg, rgba(255,180,92,0.7), rgba(255,180,92,0))", margin: "14px 0 12px" }} />
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <TypeRow k="ROPA" v="sin etiquetas" size={21} />
            <TypeRow k="OTROS" v="pantuflas · tijeras" size={21} />
            <TypeRow k="HILO" v="encerado · raro en Australia" size={21} />
            <TypeRow k="IGUAL A" v="el bolsillo remendado del muerto" vColor={COLORS.amberHot} size={21} />
          </div>
        </Card>
      </FadeTag>

      {/* seg_16 — "Es su maleta" */}
      {f >= w.caseZoom.from + 2 && f < w.caseZoom.to - 1 ? (
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 372,
            width: 1080,
            padding: "30px 0 36px 96px",
            background: "linear-gradient(90deg, rgba(4,6,11,0.9) 0%, rgba(4,6,11,0.72) 58%, rgba(4,6,11,0) 100%)",
            opacity: Math.min(1, (f - w.caseZoom.from - 2) / 8) * Math.min(1, (w.caseZoom.to - 1 - f) / 8),
          }}
        >
          <div style={{ ...TYPEWRITER, fontSize: 26, letterSpacing: 6, color: COLORS.amber, marginBottom: 14 }}>EL HILO LO DELATA</div>
          <div style={{ fontFamily: FONT_BLACK, fontSize: 124, lineHeight: 0.98, color: COLORS.ivory, textShadow: "0 8px 40px rgba(0,0,0,0.92), 0 0 70px rgba(255,170,80,0.22)" }}>ES SU MALETA</div>
          <div style={{ width: 260, height: 4, background: COLORS.redHi, marginTop: 22 }} />
        </div>
      ) : null}

      {/* seg_17 — the T. KEANE tie */}
      <FadeTag frame={f} from={w.tie.from + 8} to={w.tie.to - 6} style={{ position: "absolute", left: 74, top: 176 }}>
        <Tag kicker="NOMBRES EN LA ROPA" text="T. KEANE · KEANE · KEAN" size={38} />
        <div style={{ fontFamily: FONT_NARROW, fontWeight: 700, fontSize: 27, color: "rgba(244,238,226,0.84)", marginTop: 12, marginLeft: 6, textShadow: "0 2px 10px rgba(0,0,0,0.95)" }}>Quien borró su identidad cometió un error.</div>
      </FadeTag>

      {/* seg_18 — national records search */}
      <FadeTag frame={f} from={w.records.from + 10} to={w.records.to - 8} style={{ position: "absolute", left: 1110, top: 214, width: 730 }}>
        <Card accent={COLORS.redHi}>
          <Kicker color={COLORS.redHi}>BÚSQUEDA NACIONAL</Kicker>
          <Headline size={58}>SIN RESULTADOS</Headline>
          <div style={{ height: 2, background: "linear-gradient(90deg, rgba(210,58,46,0.8), rgba(210,58,46,0))", margin: "16px 0 14px" }} />
          <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
            <TypeRow k="REGISTROS" v="viajeros con ese nombre en todo el país" size={22} />
            <TypeRow k="DESAPARICIONES" v="ningún T. Keane perdido" size={22} />
            <TypeRow k="VARIANTES" v="Keane · Kean — sin coincidencias" size={22} />
          </div>
        </Card>
      </FadeTag>

      {/* seg_19 — investigator close-up, hold on "Guarden ese apellido" */}
      <FadeTag frame={f} from={w.investigator.from + 6} to={w.investigator.to - 2} fade={16} style={{ position: "absolute", left: 74, top: 176 }}>
        <div style={{ ...TYPEWRITER, fontSize: 24, letterSpacing: 4, color: COLORS.amber, textShadow: "0 2px 10px rgba(0,0,0,0.95)" }}>ANÓTALO</div>
        <div style={{ fontFamily: FONT_TITLE, fontWeight: 800, fontSize: 58, letterSpacing: 3, color: COLORS.ivory, textShadow: "0 3px 16px rgba(0,0,0,0.95)", marginTop: 4 }}>GUARDEN ESE APELLIDO</div>
      </FadeTag>
    </>
  );
};

export const Ch2NoLabels: React.FC = () => {
  const ready = useSomertonFonts();
  const f = useCurrentFrame();
  const wins = useMemo(() => windows(CH), []);
  let shot: Ch2Shot = "tableWide";
  for (const k of ORDER) if (f >= wins[k].from) shot = k;
  const headerO = 1 - smoothRamp(f, CH.durationInFrames - 40, CH.durationInFrames - 14);
  return (
    <ChapterFrame chapter={CH} ready={ready} headerOpacity={headerO} fadeInFrames={14} fadeOutFrames={22}>
      {ready ? (
        <SomertonCanvas fov={35} far={260}>
          <Inner shot={shot} />
        </SomertonCanvas>
      ) : null}
      <Ch2Overlays wins={wins} />
    </ChapterFrame>
  );
};
