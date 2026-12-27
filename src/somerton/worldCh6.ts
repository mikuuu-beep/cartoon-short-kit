// Chapter 6 world — "Preguntas abiertas": a single sustained set — a grey sea at dawn with the investigator seen
// from behind, facing the horizon. Five translucent question lines drift over the water, then a final close-up on
// the "Tamám Shud" paper before the cut to black. Set lives at x = 0.
import * as THREE from "three";
import {
  addBlobShadow,
  addBox,
  addGlow,
  addPlane,
  basic,
  gradientTexture,
  makeCanvasTexture,
  makeDeskLamp,
  makeDust,
  makeInvestigator,
  std,
  type DeskLamp,
  type Dust,
} from "./kit";

export const CH6_OFFSETS = { sea: 0 } as const;

export type Ch6World = {
  root: THREE.Group;
  sea: {
    group: THREE.Group;
    water: THREE.Group;
    horizon: THREE.Mesh;
    sky: THREE.Mesh;
    paper: THREE.Mesh;
    investigator: ReturnType<typeof makeInvestigator>;
    lamp: DeskLamp;
    dust: Dust;
  };
};

function seaGradient(): THREE.CanvasTexture {
  return gradientTexture([
    [0.0, "#060a14"],
    [0.42, "#0b1624"],
    [0.72, "#142336"],
    [0.92, "#263b52"],
    [1.0, "#3b5670"],
  ]);
}

function seaTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(1024, 512, (ctx, w, h) => {
    ctx.fillStyle = "#0a121e";
    ctx.fillRect(0, 0, w, h);
    let s = 7;
    const rr = () => {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
    // long gentle swells
    ctx.strokeStyle = "rgba(40,70,110,0.35)";
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(0, h * (0.55 + i * 0.07));
      ctx.bezierCurveTo(w * 0.25, h * (0.5 + (rr() - 0.5) * 0.06), w * 0.75, h * (0.6 + (rr() - 0.5) * 0.06), w, h * (0.55 + i * 0.07));
      ctx.stroke();
    }
    // horizon band
    const g = ctx.createLinearGradient(0, h * 0.44, 0, h * 0.5);
    g.addColorStop(0, "rgba(60,100,150,0.5)");
    g.addColorStop(1, "rgba(60,100,150,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, h * 0.42, w, h * 0.14);
  });
}

function buildSea(): Ch6World["sea"] {
  const g = new THREE.Group();
  g.name = "ch6-sea";

  const water = new THREE.Group();
  water.position.set(0, 0, 0);
  addBox(water, 60, 0.06, 34, std("#0c1420", { roughness: 0.9 }), [0, 0, 6]);
  const surf = addPlane(water, 56, 28, new THREE.MeshStandardMaterial({ map: seaTexture(), roughness: 0.92, metalness: 0.1 }), [0, 0.03, 6]);
  surf.rotation.set(-Math.PI / 2, 0, 0);
  addBlobShadow(g, 56, 30, [0, 0.005, 6], 0.5, 0);
  g.add(water);

  // horizon line: a faint ridge where sea meets sky
  const horizon = addPlane(g, 62, 0.18, new THREE.MeshStandardMaterial({ map: seaGradient(), roughness: 0.5, metalness: 0.1, side: THREE.DoubleSide }), [0, 2.6, -10]);
  horizon.rotation.set(-Math.PI / 2, 0, 0);
  const horizonGlow = addGlow(g, "#5c84c6", 3.0, [0, 2.62, -9.6], 0.55);
  void horizonGlow;

  // the Tamám Shud paper floating on the water in front of the investigator (final shot)
  const paper = addPlane(g, 0.9, 0.62, new THREE.MeshStandardMaterial({ map: makeCanvasTexture(360, 248, (ctx, w, h) => {
    ctx.fillStyle = "#e8ddc4";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#2a2118";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.direction = "rtl";
    ctx.font = '700 70px Tahoma, "DejaVu Sans", Arial, sans-serif';
    ctx.fillText("تمام شد", w / 2, h / 2 - 14);
    ctx.direction = "ltr";
    ctx.font = '700 22px "Courier New", monospace';
    ctx.fillText("TAMÁM SHUD", w / 2, h / 2 + 34);
    ctx.strokeStyle = "rgba(42,33,24,0.7)";
    ctx.lineWidth = 3;
    ctx.strokeRect(14, 14, w - 28, h - 28);
  }), roughness: 0.9 }), [0, 0.04, -3.6]);
  paper.rotation.set(-Math.PI / 2, 0, 0);
  paper.visible = false;
  g.add(paper);

  // sky backdrop
  const sky = addPlane(g, 80, 26, basic("#ffffff", { map: seaGradient(), fog: false }), [0, 11, -20]);

  // investigator seen from behind, facing the sea
  const investigator = makeInvestigator({ magnifier: false, scale: 1.0 });
  investigator.group.position.set(0, 0.02, -1.6);
  investigator.group.rotation.y = Math.PI; // back to camera, facing +Z (the sea)
  g.add(investigator.group);
  addBlobShadow(g, 1.4, 0.7, [0, 0.005, -1.6], 0.5, 0);

  // the magnifier held out toward the paper on the water (final shot)
  const mag = investigator.magnifier;
  mag.visible = true;

  const lamp = makeDeskLamp("amber", 30, 8);
  lamp.group.position.set(-1.6, 0.96, -0.9);
  g.add(lamp.group);
  const moon = new THREE.DirectionalLight("#7aa2c8", 0.6);
  moon.position.set(-6, 7, 4);
  g.add(moon);
  const fill = new THREE.PointLight("#ffcf99", 10, 9, 1.8);
  fill.position.set(1.6, 1.9, 0.4);
  g.add(fill);
  const hemi = new THREE.HemisphereLight("#2f3d52", "#070a0f", 0.34);
  g.add(hemi);
  const dust = makeDust(52, [5.6, 1.8, 2.4], "#eec8a0", 0.022, 191);
  dust.points.position.set(0, 1.5, 0.2);
  g.add(dust.points);

  return { group: g, water, horizon, sky, paper, investigator, lamp, dust };
}

export function buildCh6World(): Ch6World {
  const root = new THREE.Group();
  root.name = "somerton-ch6";
  const sea = buildSea();
  for (const s of [sea.group]) s.visible = false;
  root.add(sea.group);
  return { root, sea };
}

export type Ch6Shot = "sea" | "magnifier";

export function applyCh6State(w: Ch6World, shot: Ch6Shot, t: number) {
  w.sea.group.visible = true;
  // gentle swell drift
  w.sea.water.position.y = 0.02 * Math.sin(t * 0.9);
  w.sea.horizon.position.y = 2.6 + 0.02 * Math.sin(t * 0.9);
  w.sea.investigator.group.rotation.y = Math.PI + 0.03 * Math.sin(t * 0.6);
  w.sea.investigator.head.rotation.x = 0.05 + 0.02 * Math.sin(t * 0.7);
  w.sea.dust.points.rotation.y = t * 0.025;
  w.sea.lamp.light.intensity = 30 * (0.98 + 0.02 * Math.sin(t * 8.5));
  // magnifier + paper only visible in the final magnifier shot
  w.sea.investigator.magnifier.visible = shot === "magnifier";
  w.sea.paper.visible = shot === "magnifier";
  if (shot === "magnifier") {
    // lean the magnifier down toward the paper on the water
    w.sea.investigator.magnifier.rotation.set(-Math.PI / 2 + 0.35, 0, 0.35);
    w.sea.investigator.magnifier.position.set(0.06, 1.22, 0.64);
  }
}
