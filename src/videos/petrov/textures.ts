// Procedural canvas textures for the Petrov micro-documentary: the retro early-warning radar, the ground-radar
// monitor, the countdown panel, stencil signage and Petrov's hand close-up. Everything is drawn at design
// resolution once per frame into cached canvases (no per-frame allocations of textures).

export const RED = "#E53935";
export const RED_HOT = "#ff5a4e";
export const BLUE = "#4aa3ff";
export const GREEN = "#43d17a";

const INK = "#1e1622";

export type RadarState = {
  /** sweep angle in radians */
  sweep: number;
  /** seconds (for pulses) */
  time: number;
  /** progress 0..1 of each of the 5 incoming arcs */
  arcs: number[];
  /** number shown in the LANZAMIENTO counter */
  counter: number;
  /** 0..1 overall alert intensity (red border / Moscow reticle) */
  alert: number;
  /** 0..1 blink phase for the counter lamp */
  blink: number;
};

// Portrait-safe layout: only the central ~760 px of the 1024-wide canvas stay inside the 9:16 frame
// (x 128..896), so the disc, the arcs and the LANZAMIENTO strip all live inside that column.
const RADAR_CY = 528;
const RADAR_P0: Array<[number, number]> = [
  [156, 678], [172, 646], [188, 614], [204, 582], [220, 550],
];
const RADAR_E: Array<[number, number]> = [
  [494, 518], [503, 524], [512, 530], [521, 536], [530, 542],
];
const RADAR_C: Array<[number, number]> = RADAR_P0.map((p, i) => {
  const e = RADAR_E[i];
  return [(p[0] + e[0]) / 2 - 58 + i * 10, Math.min(p[1], e[1]) - 200 - i * 5];
});

function qbez(p0: [number, number], c: [number, number], p1: [number, number], t: number): [number, number] {
  const u = 1 - t;
  return [
    u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0],
    u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1],
  ];
}

