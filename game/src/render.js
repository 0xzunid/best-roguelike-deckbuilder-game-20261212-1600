// render.js — every pixel of Inkfall: the flooded archive backdrop, cards,
// creatures with intent bubbles, the room map and all screens. Canvas
// primitives and glyphs only; no images, fonts or network. Drawing also
// registers click targets into state.hits for input.js.

import { VIEW, CARDS, RELICS, NODE_LABEL, RARITY_COLOR } from './config.js';
import { cardCost, cardName, enemyIntent, living, reachableNodes, deckSummary } from './world.js';

const GLYPH = { nib: '✒', shield: '⛨', drop: '💧', slash: '⚔', twin: '✂', flame: '🔥',
  snow: '❄', shelf: '▦', eye: '👁', note: '♪', siphon: '🩸', wave: '🌊', book: '📕',
  pyre: '♨', riposte: '↩', muse: '✦', wall: '🧱', venom: '☠', note2: '♫', mirror: '🪞',
  heart: '♥', tide: '≋', thorn: '🌵', finale: '§', deluge: '☔', star: '★',
  key: '🗝', seal: '⬣', case: '✎', coin: '◉', lens: '◎', mark: '🔖', gheart: '♡', pouch: '🧂' };
const NODE_ICON = { battle: '⚔', elite: '☠', rest: '🔥', shop: '◉', event: '?', boss: '🌊', treasure: '✦' };
const INK = '#eaf2f8', DIM = '#9db4c8', GOLD = '#ffd166', TEAL = '#2dd4bf', RED = '#fb7185';

export function handRects(count) {
  const w = 148, h = 208, gap = count > 7 ? 98 : count > 5 ? 114 : 134;
  const total = gap * (count - 1) + w;
  const x0 = (VIEW.w - total) / 2;
  return Array.from({ length: count }, (_, i) => ({
    x: x0 + i * gap, y: VIEW.h - h + 14, w, h,
    rot: (i - (count - 1) / 2) * 0.03,
  }));
}
export function enemyPos(i, count) {
  const spread = count === 1 ? [0] : count === 2 ? [-155, 155] : [-265, 0, 265];
  return { x: 880 + (spread[i] || 0), y: 368 };
}
export const nodePos = (node) => ({
  x: 340 + node.col * 150,
  y: 638 - node.row * 50,
});

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function text(ctx, s, x, y, size, color = INK, align = 'center', weight = '700') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}
function wrap(ctx, s, x, y, maxW, size, color, lineH = size + 4) {
  ctx.font = `600 ${size}px Georgia, serif`;
  const words = s.split(' '); const lines = []; let line = '';
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > maxW && line) { lines.push(line); line = word; }
    else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => text(ctx, l, x, y + i * lineH, size, color, 'center', '600'));
  return lines.length;
}
function hit(state, x, y, w, h, action, data = null) {
  state.hits.push({ x, y, w, h, action, data });
}
function button(ctx, state, x, y, w, h, label, action, data = null, opts = {}) {
  const hover = state.mouse.x >= x && state.mouse.x <= x + w && state.mouse.y >= y && state.mouse.y <= y + h;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = opts.disabled ? '#334155' : hover ? '#0f766e' : (opts.fill || '#115e59');
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = opts.disabled ? '#475569' : GOLD; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 20, opts.disabled ? DIM : '#fff');
  ctx.restore();
  if (!opts.disabled) hit(state, x, y, w, h, action, data);
  return hover;
}

function backdrop(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, '#0b2239'); g.addColorStop(0.55, '#0d2f45'); g.addColorStop(1, '#071826');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // archive arches
  ctx.fillStyle = 'rgba(6,24,38,.75)';
  for (let i = 0; i < 7; i++) {
    const x = 40 + i * 185;
    ctx.beginPath();
    ctx.moveTo(x, 560); ctx.lineTo(x, 210); ctx.quadraticCurveTo(x + 62, 110, x + 124, 210);
    ctx.lineTo(x + 124, 560); ctx.lineTo(x + 96, 560); ctx.lineTo(x + 96, 225);
    ctx.quadraticCurveTo(x + 62, 155, x + 28, 225); ctx.lineTo(x + 28, 560);
    ctx.closePath(); ctx.fill();
  }
  // shelves of drowned books
  for (let i = 0; i < 46; i++) {
    const x = (i * 173) % 1240 + 14, y = 150 + ((i * 97) % 300);
    ctx.fillStyle = `hsla(${(i * 47) % 360},45%,${26 + (i % 4) * 5}%,.5)`;
    ctx.fillRect(x, y, 13, 44 + (i % 3) * 8);
  }
  // flood water
  const wg = ctx.createLinearGradient(0, 520, 0, VIEW.h);
  wg.addColorStop(0, 'rgba(20,120,140,.55)'); wg.addColorStop(1, 'rgba(4,40,60,.92)');
  ctx.fillStyle = wg; ctx.fillRect(0, 520, VIEW.w, 200);
  ctx.strokeStyle = 'rgba(125,230,220,.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    const y = 536 + i * 21;
    for (let x = 0; x <= VIEW.w; x += 32) {
      const yy = y + Math.sin(x / 90 + state.time * 1.4 + i) * 3;
      x === 0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // drifting motes / rain of ink
  ctx.fillStyle = 'rgba(200,235,255,.5)';
  for (let i = 0; i < 42; i++) {
    const x = (i * 311 + state.time * (8 + i % 5)) % VIEW.w;
    const y = (i * 173 + state.time * 22) % 520;
    ctx.beginPath(); ctx.arc(x, y, 1.6, 0, 7); ctx.fill();
  }
  const vg = ctx.createRadialGradient(640, 340, 320, 640, 360, 820);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.5)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}

