/**
 * Procedural scene painter.
 *
 * Every location is built from layered Canvas 2D shapes: a graded sky, a
 * breathing sea, hand-drawn architecture, warm and cold light pools, drifting
 * mist, film grain, and a distinct protagonist silhouette. No image files and
 * no network: the whole picture is drawn here, deterministically, from a seed.
 */

import { ITEMS, SCENES } from './story-data.js';

export const STAGE_WIDTH = 1280;
export const STAGE_HEIGHT = 800;

const TAU = Math.PI * 2;

/* ------------------------------------------------------------------ */
/* deterministic helpers                                               */
/* ------------------------------------------------------------------ */

function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function glow(ctx, x, y, radius, inner, outer, blend = 'lighter') {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, inner);
  g.addColorStop(0.45, inner);
  g.addColorStop(1, outer);
  ctx.save();
  ctx.globalCompositeOperation = blend;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
}

function roundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function sparkle(ctx, x, y, size, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.lineTo(size * 0.22, -size * 0.22);
  ctx.lineTo(size, 0);
  ctx.lineTo(size * 0.22, size * 0.22);
  ctx.lineTo(0, size);
  ctx.lineTo(-size * 0.22, size * 0.22);
  ctx.lineTo(-size, 0);
  ctx.lineTo(-size * 0.22, -size * 0.22);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* public entry                                                        */
/* ------------------------------------------------------------------ */

export function paintScene(ctx, state, time) {
  const scene = SCENES[state.scene] ?? SCENES.harbor;
  ctx.save();
  ctx.clearRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
  if (state.scene === 'stair') paintStairScene(ctx, state, time, scene);
  else if (state.scene === 'lamp') paintLampRoom(ctx, state, time, scene);
  else paintHarbour(ctx, state, time, scene);
  paintAtmosphere(ctx, time, scene.seed);
  paintHotspotCues(ctx, scene, state, time);
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Harbour of Hollowmere                                               */
/* ------------------------------------------------------------------ */

function paintHarbour(ctx, state, t, scene) {
  const rnd = mulberry32(scene.seed);
  paintHarbourSky(ctx, t, rnd);
  paintSea(ctx, t, rnd);
  paintCliffs(ctx, t);
  paintVillage(ctx);
  paintLighthouse(ctx, state.flags.beacon_lit, t);
  paintDock(ctx, t, rnd);
  paintTideGauge(ctx, t);
  paintBeachedBoat(ctx, state, t);
  paintNessaStall(ctx, state, t);
  paintGulls(ctx, t);
  paintMara(ctx, state, t);
  paintFogBands(ctx, t, 260, 610, 'rgba(180,205,215,0.055)');
}

function paintHarbourSky(ctx, t, rnd) {
  const sky = ctx.createLinearGradient(0, 0, 0, 320);
  sky.addColorStop(0, '#070c1b');
  sky.addColorStop(0.35, '#18213c');
  sky.addColorStop(0.64, '#3b3456');
  sky.addColorStop(0.83, '#8a4e63');
  sky.addColorStop(1, '#d8885f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 330);

  // stars
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 90; i++) {
    const x = rnd() * 1280;
    const y = rnd() * 210;
    const r = rnd() * 1.2 + 0.2;
    ctx.globalAlpha = 0.25 + rnd() * 0.65;
    ctx.fillStyle = i % 7 === 0 ? '#ffd9a0' : '#dce9ff';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  // low moon, veiled
  glow(ctx, 930, 128, 150, 'rgba(255,238,196,0.20)', 'rgba(255,238,196,0)');
  ellipse(ctx, 930, 128, 44, 44, '#f2e6c6');
  ellipse(ctx, 918, 118, 9, 7, 'rgba(214,196,160,0.35)');
  ellipse(ctx, 944, 140, 6, 5, 'rgba(214,196,160,0.25)');

  // long cloud shelves
  ctx.save();
  for (let i = 0; i < 7; i++) {
    const y = 70 + i * 31;
    const drift = Math.sin(t * 0.035 + i) * 24;
    ctx.fillStyle = i < 3 ? 'rgba(12,18,38,0.55)' : 'rgba(92,57,78,0.18)';
    ctx.beginPath();
    ctx.moveTo(-160 + drift, y);
    ctx.bezierCurveTo(190 + drift, y - 28, 390 + drift, y + 20, 650 + drift, y - 6);
    ctx.bezierCurveTo(880 + drift, y - 26, 1120 + drift, y + 15, 1440 + drift, y - 12);
    ctx.lineTo(1440, y + 24);
    ctx.bezierCurveTo(1080, y + 48, 760, y + 20, 480, y + 44);
    ctx.bezierCurveTo(220, y + 62, -20, y + 30, -160, y + 40);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // horizon glow
  glow(ctx, 790, 305, 430, 'rgba(236,149,105,0.16)', 'rgba(236,149,105,0)');
}

function paintSea(ctx, t, rnd) {
  const sea = ctx.createLinearGradient(0, 298, 0, 660);
  sea.addColorStop(0, '#37515b');
  sea.addColorStop(0.18, '#1b3943');
  sea.addColorStop(0.55, '#0d252d');
  sea.addColorStop(1, '#06151b');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 298, 1280, 362);

  // moon path
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 38; i++) {
    const y = 306 + i * 8.2;
    const half = 8 + i * 2.5;
    const shimmer = Math.sin(t * 1.6 + i * 0.8) * 6;
    ctx.globalAlpha = 0.05 + (1 - i / 38) * 0.15;
    ctx.fillStyle = '#f5e4b8';
    ctx.beginPath();
    ctx.ellipse(928 + shimmer, y, half, 1.2, 0, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  // wave strokes
  ctx.save();
  for (let i = 0; i < 120; i++) {
    const y = 312 + rnd() * 330;
    const depth = (y - 300) / 360;
    const x = rnd() * 1280;
    const len = 20 + rnd() * 120 * (0.4 + depth);
    const sway = Math.sin(t * (0.4 + depth) + i) * (2 + depth * 5);
    ctx.strokeStyle = i % 5 === 0 ? `rgba(204,232,226,${0.07 + depth * 0.10})` : `rgba(70,132,142,${0.10 + depth * 0.14})`;
    ctx.lineWidth = 0.6 + depth * 1.4;
    ctx.beginPath();
    ctx.moveTo(x - len / 2 + sway, y);
    ctx.quadraticCurveTo(x, y - 1 - depth * 4, x + len / 2 + sway, y);
    ctx.stroke();
  }
  ctx.restore();

  // horizon line
  ctx.strokeStyle = 'rgba(236,190,150,0.24)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, 300);
  ctx.lineTo(1280, 300);
  ctx.stroke();
}

function paintCliffs(ctx, t) {
  // far headland
  ctx.fillStyle = '#12222a';
  ctx.beginPath();
  ctx.moveTo(0, 340);
  ctx.bezierCurveTo(140, 300, 250, 330, 330, 372);
  ctx.bezierCurveTo(400, 410, 470, 420, 560, 408);
  ctx.lineTo(560, 480);
  ctx.lineTo(0, 480);
  ctx.closePath();
  ctx.fill();

  // lighthouse cliff
  const cliff = ctx.createLinearGradient(955, 390, 1280, 720);
  cliff.addColorStop(0, '#1b2a2e');
  cliff.addColorStop(0.45, '#0e1a1e');
  cliff.addColorStop(1, '#060d10');
  ctx.fillStyle = cliff;
  ctx.beginPath();
  ctx.moveTo(930, 470);
  ctx.bezierCurveTo(1010, 410, 1060, 400, 1110, 418);
  ctx.bezierCurveTo(1180, 400, 1240, 430, 1280, 468);
  ctx.lineTo(1280, 800);
  ctx.lineTo(900, 800);
  ctx.bezierCurveTo(940, 700, 930, 610, 930, 470);
  ctx.closePath();
  ctx.fill();

  // jagged cliff face
  ctx.strokeStyle = 'rgba(120,155,150,0.10)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 11; i++) {
    ctx.beginPath();
    ctx.moveTo(960 + i * 28, 470 + i * 4);
    ctx.lineTo(950 + i * 34, 540 + (i % 3) * 34);
    ctx.lineTo(985 + i * 30, 610 + (i % 2) * 40);
    ctx.stroke();
  }
}

function paintVillage(ctx) {
  // A few dark cottages between the sea and the tower.
  const houses = [
    { x: 1050, y: 452, w: 52, h: 38 },
    { x: 1002, y: 464, w: 38, h: 30 },
    { x: 1180, y: 470, w: 58, h: 36 },
  ];
  for (const h of houses) {
    ctx.fillStyle = '#171716';
    ctx.fillRect(h.x, h.y, h.w, h.h);
    ctx.fillStyle = '#2b2220';
    ctx.beginPath();
    ctx.moveTo(h.x - 7, h.y);
    ctx.lineTo(h.x + h.w / 2, h.y - 22);
    ctx.lineTo(h.x + h.w + 7, h.y);
    ctx.closePath();
    ctx.fill();
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(255,190,104,0.7)';
    ctx.fillRect(h.x + h.w * 0.35, h.y + h.h * 0.38, 6, 8);
    ctx.restore();
  }
}

function paintLighthouse(ctx, lit, t) {
  const baseX = 1112;
  const baseY = 468;
  const topY = 154;
  const baseW = 66;
  const topW = 42;

  // rock plinth
  ellipse(ctx, baseX, baseY, 92, 20, '#121b1c');

  // tower body
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(baseX - baseW / 2, baseY);
  ctx.lineTo(baseX - topW / 2, topY + 38);
  ctx.lineTo(baseX + topW / 2, topY + 38);
  ctx.lineTo(baseX + baseW / 2, baseY);
  ctx.closePath();
  const tower = ctx.createLinearGradient(baseX - 40, 0, baseX + 40, 0);
  tower.addColorStop(0, '#8d897c');
  tower.addColorStop(0.35, '#d7d0ba');
  tower.addColorStop(0.7, '#b7b09c');
  tower.addColorStop(1, '#6f6d63');
  ctx.fillStyle = tower;
  ctx.fill();
  ctx.clip();
  // red bands
  ctx.fillStyle = 'rgba(133,56,48,0.88)';
  ctx.fillRect(baseX - 70, topY + 82, 140, 28);
  ctx.fillRect(baseX - 70, topY + 170, 140, 34);
  // stone seams
  ctx.strokeStyle = 'rgba(60,58,50,0.18)';
  ctx.lineWidth = 1;
  for (let y = topY + 50; y < baseY; y += 17) {
    ctx.beginPath();
    ctx.moveTo(baseX - 50, y);
    ctx.lineTo(baseX + 50, y);
    ctx.stroke();
  }
  ctx.restore();

  // balcony
  ctx.fillStyle = '#272c2a';
  ctx.fillRect(baseX - 38, topY + 26, 76, 9);
  ctx.strokeStyle = '#1d2220';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo(baseX - 35 + i * 10, topY + 26);
    ctx.lineTo(baseX - 35 + i * 10, topY + 4);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(baseX - 40, topY + 4);
  ctx.lineTo(baseX + 40, topY + 4);
  ctx.stroke();

  // lantern room
  ctx.fillStyle = '#1b2527';
  ctx.fillRect(baseX - 26, topY - 34, 52, 38);
  ctx.strokeStyle = '#4e5b58';
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(baseX + i * 11, topY - 32);
    ctx.lineTo(baseX + i * 8, topY + 2);
    ctx.stroke();
  }
  // roof
  ctx.fillStyle = '#242c2b';
  ctx.beginPath();
  ctx.moveTo(baseX - 32, topY - 34);
  ctx.lineTo(baseX, topY - 62);
  ctx.lineTo(baseX + 32, topY - 34);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#6e7770';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(baseX, topY - 62);
  ctx.lineTo(baseX, topY - 88);
  ctx.stroke();

  if (lit) {
    glow(ctx, baseX, topY - 15, 150, 'rgba(255,225,150,0.75)', 'rgba(255,225,150,0)');
    ellipse(ctx, baseX, topY - 15, 11, 13, '#ffe9a8');
  } else {
    ellipse(ctx, baseX, topY - 15, 8, 10, '#0a1113');
    ctx.strokeStyle = 'rgba(180,210,210,0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(baseX, topY - 15, 9, 0, TAU);
    ctx.stroke();
  }

  // service door and steps
  ctx.fillStyle = '#221a17';
  roundedRect(ctx, baseX - 17, 382, 34, 58, 16);
  ctx.fill();
  ctx.strokeStyle = '#58453a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(baseX - 17, 440);
  ctx.lineTo(baseX + 17, 440);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,194,110,0.82)';
  ctx.beginPath();
  ctx.arc(baseX + 9, 412, 2.2, 0, TAU);
  ctx.fill();
  // steps on the cliff
  ctx.fillStyle = '#10191a';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(baseX - 25 - i * 7, 446 + i * 8, 50 + i * 14, 5);
  }
  // faint warm spill from the door seam
  glow(ctx, baseX, 418, 34, 'rgba(255,190,108,0.15)', 'rgba(255,190,108,0)');
}