function spacedText(ctx: CanvasRenderingContext2D, text: string, cx: number, y: number, tracking: number) {
  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) + tracking * Math.max(0, chars.length - 1);
  let x = cx - total / 2;
  ctx.textAlign = "left";
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], x, y);
    x += widths[i] + tracking;
  }
  ctx.textAlign = "center";
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** Big wall radar, 1024x1024. Green phosphor CRT with red incoming arcs towards Moscow. */
export function drawRadar(ctx: CanvasRenderingContext2D, s: RadarState) {
  const W = 1024;
  const cx = 512;
  const cy = RADAR_CY;
  const R = 352;

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // --- CRT background ---
  const bg = ctx.createRadialGradient(cx, cy, 40, cx, cy, 720);
  bg.addColorStop(0, "#0a2a1f");
  bg.addColorStop(0.55, "#051811");
  bg.addColorStop(1, "#020a07");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, W);

  // subtle horizontal scanlines
  ctx.fillStyle = "rgba(0, 0, 0, 0.20)";
  for (let y = 0; y < W; y += 4) ctx.fillRect(0, y, W, 1.5);

  // --- radar disc ---
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.clip();

  const disc = ctx.createRadialGradient(cx, cy, 20, cx, cy, R);
  disc.addColorStop(0, "#0d3325");
  disc.addColorStop(0.7, "#071f16");
  disc.addColorStop(1, "#04120c");
  ctx.fillStyle = disc;
  ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

  // USSR-like landmass blob (stylised polar view)
  const pts: Array<[number, number]> = [
    [-0.86, -0.18], [-0.74, -0.5], [-0.44, -0.66], [-0.1, -0.58], [0.12, -0.78], [0.5, -0.68],
    [0.82, -0.42], [0.88, -0.05], [0.68, 0.2], [0.74, 0.5], [0.44, 0.7], [0.14, 0.62],
    [-0.12, 0.8], [-0.48, 0.64], [-0.72, 0.3], [-0.6, 0.02],
  ];
  ctx.beginPath();
  pts.forEach(([px, py], i) => {
    const x = cx + px * R * 0.92;
    const y = cy + py * R * 0.92;
    if (i === 0) ctx.moveTo(x, y);
    else {
      const [qx, qy] = pts[i - 1];
      const mx = cx + ((px + qx) / 2) * R * 0.92;
      const my = cy + ((py + qy) / 2) * R * 0.92;
      ctx.quadraticCurveTo(cx + qx * R * 0.92, cy + qy * R * 0.92, mx, my);
    }
  });
  ctx.closePath();
  ctx.fillStyle = "rgba(67, 209, 122, 0.10)";
  ctx.fill();
  ctx.strokeStyle = "rgba(67, 209, 122, 0.38)";
  ctx.lineWidth = 3;
  ctx.stroke();

  // rivers / internal hatching
  ctx.strokeStyle = "rgba(67, 209, 122, 0.16)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    const a = -2.4 + i * 0.42;
    ctx.arc(cx + Math.cos(a) * 120, cy + Math.sin(a) * 90, 130 + i * 28, a + 0.5, a + 2.4);
    ctx.stroke();
  }

  // range rings
  for (const k of [0.33, 0.66, 1]) {
    ctx.beginPath();
    ctx.arc(cx, cy, R * k, 0, Math.PI * 2);
    ctx.strokeStyle = k === 1 ? "rgba(67, 209, 122, 0.75)" : "rgba(67, 209, 122, 0.32)";
    ctx.lineWidth = k === 1 ? 5 : 2.5;
    ctx.stroke();
  }
  // crosshair + diagonal grid
  ctx.strokeStyle = "rgba(67, 209, 122, 0.24)";
  ctx.lineWidth = 2.5;
  for (const a of [0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4]) {
    ctx.beginPath();
    ctx.moveTo(cx - Math.cos(a) * R, cy - Math.sin(a) * R);
    ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
    ctx.stroke();
  }
  // bearing ticks around the rim
  for (let deg = 0; deg < 360; deg += 10) {
    const a = (deg * Math.PI) / 180;
    const long = deg % 30 === 0;
    const r0 = R - (long ? 26 : 13);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * (R - 2), cy + Math.sin(a) * (R - 2));
    ctx.strokeStyle = long ? "rgba(67, 209, 122, 0.9)" : "rgba(67, 209, 122, 0.5)";
    ctx.lineWidth = long ? 4 : 2.5;
    ctx.stroke();
  }

  // sweep (trailing wedges behind the leading edge)
  const SEG = 22;
  const TRAIL = 1.05;
  for (let i = 0; i < SEG; i++) {
    const a0 = s.sweep - TRAIL * (1 - i / SEG);
    const a1 = s.sweep - TRAIL * (1 - (i + 1) / SEG);
    const alpha = 0.020 + 0.20 * Math.pow(i / SEG, 2.2);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, R, a0, a1);
    ctx.closePath();
    ctx.fillStyle = `rgba(94, 240, 150, ${alpha.toFixed(3)})`;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(s.sweep) * R, cy + Math.sin(s.sweep) * R);
  ctx.strokeStyle = "rgba(150, 255, 190, 0.85)";
  ctx.lineWidth = 4;
  ctx.shadowColor = "#43d17a";
  ctx.shadowBlur = 18;
  ctx.stroke();
  ctx.shadowBlur = 0;

  // sweep-lit contacts (a few harmless civil echoes)
  const echoes: Array<[number, number]> = [
    [620, 330], [300, 430], [700, 610], [390, 740], [640, 760], [260, 300],
  ];
  for (const [ex, ey] of echoes) {
    const ang = Math.atan2(ey - cy, ex - cx);
    let d = (((s.sweep - ang) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    if (d > Math.PI * 1.4) d = Math.PI * 2 - d; // just ahead of the beam
    const k = Math.max(0, 1 - d / 1.8);
    if (k <= 0.02) continue;
    ctx.beginPath();
    ctx.arc(ex, ey, 5, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(67, 209, 122, ${(0.7 * k * k).toFixed(3)})`;
    ctx.fill();
  }
  ctx.restore(); // end disc clip

  // degree numerals
  ctx.fillStyle = "rgba(160, 235, 185, 0.75)";
  ctx.font = '800 21px "PetrovSans", "Arial Narrow", Arial, sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const dirs: Array<[string, number]> = [["N", -90], ["E", 0], ["S", 90], ["O", 180]];
  for (const [label, deg] of dirs) {
    const a = (deg * Math.PI) / 180;
    ctx.fillText(label, cx + Math.cos(a) * (R - 44), cy + Math.sin(a) * (R - 44));
  }

  // --- Moscow + Serpukhov-15 markers ---
  const pulse = 0.5 + 0.5 * Math.sin(s.time * 7);
  ctx.save();
  ctx.shadowColor = s.alert > 0.1 ? RED_HOT : GREEN;
  ctx.shadowBlur = 14;
  // target reticle
  const rr = 30 + pulse * 6 + s.alert * 4;
  ctx.strokeStyle = s.alert > 0.1 ? RED_HOT : "#9cffbf";
  ctx.lineWidth = 4;
  for (let q = 0; q < 4; q++) {
    const a0 = q * (Math.PI / 2) + 0.3;
    ctx.beginPath();
    ctx.arc(cx, cy, rr, a0, a0 + Math.PI / 2 - 0.6);
    ctx.stroke();
  }
  // Moscow diamond
  ctx.fillStyle = "#eafff1";
  ctx.beginPath();
  ctx.moveTo(cx, cy - 11);
  ctx.lineTo(cx + 11, cy);
  ctx.lineTo(cx, cy + 11);
  ctx.lineTo(cx - 11, cy);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = "#f2fff6";
  ctx.font = '800 34px "PetrovSans", "Arial Narrow", Arial, sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillText("MOSCÚ", cx, cy - 46);
  ctx.fillStyle = "rgba(160, 235, 185, 0.85)";
  ctx.font = '800 20px "PetrovSans", "Arial Narrow", Arial, sans-serif';
  ctx.fillText("SERPUKHOV-15", cx + 8, cy + 64);

  // --- incoming arcs ---
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (let i = 0; i < 5; i++) {
    const p = Math.max(0, Math.min(1, s.arcs[i] ?? 0));
    if (p <= 0.001) continue;
    const p0 = RADAR_P0[i];
    const c = RADAR_C[i];
    const p1 = RADAR_E[i];
    const N = 48;
    const n = Math.max(2, Math.ceil(N * p));
    const path = () => {
      ctx.beginPath();
      for (let k = 0; k <= n; k++) {
        const t = (k / n) * p;
        const [x, y] = qbez(p0, c, p1, t);
        if (k === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
    };
    const flicker = p >= 1 ? 0.86 + 0.14 * Math.sin(s.time * 6 + i * 1.3) : 1;

    // wide outer glow
    ctx.save();
    ctx.shadowColor = RED;
    ctx.shadowBlur = 30;
    ctx.strokeStyle = `rgba(229, 57, 53, ${(0.55 * flicker).toFixed(3)})`;
    ctx.lineWidth = 15;
    path();
    ctx.stroke();
    // hot core
    ctx.shadowBlur = 12;
    ctx.strokeStyle = `rgba(255, 96, 82, ${flicker.toFixed(3)})`;
    ctx.lineWidth = 6.5;
    path();
    ctx.stroke();
    // thin bright centre
    ctx.shadowBlur = 0;
    ctx.strokeStyle = `rgba(255, 214, 200, ${(0.9 * flicker).toFixed(3)})`;
    ctx.lineWidth = 2;
    path();
    ctx.stroke();
    ctx.restore();

    // arc head
    const [hx, hy] = qbez(p0, c, p1, p);
    if (p < 1) {
      ctx.save();
      ctx.shadowColor = RED_HOT;
      ctx.shadowBlur = 26;
      ctx.fillStyle = "#fff1ec";
      ctx.beginPath();
      ctx.arc(hx, hy, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = RED_HOT;
      ctx.beginPath();
      ctx.arc(hx, hy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      // impact ripple at Moscow
      const phase = ((s.time * 1.5 + i * 0.2) % 1 + 1) % 1;
      ctx.beginPath();
      ctx.arc(p1[0], p1[1], 12 + phase * 44, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255, 96, 82, ${(0.55 * (1 - phase)).toFixed(3)})`;
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }

    // numbered tag riding the arc, revealed once the arc head has passed it (so tags never pop ahead of the arcs)
    const tagT = 0.44 + i * 0.095;
    const tagA = Math.max(0, Math.min(1, (p - tagT) / 0.12));
    if (tagA > 0.01) {
      const [mx, my] = qbez(p0, c, p1, tagT);
      const tx = mx - 12;
      const ty = my - 34 - i * 2;
      const rr = 17 * (0.7 + 0.3 * tagA);
      ctx.save();
      ctx.globalAlpha = tagA;
      ctx.fillStyle = "rgba(30, 5, 5, 0.95)";
      ctx.strokeStyle = RED_HOT;
      ctx.lineWidth = 3;
      roundRect(ctx, tx - rr, ty - rr, rr * 2, rr * 2, rr);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffe9e4";
      ctx.font = '400 23px "PetrovBlack", Arial, sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(i + 1), tx, ty + 1);
      ctx.restore();
    }
  }

  // --- header strip (top) ---
  ctx.textBaseline = "middle";
  ctx.fillStyle = s.alert > 0.1 ? RED : "#f2b632";
  ctx.beginPath();
  ctx.arc(166, 36, 8 + s.blink * 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(180, 245, 205, 0.9)";
  ctx.font = '800 26px "PetrovSans", "Arial Narrow", Arial, sans-serif';
  ctx.textAlign = "left";
  ctx.fillText("ALERTA", 184, 38);
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(180, 245, 205, 0.82)";
  ctx.font = '800 27px "PetrovSans", "Arial Narrow", Arial, sans-serif';
  spacedText(ctx, "ALERTA TEMPRANA · OKO", 600, 38, 5);

  // --- LANZAMIENTO counter: top strip, well above the subtitles and the disc ---
  const bw = 716;
  const bh = 84;
  const bx = 154;
  const by = 70;
  ctx.save();
  ctx.shadowColor = RED;
  ctx.shadowBlur = 26 * (0.5 + 0.5 * s.alert) * (0.7 + 0.3 * s.blink);
  ctx.fillStyle = "rgba(64, 8, 8, 0.96)";
  roundRect(ctx, bx, by, bw, bh, 18);
  ctx.fill();
  ctx.strokeStyle = RED_HOT;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = RED_HOT;
  ctx.beginPath();
  ctx.arc(bx + 44, by + bh / 2, 11 + s.blink * 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff3ef";
  ctx.font = '800 60px "PetrovSans", "Arial Narrow", Arial, sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(`LANZAMIENTO: ${s.counter}`, bx + bw / 2 + 16, by + bh / 2 + 3);

  // --- red alert frame (pulsing) ---
  ctx.strokeStyle = `rgba(229, 57, 53, ${(0.25 + 0.65 * s.alert * (0.55 + 0.45 * s.blink)).toFixed(3)})`;
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, W - 14, W - 14);
  ctx.strokeStyle = "rgba(0, 0, 0, 0.85)";
  ctx.lineWidth = 26;
  ctx.strokeRect(-9, -9, W + 18, W + 18);

  // glass glare
  const glare = ctx.createLinearGradient(0, 0, W, W * 0.7);
  glare.addColorStop(0, "rgba(255,255,255,0.00)");
  glare.addColorStop(0.35, "rgba(255,255,255,0.055)");
  glare.addColorStop(0.45, "rgba(255,255,255,0.0)");
  glare.addColorStop(1, "rgba(255,255,255,0.0)");
  ctx.fillStyle = glare;
  ctx.fillRect(0, 0, W, W);
  ctx.restore();
}

/** Small ground-radar monitor (640x480): sweeping beam, flat line, "SIN CONTACTOS". */
export function drawGroundRadar(ctx: CanvasRenderingContext2D, sweep: number, time: number) {
  const W = 640;
  const H = 480;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#04140d";
  ctx.fillRect(0, 0, W, H);
  // scanlines
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1.5);

  const cx = 168;
  const cy = 246;
  const R = 150;
  // disc
  const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, R);
  g.addColorStop(0, "#0f3a29");
  g.addColorStop(1, "#061a12");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fill();
  // rings
  for (const k of [0.5, 1]) {
    ctx.beginPath();
    ctx.arc(cx, cy, R * k, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(67, 209, 122, 0.55)";
    ctx.lineWidth = k === 1 ? 4 : 2;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(cx - R, cy);
  ctx.lineTo(cx + R, cy);
  ctx.moveTo(cx, cy - R);
  ctx.lineTo(cx, cy + R);
  ctx.strokeStyle = "rgba(67, 209, 122, 0.3)";
  ctx.lineWidth = 2;
  ctx.stroke();
  // sweep wedge
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.clip();
  const SEG = 16;
  for (let i = 0; i < SEG; i++) {
    const a0 = sweep - 1.0 * (1 - i / SEG);
    const a1 = sweep - 1.0 * (1 - (i + 1) / SEG);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, R, a0, a1);
    ctx.closePath();
    ctx.fillStyle = `rgba(94, 240, 150, ${(0.02 + 0.24 * Math.pow(i / SEG, 2)).toFixed(3)})`;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(sweep) * R, cy + Math.sin(sweep) * R);
  ctx.strokeStyle = "rgba(170, 255, 200, 0.9)";
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.restore();

  // flat trace line (no contacts)
  ctx.fillStyle = "rgba(67, 209, 122, 0.14)";
  ctx.fillRect(366, 100, 236, 128);
  ctx.strokeStyle = "rgba(67, 209, 122, 0.75)";
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  for (let x = 0; x <= 220; x += 4) {
    const y = 164 + Math.sin(x * 0.09 + time * 2) * 2.2 + Math.sin(x * 0.31 - time * 5) * 1.1;
    if (x === 0) ctx.moveTo(374 + x, y);
    else ctx.lineTo(374 + x, y);
  }
  ctx.stroke();
  ctx.fillStyle = "rgba(160, 235, 185, 0.85)";
  ctx.font = '800 20px "PetrovSans", "Arial Narrow", Arial, sans-serif';
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("RADAR TERRESTRE", 370, 78);
  ctx.fillText("BARRIDO HORIZONTAL", 370, 252);

  // big status
  const pulse = 0.75 + 0.25 * Math.sin(time * 5);
  ctx.textAlign = "center";
  ctx.fillStyle = `rgba(170, 255, 200, ${pulse.toFixed(3)})`;
  ctx.font = '400 40px "PetrovBlack", Arial, sans-serif';
  ctx.fillText("SIN CONTACTOS", W / 2, 372);
  ctx.fillStyle = "rgba(160, 235, 185, 0.8)";
  ctx.font = '800 25px "PetrovSans", "Arial Narrow", Arial, sans-serif';
  spacedText(ctx, "NINGÚN OBJETIVO EN EL HORIZONTE", W / 2, 412, 2);

  // header strip
  ctx.strokeStyle = "rgba(67, 209, 122, 0.4)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(28, 34);
  ctx.lineTo(W - 28, 34);
  ctx.stroke();
  ctx.fillStyle = "rgba(180, 245, 205, 0.9)";
  ctx.font = '800 22px "PetrovSans", "Arial Narrow", Arial, sans-serif';
  spacedText(ctx, "DEFENSA AÉREA · SECTOR MOSCÚ", W / 2, 20, 3);

  ctx.strokeStyle = "rgba(0,0,0,0.85)";
  ctx.lineWidth = 20;
  ctx.strokeRect(-10, -10, W + 20, H + 20);
  ctx.restore();
}

/** Countdown panel (640x220): 00:MM:SS in glowing red digits. */
export function drawTimer(ctx: CanvasRenderingContext2D, secondsLeft: number, pulse: number) {
  const W = 640;
  const H = 220;
  const total = Math.max(0, Math.min(180, secondsLeft));
  const mm = Math.floor(total / 60);
  const ss = Math.floor(total % 60);
  const frac = total / 180;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  // panel
  ctx.fillStyle = "rgba(18, 4, 4, 0.96)";
  roundRect(ctx, 6, 6, W - 12, H - 12, 22);
  ctx.fill();
  ctx.strokeStyle = RED;
  ctx.lineWidth = 6;
  ctx.stroke();
  // header
  ctx.fillStyle = "rgba(255, 170, 160, 0.92)";
  ctx.font = '800 26px "PetrovSans", "Arial Narrow", Arial, sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  spacedText(ctx, "TIEMPO PARA DECIDIR", W / 2, 38, 5);
  // digits
  const text = `00:${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
  const hot = total <= 30;
  ctx.save();
  ctx.shadowColor = hot ? "#ff2a1f" : RED;
  ctx.shadowBlur = hot ? 34 + pulse * 22 : 20;
  ctx.fillStyle = hot ? "#ffd9d2" : "#ffb3a8";
  ctx.font = '400 112px "PetrovBlack", "Arial Black", Arial, sans-serif';
  ctx.fillText(text, W / 2, 122);
  ctx.restore();
  // progress bar
  ctx.fillStyle = "rgba(255,255,255,0.10)";
  roundRect(ctx, 54, 188, W - 108, 10, 5);
  ctx.fill();
  ctx.fillStyle = RED_HOT;
  roundRect(ctx, 54, 188, Math.max(10, (W - 108) * frac), 10, 5);
  ctx.fill();
  ctx.restore();
}

/** Wall stencil sign for the bunker (1024x256, alpha cut-out). */
export function drawWallSign(ctx: CanvasRenderingContext2D) {
  const W = 1024;
  const H = 256;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = "rgba(9, 14, 22, 0.92)";
  roundRect(ctx, 6, 6, W - 12, H - 12, 14);
  ctx.fill();
  ctx.strokeStyle = RED;
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.fillStyle = "#e8edf5";
  ctx.font = '800 104px "PetrovSans", "Arial Narrow", Arial, sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  spacedText(ctx, "SERPUKHOV-15", W / 2, 108, 10);
  ctx.fillStyle = RED_HOT;
  ctx.font = '800 38px "PetrovSans", "Arial Narrow", Arial, sans-serif';
  spacedText(ctx, "PUESTO DE MANDO · DEFENSA AÉREA", W / 2, 196, 6);
  ctx.restore();
}

/** Sloped switchboard strip for the console desk (1024x96, alpha cut-out). */
export function drawConsolePanel(ctx: CanvasRenderingContext2D) {
  const W = 1024;
  const H = 96;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#26334c");
  g.addColorStop(1, "#151d2d");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "rgba(0,0,0,0.6)";
  ctx.lineWidth = 3;
  for (let x = 0; x <= W; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 32; c++) {
      const x = 13 + c * 31.4;
      const y = 13 + r * 38;
      const kind = (c * 7 + r * 13) % 11;
      let col = "#2f3d56";
      if (kind === 0) col = "#43d17a";
      else if (kind === 3) col = "#f2b632";
      else if (kind === 5) col = "#E53935";
      else if (kind === 8) col = "#c9d6ea";
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 22, 24);
      ctx.strokeStyle = "rgba(0,0,0,0.65)";
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, 22, 24);
    }
  }
  ctx.restore();
}

/** Small plate under the emergency phone (512x128). */
export function drawPhoneLabel(ctx: CanvasRenderingContext2D) {
  const W = 512;
  const H = 128;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = "#120607";
  roundRect(ctx, 4, 4, W - 8, H - 8, 14);
  ctx.fill();
  ctx.strokeStyle = RED;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fillStyle = "#ffe9e4";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  // shrink the face until the tracked label fits inside the plate with a generous margin
  const label = "LÍNEA DE EMERGENCIA";
  const tracking = 3;
  let fs = 66;
  for (; fs > 28; fs -= 2) {
    ctx.font = `800 ${fs}px "PetrovSans", "Arial Narrow", Arial, sans-serif`;
    const tw = Array.from(label).reduce((a, ch) => a + ctx.measureText(ch).width, 0) + tracking * (label.length - 1);
    if (tw <= W - 64) break;
  }
  spacedText(ctx, label, W / 2, H / 2 + 2, tracking);
  ctx.restore();
}

/** Flat cartoon hand reaching from the right edge (1024x512, transparent background, alpha cut-out). */
export function drawHand(ctx: CanvasRenderingContext2D) {
  const W = 1024;
  const H = 512;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const ink = INK;
  const skin = "#f6cfa9";
  const skinShade = "#e0ad82";
  const sleeve = "#3d4a36";
  const cuff = "#2c3527";

  const capsule = (x0: number, y0: number, x1: number, y1: number) => {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  };

  // fingers (drawn back-to-front, pointing left)
  const fingers: Array<{ x: number; y: number; len: number; r: number; angle: number }> = [
    { x: 560, y: 146, len: 250, r: 30, angle: 0.08 }, // index (top/back)
    { x: 574, y: 204, len: 292, r: 32, angle: 0.02 }, // middle
    { x: 572, y: 264, len: 272, r: 31, angle: -0.04 }, // ring
    { x: 556, y: 320, len: 214, r: 28, angle: -0.11 }, // pinky
  ];
  for (const f of fingers) {
    const ex = f.x - Math.cos(f.angle) * f.len;
    const ey = f.y - Math.sin(f.angle) * f.len;
    // ink outline
    ctx.strokeStyle = ink;
    ctx.lineWidth = f.r * 2 + 14;
    capsule(f.x, f.y, ex, ey);
    // fill
    ctx.strokeStyle = skin;
    ctx.lineWidth = f.r * 2;
    capsule(f.x, f.y, ex, ey);
    // knuckle crease
    ctx.strokeStyle = "rgba(120, 70, 40, 0.35)";
    ctx.lineWidth = 4;
    const kx = f.x - Math.cos(f.angle) * (f.len * 0.42);
    const ky = f.y - Math.sin(f.angle) * (f.len * 0.42);
    ctx.beginPath();
    ctx.moveTo(kx - 10, ky - 12);
    ctx.quadraticCurveTo(kx - 18, ky, kx - 10, ky + 12);
    ctx.stroke();
  }
  // thumb (rising up-left from the palm)
  ctx.strokeStyle = ink;
  ctx.lineWidth = 96;
  capsule(612, 250, 548, 96);
  ctx.strokeStyle = skin;
  ctx.lineWidth = 82;
  capsule(612, 250, 548, 96);

  // palm
  ctx.fillStyle = skin;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.ellipse(668, 238, 140, 128, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // palm shading
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(668, 238, 133, 121, -0.06, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = "rgba(120, 70, 40, 0.16)";
  ctx.beginPath();
  ctx.ellipse(712, 292, 140, 110, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = skinShade;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(608, 300);
  ctx.quadraticCurveTo(660, 262, 702, 276);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(626, 334);
  ctx.quadraticCurveTo(676, 300, 716, 312);
  ctx.stroke();
  ctx.restore();

  // wrist + cuff
  ctx.fillStyle = skin;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 14;
  roundRect(ctx, 760, 156, 120, 172, 26);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = cuff;
  roundRect(ctx, 838, 126, 78, 232, 18);
  ctx.fill();
  ctx.stroke();
  // red arm stripe on the cuff (Soviet officer's shoulder board nod)
  ctx.fillStyle = RED;
  roundRect(ctx, 856, 134, 20, 216, 8);
  ctx.fill();

  // sleeve
  ctx.fillStyle = sleeve;
  ctx.beginPath();
  ctx.moveTo(910, 112);
  ctx.quadraticCurveTo(960, 108, 1024, 96);
  ctx.lineTo(1024, 388);
  ctx.quadraticCurveTo(964, 376, 910, 372);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