function topBar(ctx, state) {
  ctx.fillStyle = 'rgba(4,20,32,.82)'; ctx.fillRect(0, 0, VIEW.w, 52);
  ctx.strokeStyle = 'rgba(255,209,102,.5)'; ctx.beginPath(); ctx.moveTo(0, 52); ctx.lineTo(VIEW.w, 52); ctx.stroke();
  text(ctx, `♥ ${state.hp}/${state.maxHp}`, 86, 27, 24, state.hp <= 18 ? RED : '#fda4af', 'left');
  // hp bar
  rr(ctx, 196, 18, 150, 16, 8); ctx.fillStyle = '#1e293b'; ctx.fill();
  rr(ctx, 196, 18, 150 * Math.max(0, state.hp / state.maxHp), 16, 8); ctx.fillStyle = '#e11d48'; ctx.fill();
  text(ctx, `◉ ${state.gold}`, 392, 27, 23, GOLD, 'left');
  const floor = state.at ? state.map.byId[state.at].row + 1 : 0;
  text(ctx, floor ? `Room ${floor} / 10` : 'The Drowned Archive', 500, 27, 20, DIM, 'left', '600');
  state.relics.forEach((id, i) => {
    const x = 690 + i * 44;
    ctx.beginPath(); ctx.arc(x, 26, 17, 0, 7);
    ctx.fillStyle = '#134e4a'; ctx.fill(); ctx.strokeStyle = GOLD; ctx.lineWidth = 1.6; ctx.stroke();
    text(ctx, GLYPH[RELICS[id].art] || '✦', x, 27, 18, GOLD);
    if (Math.abs(state.mouse.x - x) < 20 && Math.abs(state.mouse.y - 26) < 20) {
      rr(ctx, x - 110, 58, 220, 52, 8); ctx.fillStyle = 'rgba(4,20,32,.95)'; ctx.fill();
      ctx.strokeStyle = GOLD; ctx.stroke();
      text(ctx, RELICS[id].name, x, 74, 16, GOLD);
      wrap(ctx, RELICS[id].text, x, 94, 205, 13, INK, 15);
    }
  });
  button(ctx, state, 1062, 8, 96, 36, `🂠 Deck ${state.deck.length}`, 'deck', null, { size: 16, fill: '#1e3a4c' });
  button(ctx, state, 1168, 8, 96, 36, state.muted ? '🔇 Muted' : '🔊 Sound', 'mute', null, { size: 16, fill: '#1e3a4c' });
}

export function drawCard(ctx, state, card, x, y, w, h, opts = {}) {
  const def = CARDS[card.id];
  const cost = cardCost(card);
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(opts.rot || 0);
  ctx.translate(-w / 2, -h / 2);
  ctx.shadowColor = opts.selected ? 'rgba(255,209,102,.85)' : 'rgba(0,0,0,.55)';
  ctx.shadowBlur = opts.selected || opts.hover ? 22 : 10; ctx.shadowOffsetY = 5;
  rr(ctx, 0, 0, w, h, 14);
  const g = ctx.createLinearGradient(0, 0, 0, h);
  if (def.type === 'attack') { g.addColorStop(0, '#5b2333'); g.addColorStop(1, '#31121f'); }
  else if (def.type === 'power') { g.addColorStop(0, '#4a2d63'); g.addColorStop(1, '#241335'); }
  else { g.addColorStop(0, '#17475c'); g.addColorStop(1, '#0c2a38'); }
  ctx.fillStyle = g; ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = opts.selected ? GOLD : RARITY_COLOR[def.rarity];
  ctx.lineWidth = opts.selected ? 4 : 2.4; ctx.stroke();
  rr(ctx, 7, 7, w - 14, h - 14, 10);
  ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 1; ctx.stroke();
  // art window
  const artH = h * 0.36;
  rr(ctx, 12, 38, w - 24, artH, 8);
  const ag = ctx.createLinearGradient(0, 38, 0, 38 + artH);
  ag.addColorStop(0, 'rgba(255,240,200,.92)'); ag.addColorStop(1, 'rgba(214,178,110,.92)');
  ctx.fillStyle = ag; ctx.fill();
  text(ctx, GLYPH[def.art] || '✦', w / 2, 40 + artH / 2, Math.min(54, w * 0.42), '#3b2a12');
  // name + cost orb
  text(ctx, cardName(card), w / 2 + 8, 22, w > 150 ? 16.5 : 14.5, '#fff');
  ctx.beginPath(); ctx.arc(20, 20, 17, 0, 7);
  ctx.fillStyle = opts.unaffordable ? '#7f1d1d' : '#0e7490'; ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.4; ctx.stroke();
  text(ctx, String(cost), 20, 21, 21, '#fff');
  text(ctx, def.type.toUpperCase() + (card.upgraded ? ' ★' : ''), w / 2, 46 + artH, 12, GOLD, 'center', '700');
  const body = card.upgraded ? upgradedText(card) : def.text;
  wrap(ctx, body, w / 2, 66 + artH, w - 22, w > 150 ? 14.5 : 13, '#eef6fb', 17);
  if (opts.unaffordable) { rr(ctx, 0, 0, w, h, 14); ctx.fillStyle = 'rgba(2,10,18,.45)'; ctx.fill(); }
  if (opts.key) {
    ctx.beginPath(); ctx.arc(w - 16, h - 16, 12, 0, 7);
    ctx.fillStyle = 'rgba(4,20,32,.85)'; ctx.fill(); ctx.strokeStyle = DIM; ctx.stroke();
    text(ctx, opts.key, w - 16, h - 15, 13, DIM);
  }
  ctx.restore();
}
function upgradedText(card) {
  // swap each printed number for its upgraded counterpart, in text order
  const def = CARDS[card.id];
  const keys = ['dmg', 'block', 'blockPerHand', 'scorch', 'chill', 'exposed', 'draw', 'energy', 'might', 'heal'];
  const pairs = keys.filter((k) => def.fx[k] !== undefined && def.up[k] !== undefined)
    .map((k) => [def.fx[k], def.up[k]]);
  const used = new Set();
  return def.text.replace(/\d+/g, (n) => {
    const i = pairs.findIndex(([from], j) => from === Number(n) && !used.has(j));
    if (i < 0) return n;
    used.add(i);
    return String(pairs[i][1]);
  });
}