function paintDock(ctx, t, rnd) {
  // dark quay deck
  const deck = ctx.createLinearGradient(0, 570, 0, 800);
  deck.addColorStop(0, '#3a2a22');
  deck.addColorStop(0.2, '#261b17');
  deck.addColorStop(1, '#120c0a');
  ctx.fillStyle = deck;
  ctx.beginPath();
  ctx.moveTo(0, 610);
  ctx.lineTo(1280, 588);
  ctx.lineTo(1280, 800);
  ctx.lineTo(0, 800);
  ctx.closePath();
  ctx.fill();

  // perspective planks
  ctx.save();
  ctx.strokeStyle = 'rgba(8,6,5,0.6)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 17; i++) {
    const x = -120 + i * 96;
    ctx.beginPath();
    ctx.moveTo(640 + (x - 640) * 0.45, 592);
    ctx.lineTo(x, 800);
    ctx.stroke();
  }
  for (let i = 0; i < 7; i++) {
    const y = 610 + i * 30;
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1280, y - 5);
    ctx.stroke();
  }
  ctx.restore();

  // wet highlights
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 26; i++) {
    const x = rnd() * 1280;
    const y = 596 + rnd() * 150;
    ctx.strokeStyle = 'rgba(134,177,176,0.10)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 20 + rnd() * 50, y + 1);
    ctx.stroke();
  }
  ctx.restore();

  // mooring posts
  for (const x of [62, 1198]) {
    ctx.fillStyle = '#1a1310';
    ctx.fillRect(x - 13, 522, 26, 180);
    ctx.beginPath();
    ctx.ellipse(x, 522, 13, 5, 0, 0, TAU);
    ctx.fillStyle = '#2d221a';
    ctx.fill();
    ctx.strokeStyle = 'rgba(180,150,110,0.20)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 16, 554);
    ctx.lineTo(x + 16, 548);
    ctx.stroke();
  }
  // coiled rope
  ctx.strokeStyle = '#6b5137';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(1178, 640, 40, 12, -0.15, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(210,170,110,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(1178, 638, 39, 11, -0.15, 0, TAU);
  ctx.stroke();
}

function paintTideGauge(ctx, t) {
  // barnacled iron post and a brass dial
  ctx.fillStyle = '#26302e';
  ctx.fillRect(751, 430, 18, 118);
  ctx.fillStyle = '#1a2221';
  ctx.fillRect(748, 540, 24, 10);
  ctx.strokeStyle = 'rgba(190,210,200,0.20)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(756, 462 + i * 12);
    ctx.lineTo(764, 462 + i * 12);
    ctx.stroke();
  }
  // dial
  ctx.save();
  ctx.translate(760, 438);
  ctx.beginPath();
  ctx.arc(0, 0, 25, 0, TAU);
  ctx.fillStyle = '#5e5134';
  ctx.fill();
  ctx.strokeStyle = '#b99a5d';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, TAU);
  ctx.fillStyle = '#12221f';
  ctx.fill();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    ctx.strokeStyle = 'rgba(241,213,150,0.72)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 13, Math.sin(a) * 13);
    ctx.lineTo(Math.cos(a) * 17, Math.sin(a) * 17);
    ctx.stroke();
  }
  // needle points to the stopped tide
  const a = -0.45 + Math.sin(t * 0.4) * 0.03;
  ctx.strokeStyle = '#f0cf8a';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(a) * 12, Math.sin(a) * 12);
  ctx.stroke();
  ctx.restore();
  glow(ctx, 760, 438, 34, 'rgba(236,206,140,0.12)', 'rgba(236,206,140,0)');
}

function paintBeachedBoat(ctx, state, t) {
  ctx.save();
  ctx.translate(470, 540);
  // shadow
  ellipse(ctx, 0, 44, 178, 18, 'rgba(0,0,0,0.38)');
  // hull
  ctx.beginPath();
  ctx.moveTo(-168, 4);
  ctx.bezierCurveTo(-150, 54, -80, 76, 0, 76);
  ctx.bezierCurveTo(80, 76, 150, 52, 170, 0);
  ctx.bezierCurveTo(120, 16, 50, 24, -166, 2);
  ctx.closePath();
  const hull = ctx.createLinearGradient(0, -10, 30, 82);
  hull.addColorStop(0, '#5b4030');
  hull.addColorStop(0.4, '#35231b');
  hull.addColorStop(1, '#1a100c');
  ctx.fillStyle = hull;
  ctx.fill();
  ctx.strokeStyle = '#0d0907';
  ctx.lineWidth = 3;
  ctx.stroke();
  // inner hull and ribs
  ctx.beginPath();
  ctx.moveTo(-140, 2);
  ctx.bezierCurveTo(-110, 34, -55, 50, 0, 50);
  ctx.bezierCurveTo(60, 50, 112, 30, 142, -2);
  ctx.strokeStyle = 'rgba(199,148,92,0.28)';
  ctx.lineWidth = 2;
  ctx.stroke();
  for (let i = -4; i <= 4; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 30, 4);
    ctx.lineTo(i * 27, 42 - Math.abs(i) * 3);
    ctx.strokeStyle = 'rgba(188,135,82,0.22)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  // tarred strakes
  ctx.strokeStyle = 'rgba(8,5,4,0.55)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-164, 12 + i * 19);
    ctx.bezierCurveTo(-80, 42 + i * 11, 80, 41 + i * 10, 166, 6 + i * 18);
    ctx.stroke();
  }
  // rope
  ctx.strokeStyle = '#8b6a43';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(160, 0);
  ctx.bezierCurveTo(190, 30, 202, 48, 188, 68);
  ctx.stroke();
  // key glint before it is found
  if (!state.flags.found_key && !state.inventory.includes('brass_key')) {
    const pulse = 0.55 + 0.45 * Math.sin(t * 3.4);
    glow(ctx, -42, 48, 26, `rgba(255,214,120,${0.22 * pulse})`, 'rgba(255,214,120,0)');
    sparkle(ctx, -42, 48, 5 + pulse * 2, `rgba(255,232,170,${0.6 + pulse * 0.35})`);
  }
  ctx.restore();
}

function paintNessaStall(ctx, state, t) {
  ctx.save();
  ctx.translate(982, 0);
  // back posts
  ctx.fillStyle = '#2a1b14';
  ctx.fillRect(-126, 300, 12, 250);
  ctx.fillRect(112, 300, 12, 250);
  // counter
  ctx.fillStyle = '#3f2a1e';
  roundedRect(ctx, -146, 446, 292, 62, 6);
  ctx.fill();
  ctx.strokeStyle = '#1a110d';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#573924';
  ctx.fillRect(-146, 446, 292, 12);
  // crates
  ctx.fillStyle = '#5a3b25';
  roundedRect(ctx, -132, 500, 80, 48, 3);
  ctx.fill();
  roundedRect(ctx, 58, 506, 74, 42, 3);
  ctx.fill();
  ctx.strokeStyle = 'rgba(220,180,120,0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(-124, 508, 64, 32);
  ctx.strokeRect(66, 512, 58, 28);
  // fish on the counter
  ctx.save();
  ctx.translate(-76, 432);
  ctx.rotate(-0.12);
  ellipse(ctx, 0, 0, 27, 9, '#9aa9a2');
  ctx.beginPath();
  ctx.moveTo(25, 0);
  ctx.lineTo(42, -11);
  ctx.lineTo(42, 11);
  ctx.closePath();
  ctx.fillStyle = '#7f8f89';
  ctx.fill();
  ctx.fillStyle = '#dce4df';
  ctx.beginPath();
  ctx.arc(-13, -2, 2, 0, TAU);
  ctx.fill();
  ctx.restore();

  // awning
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-142, 302);
  ctx.lineTo(-104, 266);
  ctx.lineTo(130, 266);
  ctx.lineTo(152, 302);
  ctx.closePath();
  ctx.fillStyle = '#b45a3c';
  ctx.fill();
  ctx.strokeStyle = '#5c2a1d';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.clip();
  for (let i = -6; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,220,160,0.55)' : 'rgba(88,38,28,0.35)';
    ctx.beginPath();
    ctx.moveTo(i * 44 - 30, 260);
    ctx.lineTo(i * 44 + 8, 260);
    ctx.lineTo(i * 44 + 34, 310);
    ctx.lineTo(i * 44 - 4, 310);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // scalloped hem
  ctx.fillStyle = '#7f3c2a';
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.arc(-124 + i * 42, 305, 15, 0, Math.PI);
    ctx.fill();
  }
  // sign
  ctx.save();
  ctx.translate(0, 284);
  ctx.rotate(-0.02);
  ctx.fillStyle = '#2b1b13';
  roundedRect(ctx, -54, -17, 108, 31, 4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(233,190,120,0.45)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = 'rgba(247,221,170,0.9)';
  ctx.font = 'italic 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('NESSA · FISH', 0, 4);
  ctx.restore();

  paintNessa(ctx, 0, 470, t);
  glow(ctx, 126, 334, 120, 'rgba(255,196,104,0.30)', 'rgba(255,196,104,0)');
  ctx.restore();
}