function drawHero(ctx, state, x, y) {
  const bob = Math.sin(state.time * 2) * 4;
  ctx.save(); ctx.translate(x, y + bob);
  ctx.fillStyle = 'rgba(0,0,0,.4)';
  ctx.beginPath(); ctx.ellipse(0, 108 - bob, 62, 14, 0, 0, 7); ctx.fill();
  // cloak
  const g = ctx.createLinearGradient(0, -110, 0, 110);
  g.addColorStop(0, '#147d8a'); g.addColorStop(1, '#083344');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, -112); ctx.quadraticCurveTo(58, -70, 52, 30);
  ctx.quadraticCurveTo(66, 92, 44, 108); ctx.lineTo(-46, 108);
  ctx.quadraticCurveTo(-64, 70, -50, 10); ctx.quadraticCurveTo(-56, -72, 0, -112);
  ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.4; ctx.stroke();
  // hood + face
  ctx.beginPath(); ctx.arc(0, -78, 34, 0, 7); ctx.fillStyle = '#0b3b4d'; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -74, 23, 0, 7); ctx.fillStyle = '#f2c99a'; ctx.fill();
  ctx.fillStyle = '#17303d';
  ctx.beginPath(); ctx.arc(-8, -78, 3, 0, 7); ctx.arc(8, -78, 3, 0, 7); ctx.fill();
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, -64, 7, 0.15, Math.PI - 0.15); ctx.stroke();
  // hood point, cloak opening, belt and boots
  ctx.fillStyle = '#0b3b4d';
  ctx.beginPath(); ctx.moveTo(-16, -104); ctx.quadraticCurveTo(8, -140, 34, -112);
  ctx.quadraticCurveTo(10, -102, -16, -104); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,.75)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(0, -44); ctx.lineTo(-6, 104); ctx.stroke();
  ctx.fillStyle = '#78350f'; ctx.fillRect(-40, 34, 82, 13);
  ctx.fillStyle = GOLD; ctx.fillRect(-8, 36, 17, 10);
  ctx.fillStyle = '#1f2937';
  rr(ctx, -38, 102, 30, 13, 5); ctx.fill(); rr(ctx, 12, 102, 30, 13, 5); ctx.fill();
  // hair fringe
  ctx.fillStyle = '#5b3a1e';
  ctx.beginPath(); ctx.arc(0, -84, 22, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
  // scarf + satchel of cards
  ctx.fillStyle = '#e11d48'; rr(ctx, -26, -50, 52, 15, 7); ctx.fill();
  ctx.fillStyle = '#92400e'; rr(ctx, -58, 28, 40, 48, 6); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.strokeRect(-58, 28, 40, 48);
  text(ctx, '🂠', -38, 52, 30, '#fff');
  // lantern arm
  ctx.strokeStyle = '#f2c99a'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(38, -18); ctx.quadraticCurveTo(78, 4, 84, 34); ctx.stroke();
  const glow = ctx.createRadialGradient(86, 58, 2, 86, 58, 74);
  glow.addColorStop(0, 'rgba(255,214,120,.75)'); glow.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(86, 58, 74, 0, 7); ctx.fill();
  ctx.fillStyle = '#78350f'; rr(ctx, 70, 38, 32, 42, 6); ctx.fill();
  ctx.fillStyle = '#fde68a'; rr(ctx, 76, 46, 20, 26, 4); ctx.fill();
  ctx.restore();
}

function drawCreature(ctx, state, e, x, y, big = false) {
  const s = big ? 1.45 : 1;
  const bob = Math.sin(state.time * 2.2 + x) * 5;
  ctx.save(); ctx.translate(x, y + bob); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(0,0,0,.42)';
  ctx.beginPath(); ctx.ellipse(0, 96 - bob, 66, 14, 0, 0, 7); ctx.fill();
  const body = `hsl(${e.hue},52%,34%)`, dark = `hsl(${e.hue},55%,20%)`, lite = `hsl(${e.hue},70%,62%)`;
  const g = ctx.createLinearGradient(0, -110, 0, 100);
  g.addColorStop(0, lite); g.addColorStop(0.45, body); g.addColorStop(1, dark);
  ctx.fillStyle = g; ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 2.4;
  const winged = ['bat', 'wraith'].includes(e.art);
  if (winged) {
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * 26, -34);
      ctx.quadraticCurveTo(dir * 108, -96, dir * 122, -18);
      ctx.quadraticCurveTo(dir * 82, -34, dir * 88, 26);
      ctx.quadraticCurveTo(dir * 50, 2, dir * 34, 34);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }
  if (e.art === 'eel' || e.art === 'leviathan') {
    ctx.beginPath();
    ctx.moveTo(-72, 62); ctx.quadraticCurveTo(-20, -96, 34, -66);
    ctx.quadraticCurveTo(88, -38, 58, 34); ctx.quadraticCurveTo(34, 92, -24, 92);
    ctx.quadraticCurveTo(-84, 92, -72, 62); ctx.fill(); ctx.stroke();
  } else if (e.art === 'crab') {
    ctx.beginPath(); ctx.ellipse(0, 22, 78, 56, 0, 0, 7); ctx.fill(); ctx.stroke();
    for (const dir of [-1, 1]) {
      ctx.beginPath(); ctx.arc(dir * 92, -34, 30, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = dark; ctx.beginPath(); ctx.arc(dir * 104, -48, 15, 0, 7); ctx.fill(); ctx.fillStyle = g;
      ctx.strokeStyle = dark; ctx.lineWidth = 7;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath(); ctx.moveTo(dir * 58, 48 + i * 8);
        ctx.lineTo(dir * (98 + i * 10), 84 + i * 6); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 2.4;
    }
  } else {
    ctx.beginPath();
    ctx.moveTo(0, -104); ctx.quadraticCurveTo(62, -76, 58, 8);
    ctx.quadraticCurveTo(72, 76, 40, 96); ctx.lineTo(-42, 96);
    ctx.quadraticCurveTo(-70, 62, -56, -6); ctx.quadraticCurveTo(-60, -78, 0, -104);
    ctx.fill(); ctx.stroke();
  }
  // horns / crown / helmet by kind
  ctx.fillStyle = dark;
  if (['golem', 'warden', 'knight', 'flood'].includes(e.art)) {
    for (const dir of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(dir * 24, -88); ctx.lineTo(dir * 58, -128); ctx.lineTo(dir * 44, -72);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillRect(-34, -96, 68, 14);
  }
  if (e.art === 'mite' || e.art === 'bat') {
    for (const dir of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(dir * 16, -92); ctx.lineTo(dir * 34, -126); ctx.lineTo(dir * 40, -86);
      ctx.closePath(); ctx.fill();
    }
  }
  // kind-specific accessories, so no two shelves of the archive look alike
  if (e.art === 'scribe' || e.art === 'warden') { // pointed cataloguer's hat
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.moveTo(-40, -84); ctx.lineTo(6, -152); ctx.lineTo(42, -84); ctx.closePath(); ctx.fill();
    ctx.fillRect(-52, -90, 104, 12);
    text(ctx, '✒', 2, -104, 26, GOLD);
  }
  if (e.art === 'flood' || e.art === 'leviathan') { // crown of waves
    ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.arc(i * 25, -100 + Math.abs(i) * 7, 14, Math.PI, 0); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(-62, -96); ctx.quadraticCurveTo(0, -78, 62, -96); ctx.stroke();
    ctx.fillStyle = 'rgba(125,211,252,.8)';
    for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(-54 + i * 18, 66 + (i % 2) * 12, 4, 0, 7); ctx.fill(); }
  }
  if (e.art === 'knight') { // drowned plume + visor slit
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -104); ctx.quadraticCurveTo(38, -140, 66, -116); ctx.stroke();
    ctx.fillStyle = 'rgba(8,20,32,.85)'; rr(ctx, -34, -72, 68, 13, 6); ctx.fill();
  }
  if (e.art === 'golem') { // book-spine ribs
    ctx.strokeStyle = 'rgba(255,230,180,.55)'; ctx.lineWidth = 4;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-44, -18 + i * 26); ctx.lineTo(44, -18 + i * 26); ctx.stroke(); }
  }
  if (e.art === 'eel') { // fin crest
    ctx.fillStyle = lite;
    ctx.beginPath(); ctx.moveTo(-8, -92); ctx.quadraticCurveTo(30, -138, 58, -96);
    ctx.quadraticCurveTo(26, -104, -8, -92); ctx.fill();
  }
  if (e.art === 'mite') { // page-wings
    ctx.fillStyle = 'rgba(255,246,220,.85)';
    for (const dir of [-1, 1]) {
      ctx.save(); ctx.translate(dir * 40, -30); ctx.rotate(dir * -0.5);
      rr(ctx, dir > 0 ? 0 : -58, -16, 58, 34, 5); ctx.fill(); ctx.restore();
    }
  }
  // eyes + maw
  const eyeY = e.art === 'crab' ? -22 : -56;
  for (const dir of [-1, 1]) {
    const glow = ctx.createRadialGradient(dir * 20, eyeY, 1, dir * 20, eyeY, 18);
    glow.addColorStop(0, 'rgba(255,230,150,.95)'); glow.addColorStop(1, 'rgba(255,230,150,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(dir * 20, eyeY, 18, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff7cc'; ctx.beginPath(); ctx.arc(dir * 20, eyeY, 6.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#111827'; ctx.beginPath(); ctx.arc(dir * 20, eyeY, 3, 0, 7); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(10,10,20,.8)'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(0, eyeY + 30, 20, 0.25, Math.PI - 0.25); ctx.stroke();
  ctx.fillStyle = '#fff';
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 11 - 4, eyeY + 42); ctx.lineTo(i * 11 + 4, eyeY + 42); ctx.lineTo(i * 11, eyeY + 54);
    ctx.closePath(); ctx.fill();
  }
  // claws
  ctx.strokeStyle = lite; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (const dir of [-1, 1]) for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.moveTo(dir * 52, 44 + i * 4);
    ctx.quadraticCurveTo(dir * 78, 58 + i * 8, dir * 86, 44 + i * 13); ctx.stroke();
  }
  if (e.flash > 0) {
    ctx.globalAlpha = Math.min(0.75, e.flash);
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.ellipse(0, -4, 68, 102, 0, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function hpBar(ctx, x, y, w, hp, maxHp, block) {
  rr(ctx, x - w / 2, y, w, 19, 9); ctx.fillStyle = 'rgba(2,12,20,.85)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.4; ctx.stroke();
  if (hp > 0) {
    rr(ctx, x - w / 2 + 2, y + 2, (w - 4) * hp / maxHp, 15, 7);
    ctx.fillStyle = hp / maxHp > 0.35 ? '#dc2626' : '#f97316'; ctx.fill();
  }
  text(ctx, `${hp} / ${maxHp}`, x, y + 10, 14.5, '#fff');
  if (block > 0) {
    ctx.beginPath(); ctx.arc(x - w / 2 - 4, y + 9, 16, 0, 7);
    ctx.fillStyle = '#2563eb'; ctx.fill(); ctx.strokeStyle = '#bfdbfe'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, `⛨${block}`, x - w / 2 - 4, y + 10, 13, '#fff');
  }
}
function statusChips(ctx, x, y, items, vertical = false) {
  const list = items.filter(([, v]) => v > 0);
  let cx = vertical ? x : x - (list.length * 86) / 2;
  let cy = y;
  for (const [label, v, color] of list) {
    rr(ctx, cx, cy, 84, 24, 12); ctx.fillStyle = 'rgba(4,20,32,.9)'; ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 1.6; ctx.stroke();
    text(ctx, `${label} ${v}`, cx + 42, cy + 13, 13.5, color);
    if (vertical) cy += 29; else cx += 88;
  }
}
function intentBubble(ctx, state, e, x, y) {
  const move = enemyIntent(e);
  const label = move.kind === 'attack' ? `⚔ ${move.shown}${move.hits > 1 ? ` ×${move.hits}` : ''}`
    : move.kind === 'block' ? `⛨ ${move.val}` : move.kind === 'buff' ? `▲ Might +${move.val}`
    : move.kind === 'heal' ? `♥ Heal ${move.val}` : `☠ Curse ${move.val}`;
  const danger = move.kind === 'attack';
  const pulse = 1 + Math.sin(state.time * 4) * 0.035;
  ctx.save(); ctx.translate(x, y); ctx.scale(pulse, pulse);
  rr(ctx, -72, -22, 144, 44, 22);
  ctx.fillStyle = danger ? 'rgba(127,29,29,.94)' : 'rgba(30,41,59,.94)'; ctx.fill();
  ctx.strokeStyle = danger ? '#fca5a5' : GOLD; ctx.lineWidth = 2.2; ctx.stroke();
  text(ctx, 'INTENT', 0, -13, 10.5, DIM);
  text(ctx, label, 0, 7, 20, danger ? '#fecaca' : GOLD);
  ctx.beginPath(); ctx.moveTo(-9, 22); ctx.lineTo(9, 22); ctx.lineTo(0, 36); ctx.closePath();
  ctx.fillStyle = danger ? 'rgba(127,29,29,.94)' : 'rgba(30,41,59,.94)'; ctx.fill();
  ctx.restore();
}

function drawBattle(ctx, state) {
  const b = state.battle;
  drawHero(ctx, state, 252, 366);
  hpBar(ctx, 252, 488, 190, state.hp, state.maxHp, b.block);
  statusChips(ctx, 252, 514, [['Might', b.might, GOLD], ['Chill', b.chill, '#7dd3fc'], ['Exposed', b.exposed, RED]]);
  text(ctx, 'THE TIDE-CARTOGRAPHER', 252, 472, 15, DIM);
  if (b.powers.length) {
    text(ctx, `✦ Powers: ${b.powers.map((p) => CARDS[p].name).join(' · ')}`, 640, 92, 17, '#c4b5fd');
  }
  const foes = b.enemies;
  foes.forEach((e, i) => {
    const pos = enemyPos(i, foes.length);
    if (e.dead) {
      ctx.globalAlpha = 0.28;
      drawCreature(ctx, state, e, pos.x, pos.y + 30, b.node.type !== 'battle');
      ctx.globalAlpha = 1;
      text(ctx, '✕ slain', pos.x, pos.y - 60, 22, DIM);
      return;
    }
    const targeted = b.selected >= 0;
    if (targeted) {
      ctx.beginPath(); ctx.ellipse(pos.x, pos.y + 96, 88, 20, 0, 0, 7);
      ctx.strokeStyle = GOLD; ctx.lineWidth = 3.4; ctx.stroke();
      text(ctx, '▼ TARGET', pos.x, pos.y - 196, 16, GOLD);
    }
    drawCreature(ctx, state, e, pos.x, pos.y, b.node.type !== 'battle' || foes.length === 1);
    intentBubble(ctx, state, e, pos.x, pos.y - 158);
    text(ctx, e.name, pos.x, pos.y + 122, 17, '#fff');
    hpBar(ctx, pos.x, pos.y + 136, 196, e.hp, e.maxHp, e.block);
    statusChips(ctx, pos.x + 104, pos.y - 52, [['Scorch', e.scorch, '#fb923c'], ['Chill', e.chill, '#7dd3fc'],
      ['Exposed', e.exposed, RED], ['Might', e.might, GOLD]], true);
    hit(state, pos.x - 92, pos.y - 150, 184, 300, 'enemy', i);
  });
  // energy orb
  const ex = 118, ey = 622;
  const eg = ctx.createRadialGradient(ex - 12, ey - 14, 4, ex, ey, 52);
  eg.addColorStop(0, '#a5f3fc'); eg.addColorStop(0.55, '#0891b2'); eg.addColorStop(1, '#164e63');
  ctx.beginPath(); ctx.arc(ex, ey, 50, 0, 7); ctx.fillStyle = eg; ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3.4; ctx.stroke();
  text(ctx, `${b.energy}/${b.maxEnergy + (b.powers.includes('tide') ? 1 : 0)}`, ex, ey - 6, 32, '#fff');
  text(ctx, 'ENERGY', ex, ey + 24, 13, '#cffafe');
  // piles: deck / discard / exhaust
  const pile = (x, label, n, color) => {
    rr(ctx, x, 586, 62, 84, 9); ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1.6; ctx.stroke();
    text(ctx, '🂠', x + 31, 616, 34, '#fff');
    text(ctx, String(n), x + 31, 646, 20, '#fff');
    text(ctx, label, x + 31, 682, 12.5, DIM);
  };
  pile(196, 'DECK', b.drawPile.length, '#155e75');
  pile(1022, 'DISCARD', b.discard.length, '#475569');
  if (b.exhaustPile.length) pile(1096, 'EXHAUST', b.exhaustPile.length, '#581c87');
  // hand of cards
  const rects = handRects(b.hand.length);
  let hoverIdx = -1;
  rects.forEach((r, i) => {
    if (state.mouse.x >= r.x && state.mouse.x <= r.x + r.w &&
        state.mouse.y >= r.y - 60 && state.mouse.y <= VIEW.h) hoverIdx = i;
  });
  rects.forEach((r, i) => {
    if (i === hoverIdx || i === b.selected) return;
    drawCard(ctx, state, b.hand[i], r.x, r.y, r.w, r.h,
      { rot: r.rot, unaffordable: cardCost(b.hand[i]) > b.energy, key: String(i + 1) });
    hit(state, r.x, r.y, r.w, r.h, 'card', i);
  });
  const lift = b.selected >= 0 ? b.selected : hoverIdx;
  if (lift >= 0 && b.hand[lift]) {
    const r = rects[lift];
    drawCard(ctx, state, b.hand[lift], r.x - 14, r.y - 92, r.w + 28, r.h + 36,
      { selected: b.selected === lift, hover: true, unaffordable: cardCost(b.hand[lift]) > b.energy, key: String(lift + 1) });
    hit(state, r.x - 14, r.y - 92, r.w + 28, r.h + 36, 'card', lift);
    if (b.selected === lift) text(ctx, 'Click an enemy to strike — or click the card again to play it', 640, 470, 19, GOLD);
  }
  button(ctx, state, 1128, 470, 132, 58, 'END TURN ⏎', 'endTurn', null, { size: 19, fill: '#9a3412' });
  text(ctx, `Turn ${b.turn}`, 1194, 448, 17, DIM);
  text(ctx, 'Keys 1–9 pick a card · ←/→ target · Enter ends turn', 640, 66, 15, 'rgba(203,225,240,.75)', 'center', '600');
}

function drawMap(ctx, state) {
  text(ctx, 'CHOOSE YOUR NEXT ROOM', 640, 86, 34, '#fff');
  text(ctx, 'Every road climbs to the Flood. Elite rooms pay in relics; rest before the boss.', 640, 118, 17, DIM, 'center', '600');
  const reach = reachableNodes(state).map((n) => n.id);
  const all = [...state.map.rows.flat(), state.map.boss];
  ctx.lineWidth = 3;
  for (const node of all) {
    const a = nodePos(node);
    for (const id of node.next) {
      const bp = nodePos(state.map.byId[id]);
      const live = reach.includes(id) && (!state.at || state.at === node.id);
      ctx.strokeStyle = live ? 'rgba(255,209,102,.95)' : 'rgba(148,190,220,.34)';
      ctx.setLineDash(live ? [] : [6, 7]);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(bp.x, bp.y); ctx.stroke();
    }
  }
  ctx.setLineDash([]);
  for (const node of all) {
    const p = nodePos(node);
    const isReach = reach.includes(node.id);
    const visited = state.visited.includes(node.id);
    const r = node.type === 'boss' ? 40 : node.type === 'elite' ? 30 : 26;
    if (isReach) {
      ctx.beginPath(); ctx.arc(p.x, p.y, r + 9 + Math.sin(state.time * 4) * 3, 0, 7);
      ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7);
    ctx.fillStyle = visited ? '#14532d' : node.type === 'boss' ? '#7f1d1d' : node.type === 'elite' ? '#581c87'
      : node.type === 'rest' ? '#9a3412' : node.type === 'shop' ? '#854d0e' : '#164e63';
    ctx.fill();
    ctx.strokeStyle = isReach ? GOLD : 'rgba(255,255,255,.55)'; ctx.lineWidth = isReach ? 3.4 : 1.8; ctx.stroke();
    text(ctx, visited ? '✓' : NODE_ICON[node.type], p.x, p.y + 1, node.type === 'boss' ? 34 : 24, '#fff');
    if (node.type === 'boss' || node.type === 'elite') {
      text(ctx, NODE_LABEL[node.type], p.x, p.y - r - 14, 14, node.type === 'boss' ? RED : '#d8b4fe');
    }
    if (isReach) hit(state, p.x - r - 6, p.y - r - 6, (r + 6) * 2, (r + 6) * 2, 'node', node.id);
  }
  // legend
  const legend = [['⚔', 'Battle'], ['☠', 'Elite = relic'], ['🔥', 'Rest / upgrade'], ['◉', 'Shop'], ['?', 'Mystery'], ['✦', 'Relic'], ['🌊', 'Boss']];
  legend.forEach(([icon, label], i) => {
    const y = 196 + i * 52;
    ctx.beginPath(); ctx.arc(92, y, 21, 0, 7); ctx.fillStyle = '#164e63'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.stroke();
    text(ctx, icon, 92, y + 1, 19, '#fff');
    text(ctx, label, 126, y, 17, INK, 'left', '600');
  });
  text(ctx, `Deck ${state.deck.length} cards · ${state.relics.length} relics · score ${state.score}`, 640, 688, 17, DIM, 'center', '600');
}

function drawReward(ctx, state) {
  const r = state.reward;
  text(ctx, r.treasure ? '✦ A RELIC, STILL DRY ✦' : 'VICTORY!', 640, 108, 48, GOLD);
  const bits = [];
  if (r.gold) bits.push(`+${r.gold} gold`);
  if (r.relic) bits.push(`Relic: ${RELICS[r.relic].name} — ${RELICS[r.relic].text}`);
  text(ctx, bits.join('   ·   ') || 'The room falls silent.', 640, 152, 20, INK, 'center', '600');
  if (r.cards.length) {
    text(ctx, 'Add one card to your deck:', 640, 196, 22, '#fff');
    r.cards.forEach((card, i) => {
      const x = 292 + i * 252, y = 224;
      const hover = state.mouse.x >= x && state.mouse.x <= x + 212 && state.mouse.y >= y && state.mouse.y <= y + 300;
      drawCard(ctx, state, card, x, y - (hover ? 14 : 0), 212, 300, { hover });
      hit(state, x, y - 14, 212, 314, 'rewardCard', i);
      text(ctx, `press ${i + 1}`, x + 106, y + 326, 15, DIM, 'center', '600');
    });
    button(ctx, state, 540, 604, 200, 52, 'Skip card', 'rewardCard', -1, { fill: '#334155' });
  } else {
    button(ctx, state, 520, 420, 240, 60, 'Back to the map →', 'rewardCard', -1, { size: 21 });
  }
}

function drawRest(ctx, state) {
  text(ctx, '🔥 A DRY LANDING', 640, 104, 42, '#fff');
  text(ctx, 'Rest and heal 30% — or upgrade one card forever. Choose one.', 640, 146, 19, DIM, 'center', '600');
  button(ctx, state, 190, 186, 300, 64, `♥ Rest (+${Math.floor(state.maxHp * 0.3)} HP)`, 'restHeal', null, { size: 22 });
  text(ctx, '…or click a card to upgrade it:', 790, 218, 20, GOLD);
  state.deck.slice(0, 14).forEach((card, i) => {
    const x = 540 + (i % 7) * 102, y = 248 + Math.floor(i / 7) * 168;
    drawCard(ctx, state, card, x, y, 94, 134, { unaffordable: card.upgraded });
    if (!card.upgraded) hit(state, x, y, 94, 134, 'restUpgrade', i);
  });
  button(ctx, state, 190, 300, 300, 52, 'Leave without resting', 'toMap', null, { fill: '#334155', size: 18 });
  if (state.restMsg) text(ctx, state.restMsg, 640, 660, 18, TEAL, 'center', '600');
}

function drawShop(ctx, state) {
  const shop = state.shop;
  text(ctx, '◉ THE SUNKEN BOOKSHOP', 640, 100, 40, GOLD);
  text(ctx, `"Everything must go. The water insists."  You have ${state.gold} gold.`, 640, 140, 18, DIM, 'center', '600');
  shop.cards.forEach((item, i) => {
    const x = 250 + i * 252, y = 176;
    if (item.sold) { text(ctx, 'SOLD', x + 106, y + 140, 34, DIM); return; }
    drawCard(ctx, state, item.card, x, y, 212, 292, { unaffordable: state.gold < item.price });
    button(ctx, state, x + 36, y + 306, 140, 46, `◉ ${item.price}`, 'buyCard', i,
      { disabled: state.gold < item.price, size: 20 });
  });
  if (shop.relic) {
    const x = 1010;
    ctx.beginPath(); ctx.arc(x + 60, 250, 46, 0, 7);
    ctx.fillStyle = '#134e4a'; ctx.fill(); ctx.strokeStyle = GOLD; ctx.lineWidth = 2.6; ctx.stroke();
    text(ctx, GLYPH[RELICS[shop.relic].art], x + 60, 252, 44, GOLD);
    text(ctx, RELICS[shop.relic].name, x + 60, 322, 19, '#fff');
    wrap(ctx, RELICS[shop.relic].text, x + 60, 348, 190, 14.5, DIM, 17);
    button(ctx, state, x - 4, 398, 128, 46, `◉ ${shop.relicPrice}`, 'buyRelic', null,
      { disabled: state.gold < shop.relicPrice, size: 20 });
  }
  button(ctx, state, 250, 606, 330, 54, `Remove a card (◉ ${shop.removePrice})`, 'shopRemove', null,
    { disabled: state.gold < shop.removePrice || shop.removed, size: 18, fill: '#581c87' });
  button(ctx, state, 820, 606, 210, 54, 'Leave shop →', 'toMap', null, { size: 20 });
}

function drawEvent(ctx, state) {
  const ev = state.event;
  rr(ctx, 290, 120, 700, 470, 20);
  ctx.fillStyle = 'rgba(6,28,42,.92)'; ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.4; ctx.stroke();
  text(ctx, '?', 640, 178, 54, GOLD);
  text(ctx, ev.title, 640, 238, 36, '#fff');
  wrap(ctx, ev.body, 640, 288, 600, 20, DIM, 27);
  ev.choices.forEach((choice, i) => {
    button(ctx, state, 390, 372 + i * 68, 500, 54, `${i + 1}.  ${choice.label}`, 'eventChoice', i, { size: 18.5 });
  });
}

function drawTitle(ctx, state) {
  drawHero(ctx, state, 252, 400);
  const foe = { art: 'wraith', hue: 190, flash: 0 };
  drawCreature(ctx, state, foe, 1030, 392, true);
  intentBubble(ctx, state, { moves: [{ kind: 'attack', val: 12 }], moveIdx: 0, might: 0, chill: 0 }, 1030, 232);
  text(ctx, 'INKFALL', 640, 128, 92, '#fff');
  text(ctx, '— THE DROWNED ARCHIVE —', 640, 186, 26, GOLD);
  text(ctx, 'A roguelike deckbuilder: climb 9 rooms of a flooded library,', 640, 240, 21, INK, 'center', '600');
  text(ctx, 'build your deck card by card, and face the Flood itself.', 640, 270, 21, INK, 'center', '600');
  rr(ctx, 390, 306, 500, 196, 16);
  ctx.fillStyle = 'rgba(4,20,32,.85)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,.65)'; ctx.lineWidth = 2; ctx.stroke();
  const lines = [
    '🂠  Each turn: 3 Energy, draw 5 cards.',
    '⚔  Enemy INTENT bubbles show the next hit — plan around them.',
    '🔥 Scorch burns every turn · ❄ Chill weakens · Exposed = +50% taken.',
    '🗺  Pick your road: elites pay relics, rest sites upgrade cards.',
    '⌨  Click cards & enemies, or keys 1–9 + Enter. M mutes.',
  ];
  lines.forEach((l, i) => text(ctx, l, 640, 340 + i * 34, 17.5, INK, 'center', '600'));
  button(ctx, state, 490, 534, 300, 68, '▶  BEGIN THE CLIMB', 'start', null, { size: 25 });
  text(ctx, `seed ${state.seed} · every run shuffles a new map, deck rewards and relics`, 640, 642, 15, DIM, 'center', '600');
}

function drawOver(ctx, state) {
  const won = state.over === 'won';
  text(ctx, won ? '☀ THE ARCHIVE BREATHES AGAIN' : '🌊 THE INK TAKES YOU', 640, 170, 54, won ? GOLD : RED);
  text(ctx, won ? 'You beat back the Flood and every page dries in the sun.'
                : 'Your story soaks through. The archive keeps it anyway.', 640, 228, 21, INK, 'center', '600');
  const rows = [['Rooms cleared', state.visited.length], ['Enemies slain', state.kills],
    ['Cards played', state.cardsPlayed], ['Deck size', state.deck.length],
    ['Relics', state.relics.length], ['HP remaining', state.hp], ['SCORE', state.score]];
  rows.forEach(([k, v], i) => {
    const y = 292 + i * 42;
    text(ctx, k, 520, y, 21, DIM, 'right', '600');
    text(ctx, String(v), 560, y, 24, k === 'SCORE' ? GOLD : '#fff', 'left');
  });
  button(ctx, state, 490, 600, 300, 62, '↻  NEW RUN', 'restart', null, { size: 24 });
}

function drawDeckOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(2,10,18,.88)'; ctx.fillRect(0, 52, VIEW.w, VIEW.h - 52);
  text(ctx, `YOUR DECK — ${state.deck.length} cards`, 640, 96, 34, '#fff');
  const summary = deckSummary(state);
  summary.forEach(([name, n], i) => {
    const x = 210 + (i % 3) * 330, y = 150 + Math.floor(i / 3) * 44;
    const card = state.deck.find((c) => cardName(c) === name);
    text(ctx, `${GLYPH[CARDS[card.id].art] || '✦'} ${name}`, x, y, 19, RARITY_COLOR[CARDS[card.id].rarity], 'left', '600');
    text(ctx, `×${n}  (${cardCost(card)}⚡)`, x + 262, y, 18, DIM, 'left', '600');
  });
  if (state.relics.length) {
    text(ctx, `Relics: ${state.relics.map((id) => RELICS[id].name).join(' · ')}`, 640, 636, 17, GOLD, 'center', '600');
  }
  button(ctx, state, 540, 656, 200, 48, 'Close (Esc)', 'deck', null, { size: 18 });
}

export function render(ctx, state) {
  state.hits = [];
  backdrop(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state);
  else if (state.screen === 'map') drawMap(ctx, state);
  else if (state.screen === 'battle') drawBattle(ctx, state);
  else if (state.screen === 'reward') drawReward(ctx, state);
  else if (state.screen === 'rest') drawRest(ctx, state);
  else if (state.screen === 'shop') drawShop(ctx, state);
  else if (state.screen === 'event') drawEvent(ctx, state);
  else if (state.screen === 'over') drawOver(ctx, state);
  if (state.screen !== 'title') topBar(ctx, state);
  if (state.showDeck) drawDeckOverlay(ctx, state);
  // floating combat text
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.t / f.life);
    text(ctx, f.text, f.x, f.y - f.t * 56, f.size || 30, f.color);
    ctx.globalAlpha = 1;
  }
  if (state.banner && state.bannerT > 0) {
    ctx.globalAlpha = Math.min(1, state.bannerT);
    rr(ctx, 440, 300, 400, 74, 16);
    ctx.fillStyle = 'rgba(4,20,32,.88)'; ctx.fill();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2.4; ctx.stroke();
    text(ctx, state.banner, 640, 338, 36, GOLD);
    ctx.globalAlpha = 1;
  }
}
export { living };