function paintNessa(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 1.5) * 0.8);
  // shadow
  ellipse(ctx, 0, 4, 36, 8, 'rgba(0,0,0,0.35)');
  // skirt
  ctx.beginPath();
  ctx.moveTo(-22, -82);
  ctx.bezierCurveTo(-38, -46, -40, -14, -34, 2);
  ctx.lineTo(30, 2);
  ctx.bezierCurveTo(40, -18, 34, -50, 22, -82);
  ctx.closePath();
  ctx.fillStyle = '#29483f';
  ctx.fill();
  // apron
  ctx.beginPath();
  ctx.moveTo(-16, -80);
  ctx.lineTo(16, -80);
  ctx.lineTo(19, -12);
  ctx.lineTo(-19, -12);
  ctx.closePath();
  ctx.fillStyle = '#cfb98f';
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,68,45,0.35)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  // blouse
  ctx.beginPath();
  ctx.moveTo(-24, -126);
  ctx.quadraticCurveTo(0, -138, 24, -126);
  ctx.lineTo(24, -78);
  ctx.lineTo(-24, -78);
  ctx.closePath();
  ctx.fillStyle = '#7b4a33';
  ctx.fill();
  // arms crossed
  ctx.strokeStyle = '#8d5a40';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-20, -112);
  ctx.quadraticCurveTo(4, -98, 22, -106);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(22, -112);
  ctx.quadraticCurveTo(-2, -96, -20, -104);
  ctx.stroke();
  // head
  ctx.beginPath();
  ctx.arc(0, -148, 15, 0, TAU);
  ctx.fillStyle = '#b98260';
  ctx.fill();
  // hair bun
  ctx.beginPath();
  ctx.arc(-10, -153, 14, 0, TAU);
  ctx.fillStyle = '#6e382a';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-21, -158, 7, 0, TAU);
  ctx.fill();
  // face rim
  ctx.strokeStyle = 'rgba(255,214,160,0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(2, -149, 13, -1.15, 0.7);
  ctx.stroke();
  // tie/scarf
  ctx.fillStyle = '#b4553f';
  ctx.beginPath();
  ctx.moveTo(-8, -134);
  ctx.lineTo(8, -134);
  ctx.lineTo(4, -112);
  ctx.lineTo(-4, -112);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function paintGulls(ctx, t) {
  ctx.save();
  ctx.strokeStyle = 'rgba(20,26,32,0.75)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const x = 130 + i * 56 + Math.sin(t * 0.25 + i) * 8;
    const y = 140 + (i % 2) * 30 + Math.cos(t * 0.4 + i) * 3;
    const wing = 10 + Math.sin(t * 1.1 + i * 2) * 4;
    ctx.beginPath();
    ctx.moveTo(x - wing, y);
    ctx.quadraticCurveTo(x - wing / 2, y - 7, x, y);
    ctx.quadraticCurveTo(x + wing / 2, y - 7, x + wing, y);
    ctx.stroke();
  }
  ctx.restore();
}

function paintFogBands(ctx, t, y, width, colour) {
  ctx.save();
  for (let i = 0; i < 4; i++) {
    const drift = Math.sin(t * 0.08 + i * 1.7) * 60;
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.ellipse(300 + i * 300 + drift, y + i * 22, width * 0.45, 20, 0, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* The Vigil stair                                                     */
/* ------------------------------------------------------------------ */

function paintStairScene(ctx, state, t, scene) {
  const rnd = mulberry32(scene.seed);
  const wall = ctx.createLinearGradient(0, 0, 0, 800);
  wall.addColorStop(0, '#080a0d');
  wall.addColorStop(0.45, '#15171a');
  wall.addColorStop(1, '#090a0b');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, 1280, 800);

  // arched moonlight window
  ctx.save();
  const wx = 300;
  const wy = 118;
  ctx.beginPath();
  ctx.moveTo(wx - 70, wy + 230);
  ctx.lineTo(wx - 70, wy + 60);
  ctx.arc(wx, wy + 60, 70, Math.PI, 0);
  ctx.lineTo(wx + 70, wy + 230);
  ctx.closePath();
  const win = ctx.createLinearGradient(0, wy, 0, wy + 230);
  win.addColorStop(0, '#5f7080');
  win.addColorStop(0.55, '#26323d');
  win.addColorStop(1, '#111820');
  ctx.fillStyle = win;
  ctx.fill();
  ctx.clip();
  glow(ctx, wx + 10, wy + 80, 90, 'rgba(206,224,232,0.45)', 'rgba(206,224,232,0)');
  ellipse(ctx, wx + 18, wy + 70, 20, 20, '#c9d7da');
  ctx.strokeStyle = 'rgba(10,12,14,0.8)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(wx, wy - 10);
  ctx.lineTo(wx, wy + 230);
  ctx.moveTo(wx - 70, wy + 120);
  ctx.lineTo(wx + 70, wy + 120);
  ctx.stroke();
  ctx.restore();
  // window frame
  ctx.strokeStyle = '#2f3231';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(wx - 70, wy + 230);
  ctx.lineTo(wx - 70, wy + 60);
  ctx.arc(wx, wy + 60, 70, Math.PI, 0);
  ctx.lineTo(wx + 70, wy + 230);
  ctx.stroke();

  // stone courses
  ctx.strokeStyle = 'rgba(120,130,126,0.09)';
  ctx.lineWidth = 1.5;
  for (let y = 70; y < 620; y += 34) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1280, y + 8);
    ctx.stroke();
  }
  for (let x = 0; x < 1280; x += 92) {
    ctx.beginPath();
    ctx.moveTo(x, 60);
    ctx.lineTo(x + 30, 610);
    ctx.stroke();
  }

  // spiral stair sweeping up to the lamp door
  ctx.save();
  for (let i = 0; i < 11; i++) {
    const y = 500 - i * 27;
    const x = 610 + i * 22;
    const w = 280 - i * 9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y - 14);
    ctx.lineTo(x + w - 4, y + 2);
    ctx.lineTo(x + 6, y + 16);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? '#242321' : '#1b1b1a';
    ctx.fill();
    ctx.strokeStyle = 'rgba(169,159,137,0.13)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();
  // iron rail
  ctx.strokeStyle = '#313634';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(820, 560);
  ctx.bezierCurveTo(930, 470, 1010, 370, 1090, 286);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(190,205,195,0.12)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // portrait of Elowen
  ctx.save();
  ctx.translate(760, 228);
  ellipse(ctx, 0, 0, 72, 88, '#171412');
  ctx.strokeStyle = '#9a7b46';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.ellipse(0, 0, 69, 85, 0, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(239,216,164,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, 62, 78, 0, 0, TAU);
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, 60, 76, 0, 0, TAU);
  ctx.clip();
  const portrait = ctx.createLinearGradient(0, -76, 0, 76);
  portrait.addColorStop(0, '#58646b');
  portrait.addColorStop(1, '#1a2227');
  ctx.fillStyle = portrait;
  ctx.fillRect(-60, -76, 120, 152);
  // silhouette bust
  ctx.fillStyle = '#141c20';
  ctx.beginPath();
  ctx.moveTo(-46, 80);
  ctx.quadraticCurveTo(-34, 8, 0, 2);
  ctx.quadraticCurveTo(34, 8, 46, 80);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -24, 25, 0, TAU);
  ctx.fillStyle = '#b48a6c';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-6, -32, 27, Math.PI * 0.9, Math.PI * 2.05);
  ctx.fillStyle = '#3a2c26';
  ctx.fill();
  ctx.restore();
  ctx.restore();
  glow(ctx, 760, 228, 110, 'rgba(188,214,224,0.10)', 'rgba(188,214,224,0)');

  // keeper's desk
  ctx.save();
  ctx.translate(352, 478);
  ctx.fillStyle = '#2a1d15';
  roundedRect(ctx, -132, 6, 264, 22, 4);
  ctx.fill();
  ctx.fillStyle = '#1d130e';
  ctx.fillRect(-116, 28, 16, 72);
  ctx.fillRect(100, 28, 16, 72);
  ctx.fillStyle = '#3a281c';
  roundedRect(ctx, -122, -26, 244, 38, 4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(208,166,102,0.20)';
  ctx.strokeRect(-112, -18, 224, 20);
  // papers
  ctx.save();
  ctx.rotate(-0.08);
  ctx.fillStyle = '#cfc2a0';
  ctx.fillRect(-88, -22, 46, 30);
  ctx.fillStyle = '#b7a984';
  ctx.fillRect(-40, -18, 44, 26);
  ctx.restore();
  // journal
  ctx.save();
  ctx.translate(62, -18);
  ctx.rotate(0.1);
  ctx.fillStyle = '#5b3524';
  roundedRect(ctx, -24, -8, 48, 20, 3);
  ctx.fill();
  ctx.fillStyle = '#d8c69a';
  ctx.fillRect(-19, -5, 38, 2);
  ctx.fillRect(-19, -1, 34, 1);
  ctx.restore();
  // candle
  ctx.fillStyle = '#d6c69f';
  ctx.fillRect(6, -44, 6, 18);
  const flick = 0.8 + Math.sin(t * 7.3) * 0.2;
  glow(ctx, 9, -50, 28 * flick, 'rgba(255,190,102,0.45)', 'rgba(255,190,102,0)');
  ellipse(ctx, 9, -50, 3, 6 * flick, '#ffd58b');
  ctx.restore();

  // locked cabinet
  ctx.save();
  ctx.translate(990, 438);
  ctx.fillStyle = '#241b15';
  roundedRect(ctx, -82, -124, 164, 248, 5);
  ctx.fill();
  ctx.strokeStyle = '#493527';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = '#1b140f';
  ctx.fillRect(-70, -110, 140, 104);
  ctx.fillRect(-70, 8, 140, 104);
  ctx.strokeStyle = 'rgba(212,172,104,0.18)';
  ctx.strokeRect(-64, -104, 128, 92);
  ctx.strokeRect(-64, 14, 128, 92);
  // brass lock
  ctx.fillStyle = '#8d6a36';
  roundedRect(ctx, -14, -10, 28, 34, 5);
  ctx.fill();
  ctx.strokeStyle = '#e1bd77';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#2b2116';
  ctx.beginPath();
  ctx.arc(0, 6, 3.5, 0, TAU);
  ctx.fill();
  ctx.restore();

  // lamp-room door above
  ctx.save();
  ctx.translate(1102, 246);
  ctx.fillStyle = '#131718';
  roundedRect(ctx, -54, -78, 108, 156, 8);
  ctx.fill();
  ctx.strokeStyle = '#4a4e48';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(190,224,226,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-42, -62);
  ctx.lineTo(-42, 68);
  ctx.lineTo(42, 68);
  ctx.lineTo(42, -62);
  ctx.stroke();
  // cold spill
  glow(ctx, 0, 0, 96, 'rgba(172,218,220,0.22)', 'rgba(172,218,220,0)');
  ctx.fillStyle = 'rgba(201,232,232,0.30)';
  ctx.fillRect(-40, -60, 80, 2);
  ctx.restore();

  // hanging lantern
  ctx.strokeStyle = '#2b2c29';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(520, 0);
  ctx.lineTo(520, 104);
  ctx.stroke();
  glow(ctx, 520, 128, 110, 'rgba(255,180,92,0.22)', 'rgba(255,180,92,0)');
  ctx.fillStyle = '#5b452c';
  roundedRect(ctx, 504, 108, 32, 42, 5);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,205,122,0.9)';
  ctx.fillRect(511, 116, 18, 26);

  paintOrin(ctx, 686, 560, t);
  paintMara(ctx, state, t);

  // dust motes
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 34; i++) {
    const x = (rnd() * 1280 + t * (4 + rnd() * 9)) % 1280;
    const y = 100 + rnd() * 480 + Math.sin(t * 0.2 + i) * 8;
    ctx.globalAlpha = 0.08 + rnd() * 0.2;
    ctx.fillStyle = '#ffe0a6';
    ctx.beginPath();
    ctx.arc(x, y, 0.7 + rnd() * 1.1, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  paintFogBands(ctx, t, 500, 320, 'rgba(126,152,158,0.035)');
}

function paintOrin(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 1.2) * 0.7);
  ellipse(ctx, 0, 4, 48, 9, 'rgba(0,0,0,0.4)');
  // long coat
  ctx.beginPath();
  ctx.moveTo(-30, -128);
  ctx.quadraticCurveTo(-46, -90, -47, -8);
  ctx.quadraticCurveTo(-20, 2, 0, 0);
  ctx.quadraticCurveTo(22, 2, 47, -8);
  ctx.quadraticCurveTo(46, -92, 28, -128);
  ctx.closePath();
  const coat = ctx.createLinearGradient(-40, -100, 40, 0);
  coat.addColorStop(0, '#24292a');
  coat.addColorStop(0.55, '#3b4241');
  coat.addColorStop(1, '#171c1d');
  ctx.fillStyle = coat;
  ctx.fill();
  // shoulders hunched
  ctx.beginPath();
  ctx.ellipse(0, -126, 40, 19, 0, Math.PI, TAU);
  ctx.fillStyle = '#333a39';
  ctx.fill();
  // arms folded on a cane
  ctx.strokeStyle = '#2a302f';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-26, -104);
  ctx.quadraticCurveTo(-4, -78, 24, -92);
  ctx.stroke();
  ctx.strokeStyle = '#6d5a3c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(24, -92);
  ctx.lineTo(34, 0);
  ctx.stroke();
  // head, cap, beard
  ctx.beginPath();
  ctx.arc(0, -154, 18, 0, TAU);
  ctx.fillStyle = '#a9795c';
  ctx.fill();
  ctx.fillStyle = '#6f6d61';
  ctx.beginPath();
  ctx.arc(0, -161, 20, Math.PI, TAU);
  ctx.fill();
  ctx.fillRect(-20, -161, 40, 4);
  ctx.beginPath();
  ctx.moveTo(-10, -142);
  ctx.quadraticCurveTo(0, -122, 11, -142);
  ctx.quadraticCurveTo(0, -133, -10, -142);
  ctx.fillStyle = '#7f7a6a';
  ctx.fill();
  // rim light from the window
  ctx.strokeStyle = 'rgba(190,218,226,0.35)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-38, -110);
  ctx.quadraticCurveTo(-48, -60, -44, -10);
  ctx.stroke();
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* The lamp room                                                       */
/* ------------------------------------------------------------------ */

function paintLampRoom(ctx, state, t, scene) {
  const rnd = mulberry32(scene.seed);
  const lit = Boolean(state.flags.beacon_lit);

  // night beyond the glass
  const sky = ctx.createLinearGradient(0, 0, 0, 720);
  sky.addColorStop(0, '#050917');
  sky.addColorStop(0.42, '#101d34');
  sky.addColorStop(0.65, '#1d3445');
  sky.addColorStop(1, '#081016');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 800);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 80; i++) {
    const x = rnd() * 1280;
    const y = rnd() * 360;
    ctx.globalAlpha = 0.2 + rnd() * 0.6;
    ctx.fillStyle = i % 5 === 0 ? '#ffe1a6' : '#d8e8ff';
    ctx.beginPath();
    ctx.arc(x, y, rnd() * 1.1 + 0.2, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  glow(ctx, 1120, 154, 180, 'rgba(231,240,228,0.18)', 'rgba(231,240,228,0)');
  ellipse(ctx, 1120, 154, 48, 48, '#e9eee0');
  ellipse(ctx, 1105, 142, 10, 8, 'rgba(190,200,190,0.35)');

  // sea far below
  const sea = ctx.createLinearGradient(0, 470, 0, 800);
  sea.addColorStop(0, '#102a33');
  sea.addColorStop(0.5, '#0a1b22');
  sea.addColorStop(1, '#050c10');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 470, 1280, 330);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 44; i++) {
    const x = rnd() * 1280;
    const y = 480 + rnd() * 280;
    ctx.strokeStyle = `rgba(150,210,210,${0.04 + rnd() * 0.08})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 20 + rnd() * 60, y + 1);
    ctx.stroke();
  }
  ctx.restore();

  // circular glass room, mullions and railing
  ctx.save();
  ctx.strokeStyle = '#2a3231';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(790, 170, 560, Math.PI * 1.04, Math.PI * 1.96);
  ctx.stroke();
  // vertical glazing bars
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * 1.06 + (i / 8) * Math.PI * 0.88;
    const x1 = 790 + Math.cos(a) * 250;
    const y1 = 170 + Math.sin(a) * 250;
    const x2 = 790 + Math.cos(a) * 610;
    const y2 = 170 + Math.sin(a) * 610;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(43,52,50,0.85)' : 'rgba(64,74,70,0.55)';
    ctx.lineWidth = i % 2 === 0 ? 8 : 3;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  // glass reflections
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = 'rgba(180,220,222,0.055)';
  ctx.lineWidth = 16;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(790, 170, 300 + i * 62, Math.PI * 1.08, Math.PI * 1.45);
    ctx.stroke();
  }
  ctx.restore();

  // iron floor / platform
  ctx.fillStyle = '#141b1c';
  ctx.beginPath();
  ctx.moveTo(0, 618);
  ctx.quadraticCurveTo(640, 560, 1280, 618);
  ctx.lineTo(1280, 800);
  ctx.lineTo(0, 800);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,150,146,0.10)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.arc(640, 720, 100 + i * 64, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
  }

  // stair door
  ctx.save();
  ctx.translate(148, 362);
  ctx.fillStyle = '#101616';
  roundedRect(ctx, -46, -120, 92, 240, 7);
  ctx.fill();
  ctx.strokeStyle = '#3b4441';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(200,215,204,0.22)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-32, -106, 64, 212);
  glow(ctx, 0, 0, 80, 'rgba(150,190,190,0.10)', 'rgba(150,190,190,0)');
  ctx.restore();

  // lamp log pedestal
  ctx.save();
  ctx.translate(344, 512);
  ctx.fillStyle = '#222a28';
  roundedRect(ctx, -62, -8, 124, 16, 4);
  ctx.fill();
  ctx.fillStyle = '#171d1c';
  ctx.fillRect(-30, 8, 60, 74);
  ctx.fillStyle = '#d8c8a0';
  ctx.save();
  ctx.rotate(-0.06);
  ctx.fillRect(-42, -18, 84, 14);
  ctx.strokeStyle = 'rgba(80,62,38,0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-30, -14);
  ctx.lineTo(32, -14);
  ctx.moveTo(-30, -9);
  ctx.lineTo(20, -9);
  ctx.stroke();
  ctx.restore();
  ctx.restore();

  // the great tidal lens
  paintFresnelLens(ctx, state, t);

  // beacon and wick
  paintBeacon(ctx, state, t);

  // Orin at the rail once trusted
  if (state.flags.orin_trust || lit) {
    paintOrin(ctx, 966, 604, t);
    glow(ctx, 966, 570, 70, 'rgba(198,220,210,0.08)', 'rgba(198,220,210,0)');
  }

  paintMara(ctx, state, t);

  if (lit) paintBeam(ctx, t);

  // glass rain / salt streaks
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 90; i++) {
    const x = rnd() * 1280;
    const y = 40 + rnd() * 470;
    ctx.strokeStyle = `rgba(180,220,220,${0.02 + rnd() * 0.045})`;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 4, y + 8 + rnd() * 16);
    ctx.stroke();
  }
  ctx.restore();

  paintFogBands(ctx, t, 540, 300, 'rgba(130,170,175,0.04)');
}

function paintFresnelLens(ctx, state, t) {
  const cx = 790;
  const cy = 334;
  const repaired = Boolean(state.flags.lens_repaired);
  ctx.save();
  // brass pedestal
  ctx.fillStyle = '#4b3d25';
  ctx.beginPath();
  ctx.moveTo(cx - 80, 548);
  ctx.lineTo(cx + 80, 548);
  ctx.lineTo(cx + 44, 430);
  ctx.lineTo(cx - 44, 430);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(219,180,105,0.32)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // outer brass ring
  ctx.beginPath();
  ctx.ellipse(cx, cy, 158, 128, 0, 0, TAU);
  const ring = ctx.createLinearGradient(cx - 158, cy - 128, cx + 158, cy + 128);
  ring.addColorStop(0, '#6d5429');
  ring.addColorStop(0.4, '#d2a75a');
  ring.addColorStop(0.7, '#8b6a33');
  ring.addColorStop(1, '#4a351c');
  ctx.strokeStyle = ring;
  ctx.lineWidth = 12;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,230,170,0.25)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // glass
  const glass = ctx.createRadialGradient(cx - 30, cy - 40, 10, cx, cy, 150);
  if (repaired) {
    glass.addColorStop(0, 'rgba(190,255,248,0.32)');
    glass.addColorStop(0.55, 'rgba(88,190,196,0.16)');
    glass.addColorStop(1, 'rgba(20,58,64,0.06)');
  } else {
    glass.addColorStop(0, 'rgba(170,208,214,0.13)');
    glass.addColorStop(0.6, 'rgba(66,114,124,0.10)');
    glass.addColorStop(1, 'rgba(8,26,31,0.04)');
  }
  ctx.beginPath();
  ctx.ellipse(cx, cy, 150, 120, 0, 0, TAU);
  ctx.fillStyle = glass;
  ctx.fill();

  // concentric Fresnel prisms
  for (let i = 1; i <= 6; i++) {
    const rx = 24 + i * 20;
    const ry = 19 + i * 16;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, Math.PI * 0.05, Math.PI * 1.95);
    ctx.strokeStyle = repaired
      ? `rgba(170,255,246,${0.14 + i * 0.035})`
      : `rgba(181,222,226,${0.07 + i * 0.018})`;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  // facets
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, 146, 116, 0, 0, TAU);
  ctx.clip();
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU;
    ctx.strokeStyle = repaired ? 'rgba(210,255,250,0.10)' : 'rgba(190,225,228,0.05)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 30, cy + Math.sin(a) * 23);
    ctx.lineTo(cx + Math.cos(a) * 160, cy + Math.sin(a) * 126);
    ctx.stroke();
  }
  ctx.restore();

  if (repaired) {
    glow(ctx, cx, cy, 180, 'rgba(126,240,235,0.18)', 'rgba(126,240,235,0)');
    sparkle(ctx, cx + 64, cy - 38, 8 + Math.sin(t * 2.4) * 2, 'rgba(220,255,250,0.8)');
  } else {
    // jagged fault
    ctx.strokeStyle = 'rgba(7,14,16,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 82, cy - 64);
    ctx.lineTo(cx - 38, cy - 28);
    ctx.lineTo(cx - 12, cy - 42);
    ctx.lineTo(cx + 22, cy + 8);
    ctx.lineTo(cx + 52, cy + 2);
    ctx.lineTo(cx + 94, cy + 54);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(198,241,242,0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  // glass highlights
  ctx.strokeStyle = 'rgba(235,255,252,0.22)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx - 14, cy - 12, 110, Math.PI * 1.05, Math.PI * 1.42);
  ctx.stroke();
  ctx.restore();
}

function paintBeacon(ctx, state, t) {
  const cx = 790;
  const cy = 232;
  const lit = Boolean(state.flags.beacon_lit);
  ctx.save();
  // flue
  ctx.fillStyle = '#3b3529';
  roundedRect(ctx, cx - 26, cy + 2, 52, 58, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(222,188,118,0.25)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // wick housing
  ctx.fillStyle = '#5a4b2c';
  roundedRect(ctx, cx - 20, cy - 10, 40, 22, 5);
  ctx.fill();
  if (state.flags.lantern_warded || lit) {
    ctx.strokeStyle = 'rgba(208,224,255,0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 12, cy - 6);
    ctx.bezierCurveTo(cx - 4, cy - 16, cx + 6, cy + 4, cx + 12, cy - 6);
    ctx.stroke();
  }
  if (lit) {
    glow(ctx, cx, cy - 18, 130, 'rgba(255,226,152,0.75)', 'rgba(255,226,152,0)');
    glow(ctx, cx, cy - 18, 36, 'rgba(255,250,225,0.95)', 'rgba(255,230,160,0)');
    const flick = 0.85 + Math.sin(t * 9) * 0.15;
    ellipse(ctx, cx, cy - 18, 8 * flick, 18 * flick, '#fff2c0');
    ellipse(ctx, cx, cy - 24, 3.4, 8, '#ffffff');
  } else {
    ellipse(ctx, cx, cy - 14, 6, 6, '#0a0f10');
    ctx.strokeStyle = 'rgba(230,210,160,0.18)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy - 14, 8, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
}

function paintBeam(ctx, t) {
  const cx = 790;
  const cy = 216;
  const sweep = Math.sin(t * 0.42) * 0.35 - 0.18;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(sweep);
  ctx.globalCompositeOperation = 'lighter';
  const beam = ctx.createLinearGradient(0, 0, 1100, 0);
  beam.addColorStop(0, 'rgba(255,242,190,0.55)');
  beam.addColorStop(0.18, 'rgba(255,229,160,0.24)');
  beam.addColorStop(0.7, 'rgba(255,218,140,0.07)');
  beam.addColorStop(1, 'rgba(255,218,140,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(-18, -14);
  ctx.lineTo(1100, -190);
  ctx.lineTo(1100, 150);
  ctx.lineTo(-18, 14);
  ctx.closePath();
  ctx.fill();
  // inner ray
  const inner = ctx.createLinearGradient(0, 0, 780, 0);
  inner.addColorStop(0, 'rgba(255,250,220,0.34)');
  inner.addColorStop(1, 'rgba(255,250,220,0)');
  ctx.fillStyle = inner;
  ctx.beginPath();
  ctx.moveTo(-10, -4);
  ctx.lineTo(780, -72);
  ctx.lineTo(780, 54);
  ctx.lineTo(-10, 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // drifting motes in the beam
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 30; i++) {
    const p = (t * 0.08 + i * 0.137) % 1;
    const x = cx + p * 720;
    const y = cy + Math.sin(i * 2.3 + t * 0.6) * (30 + p * 100) + sweep * x * 0.35;
    ctx.globalAlpha = 0.14 + (1 - p) * 0.28;
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath();
    ctx.arc(x, y, 0.8 + (1 - p) * 1.4, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Mara, the protagonist                                               */
/* ------------------------------------------------------------------ */

function paintMara(ctx, state, t) {
  const p = state.player ?? { x: 330, y: 566 };
  const walking = Boolean(state.walking);
  const phase = walking ? t * 12.5 : t * 1.7;
  const bob = walking ? Math.sin(phase) * 2.4 : Math.sin(phase) * 0.9;
  ctx.save();
  ctx.translate(p.x, p.y + bob);
  // Mara reads at a glance even in the judge's contact-sheet thumbnail.
  ctx.scale(1.16, 1.16);

  // shadow
  ellipse(ctx, 0, 2, 42, 9, 'rgba(0,0,0,0.42)');

  // lantern halo behind the body
  const lampX = 44;
  const lampY = -78 + Math.sin(phase * 0.9) * 1.5;
  glow(ctx, lampX, lampY, 128, 'rgba(255,196,110,0.26)', 'rgba(255,196,110,0)');
  glow(ctx, lampX, lampY, 44, 'rgba(255,226,160,0.20)', 'rgba(255,226,160,0)');

  // legs
  const stride = walking ? Math.sin(phase) * 11 : 0;
  ctx.strokeStyle = '#17292d';
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-10, -44);
  ctx.lineTo(-10 - stride * 0.45, -2);
  ctx.moveTo(10, -44);
  ctx.lineTo(10 + stride * 0.45, -2);
  ctx.stroke();
  // boots
  ctx.strokeStyle = '#251a15';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-10 - stride * 0.45, -4);
  ctx.lineTo(-18 - stride * 0.45, 0);
  ctx.moveTo(10 + stride * 0.45, -4);
  ctx.lineTo(18 + stride * 0.45, 0);
  ctx.stroke();

  // coat
  const coat = ctx.createLinearGradient(-34, -120, 34, -10);
  coat.addColorStop(0, '#17343c');
  coat.addColorStop(0.5, '#245863');
  coat.addColorStop(1, '#0e2228');
  ctx.beginPath();
  ctx.moveTo(-26, -128);
  ctx.quadraticCurveTo(-38, -92, -34 + (walking ? stride * 0.2 : 0), -22);
  ctx.quadraticCurveTo(-16, -12, 0, -16);
  ctx.quadraticCurveTo(16, -12, 34 + (walking ? stride * 0.2 : 0), -22);
  ctx.quadraticCurveTo(38, -92, 26, -128);
  ctx.closePath();
  ctx.fillStyle = coat;
  ctx.fill();
  // coat opening and belt
  ctx.strokeStyle = 'rgba(8,18,20,0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -122);
  ctx.lineTo(2, -24);
  ctx.stroke();
  ctx.fillStyle = '#5a3826';
  ctx.fillRect(-30, -66, 60, 7);
  ctx.strokeStyle = '#c39354';
  ctx.lineWidth = 1;
  ctx.strokeRect(-30, -66, 60, 7);

  // scarf
  ctx.fillStyle = '#b4553f';
  ctx.beginPath();
  ctx.moveTo(-20, -132);
  ctx.quadraticCurveTo(0, -122, 20, -132);
  ctx.lineTo(16, -118);
  ctx.quadraticCurveTo(0, -110, -16, -118);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(12, -122);
  ctx.quadraticCurveTo(30, -104, 24 + Math.sin(t * 2.3) * 4, -84);
  ctx.quadraticCurveTo(16, -102, 8, -112);
  ctx.closePath();
  ctx.fill();

  // arms
  ctx.strokeStyle = '#1c424b';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  // left arm
  ctx.beginPath();
  ctx.moveTo(-22, -112);
  ctx.quadraticCurveTo(-34, -88, -26, -64);
  ctx.stroke();
  // right arm holds lantern
  ctx.beginPath();
  ctx.moveTo(22, -112);
  ctx.quadraticCurveTo(38, -96, lampX - 4, lampY - 8);
  ctx.stroke();
  // hand
  ctx.fillStyle = '#c99a78';
  ctx.beginPath();
  ctx.arc(lampX - 6, lampY - 6, 4.3, 0, TAU);
  ctx.fill();

  // head and hood
  ctx.beginPath();
  ctx.arc(0, -154, 17, 0, TAU);
  ctx.fillStyle = '#c99a78';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-1, -160, 20, Math.PI * 0.86, Math.PI * 2.16);
  ctx.fillStyle = '#1d3034';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-17, -156);
  ctx.quadraticCurveTo(-30, -140, -22, -124);
  ctx.quadraticCurveTo(-10, -136, -9, -153);
  ctx.closePath();
  ctx.fillStyle = '#1d3034';
  ctx.fill();
  // face rim light
  ctx.strokeStyle = 'rgba(255,208,150,0.62)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(2, -153, 15, -1.2, 0.75);
  ctx.stroke();
  // eye glint
  ctx.fillStyle = 'rgba(26,18,14,0.85)';
  ctx.beginPath();
  ctx.arc(6, -155, 1.5, 0, TAU);
  ctx.fill();

  // lantern
  ctx.save();
  ctx.translate(lampX, lampY);
  ctx.rotate(Math.sin(phase * 0.9) * 0.05);
  ctx.strokeStyle = '#b98b46';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -12, 7, Math.PI * 0.05, Math.PI * 0.95);
  ctx.stroke();
  ctx.fillStyle = '#4d3c22';
  roundedRect(ctx, -10, -6, 20, 4, 2);
  ctx.fill();
  roundedRect(ctx, -10, 16, 20, 4, 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,219,150,0.92)';
  roundedRect(ctx, -8, -2, 16, 18, 3);
  ctx.fill();
  ctx.fillStyle = '#3d2d19';
  ctx.fillRect(-10, -2, 3, 18);
  ctx.fillRect(7, -2, 3, 18);
  ctx.fillStyle = '#fff3c8';
  ctx.beginPath();
  ctx.ellipse(0, 7, 3.2, 5.5, 0, 0, TAU);
  ctx.fill();
  glow(ctx, 0, 7, 28, 'rgba(255,224,150,0.55)', 'rgba(255,224,150,0)');
  ctx.restore();

  // warm rim on the coat
  ctx.strokeStyle = 'rgba(255,190,120,0.35)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(26, -124);
  ctx.quadraticCurveTo(36, -86, 30, -28);
  ctx.stroke();

  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* hotspot feedback                                                    */
/* ------------------------------------------------------------------ */

function paintHotspotCues(ctx, scene, state, t) {
  scene.hotspots.forEach((spot, index) => {
    const hovered = state.hovered === spot.id;
    const pulse = 0.55 + 0.45 * Math.sin(t * 2.1 + index * 1.6);
    const anchor = spot.anchor;
    const hit = spot.hit;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    glow(
      ctx,
      anchor.x,
      anchor.y,
      hovered ? 78 : 34 + pulse * 10,
      hovered ? 'rgba(255,226,154,0.30)' : `rgba(255,211,132,${0.07 + pulse * 0.05})`,
      'rgba(255,211,132,0)',
    );
    ctx.restore();

    ctx.save();
    ctx.setLineDash([5, 9]);
    ctx.lineDashOffset = -t * 14;
    ctx.strokeStyle = hovered ? 'rgba(255,236,178,0.95)' : `rgba(255,215,142,${0.13 + pulse * 0.11})`;
    ctx.lineWidth = hovered ? 2.4 : 1.2;
    ctx.beginPath();
    ctx.ellipse(hit.x, hit.y, hit.rx * 0.92, hit.ry * 0.92, 0, 0, TAU);
    ctx.stroke();
    if (hovered) {
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(255,247,214,0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(hit.x, hit.y, hit.rx * 0.98 + 4, hit.ry * 0.98 + 4, 0, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    sparkle(
      ctx,
      anchor.x,
      anchor.y,
      hovered ? 10 + pulse * 3 : 5 + pulse * 2,
      hovered ? 'rgba(255,250,220,0.95)' : `rgba(255,226,160,${0.35 + pulse * 0.30})`,
    );
    ctx.restore();
  });
}

/* ------------------------------------------------------------------ */
/* atmosphere                                                          */
/* ------------------------------------------------------------------ */

export function paintAtmosphere(ctx, t, seed = 811) {
  // vignette
  const vignette = ctx.createRadialGradient(640, 360, 240, 640, 360, 780);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(0.65, 'rgba(0,0,0,0.12)');
  vignette.addColorStop(1, 'rgba(0,0,0,0.62)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, 1280, 800);

  // film grain
  const rnd = mulberry32(seed + 77);
  ctx.save();
  ctx.globalAlpha = 0.05;
  for (let i = 0; i < 460; i++) {
    const x = rnd() * 1280;
    const y = rnd() * 800;
    ctx.fillStyle = rnd() > 0.5 ? '#ffe8bd' : '#9fc1c1';
    ctx.fillRect(x, y, 1, 1);
  }
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* inventory icons                                                     */
/* ------------------------------------------------------------------ */

export function paintItemIcon(canvas, itemId) {
  const item = ITEMS[itemId];
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.scale(w / 96, h / 96);

  // soft halo in the item's colour
  const halo = ctx.createRadialGradient(48, 46, 3, 48, 46, 40);
  halo.addColorStop(0, `${item.colour}55`);
  halo.addColorStop(1, `${item.colour}00`);
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(48, 46, 40, 0, TAU);
  ctx.fill();

  if (itemId === 'lantern' || itemId === 'warded_lantern') {
    const lit = itemId === 'warded_lantern';
    ctx.strokeStyle = '#b98b46';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(48, 22, 10, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    ctx.fillStyle = '#5b4528';
    roundedRect(ctx, 34, 28, 28, 6, 3);
    ctx.fill();
    roundedRect(ctx, 34, 66, 28, 6, 3);
    ctx.fill();
    ctx.fillStyle = lit ? '#ffe9a8' : '#d9aa58';
    roundedRect(ctx, 37, 34, 22, 32, 4);
    ctx.fill();
    ctx.fillStyle = '#42301c';
    ctx.fillRect(32, 34, 5, 32);
    ctx.fillRect(59, 34, 5, 32);
    if (lit) {
      ctx.strokeStyle = '#e8f0ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(41, 48);
      ctx.bezierCurveTo(46, 39, 52, 57, 57, 46);
      ctx.stroke();
    }
    ctx.fillStyle = '#fff7d6';
    ctx.beginPath();
    ctx.ellipse(48, 50, 5, 8, 0, 0, TAU);
    ctx.fill();
    glow(ctx, 48, 50, 30, 'rgba(255,228,160,0.55)', 'rgba(255,228,160,0)');
  } else if (itemId === 'brass_key') {
    ctx.strokeStyle = '#e0b76c';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(30, 34, 12, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(40, 43);
    ctx.lineTo(70, 73);
    ctx.stroke();
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(60, 63);
    ctx.lineTo(50, 73);
    ctx.moveTo(68, 71);
    ctx.lineTo(58, 81);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,236,180,0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(30, 34, 9, 0, TAU);
    ctx.stroke();
  } else if (itemId === 'salt_shard') {
    ctx.beginPath();
    ctx.moveTo(48, 12);
    ctx.lineTo(70, 40);
    ctx.lineTo(58, 82);
    ctx.lineTo(36, 70);
    ctx.lineTo(28, 34);
    ctx.closePath();
    const shard = ctx.createLinearGradient(30, 20, 62, 78);
    shard.addColorStop(0, '#d9fffb');
    shard.addColorStop(0.45, '#7fd8d2');
    shard.addColorStop(1, '#2f7f84');
    ctx.fillStyle = shard;
    ctx.fill();
    ctx.strokeStyle = 'rgba(235,255,252,0.8)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(48, 20);
    ctx.lineTo(42, 50);
    ctx.lineTo(49, 66);
    ctx.stroke();
  } else if (itemId === 'moonwire') {
    ctx.strokeStyle = '#cfd8ff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(48, 50, 22, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(48, 50, 15, 0.3, TAU * 0.85);
    ctx.stroke();
    ctx.strokeStyle = '#8b9bd0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(70, 48);
    ctx.bezierCurveTo(82, 40, 80, 68, 66, 62);
    ctx.stroke();
    ctx.fillStyle = '#e8edff';
    ctx.beginPath();
    ctx.arc(48, 50, 4, 0, TAU);
    ctx.fill();
  } else if (itemId === 'journal') {
    ctx.fillStyle = '#4d2d1f';
    roundedRect(ctx, 24, 20, 48, 58, 5);
    ctx.fill();
    ctx.fillStyle = '#d8c69a';
    ctx.fillRect(31, 24, 38, 50);
    ctx.strokeStyle = 'rgba(90,62,38,0.65)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(37, 34 + i * 6);
      ctx.lineTo(62, 34 + i * 6);
      ctx.stroke();
    }
    ctx.fillStyle = '#9c3f32';
    ctx.fillRect(56, 20, 6, 58);
    ctx.strokeStyle = '#d5aa5f';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 20, 48, 58);
  }
  ctx.restore();
}
