// main.js — Inkfall's boot and conductor: owns the run state, turns input
// actions into world.js rules calls, converts the rules log into floating
// combat text and sounds, and runs the render loop.

import { VIEW, RELICS } from './config.js';
import { seedFromQuery } from './random.js';
import { createRun, enterNode, playCard, endTurn, canPlay, cardFx, cardCost,
  takeRewardCard, restHeal, restUpgrade, applyEventChoice, gainRelic, living } from './world.js';
import { render, enemyPos } from './render.js';
import { attachInput } from './input.js';
import { ensureAudio, toggleMute, sfx } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.w; canvas.height = VIEW.h;
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

let state = freshRun(seedFromQuery(location.search));
function freshRun(seed) {
  const s = createRun(seed);
  s.mouse = { x: -99, y: -99 };
  s.hits = []; s.floaters = []; s.banner = ''; s.bannerT = 0;
  s.showDeck = false; s.muted = false; s.log = [];
  return s;
}
if (shot) stageShot(state, shot);

function floater(x, y, text, color, size = 30) {
  state.floaters.push({ x, y, text, color, size, t: 0, life: 1.25 });
}
function enemyXY(enemy) {
  const b = state.battle;
  const i = b ? b.enemies.indexOf(enemy) : 0;
  return enemyPos(Math.max(0, i), b ? b.enemies.length : 1);
}
function drainLog() {
  for (const ev of state.log.splice(0)) {
    if (ev.kind === 'hit' && ev.who) {
      const p = enemyXY(ev.who);
      floater(p.x, p.y - 96, ev.amount > 0 ? `-${ev.amount}` : 'blocked', ev.amount > 0 ? '#fda4af' : '#93c5fd', ev.amount >= 14 ? 42 : 31);
      sfx.hit();
    } else if (ev.kind === 'kill') { const p = enemyXY(ev.who); floater(p.x, p.y - 130, 'SLAIN!', '#ffd166', 36); sfx.kill(); }
    else if (ev.kind === 'heroHit') {
      floater(252, 268, ev.amount > 0 ? `-${ev.amount}` : 'blocked', ev.amount > 0 ? '#fb7185' : '#93c5fd', 34);
      if (ev.amount > 0) sfx.hurt(); else sfx.block();
    } else if (ev.kind === 'block') { floater(252, 300, `⛨ +${ev.amount}`, '#93c5fd', 28); sfx.block(); }
    else if (ev.kind === 'heal') { floater(252, 300, `♥ +${ev.amount}`, '#86efac', 28); sfx.heal(); }
    else if (ev.kind === 'status' && ev.who) { const p = enemyXY(ev.who); floater(p.x, p.y - 128, ev.text, '#fdba74', 22); }
    else if (ev.kind === 'heroStatus') floater(252, 240, ev.text, '#fda4af', 22);
    else if (ev.kind === 'scorchTick') { const p = enemyXY(ev.who); floater(p.x, p.y - 110, `🔥 -${ev.amount}`, '#fb923c', 28); }
    else if (ev.kind === 'enemyBlock') { const p = enemyXY(ev.who); floater(p.x, p.y - 110, `⛨ +${ev.amount}`, '#93c5fd', 24); }
    else if (ev.kind === 'enemyHeal') { const p = enemyXY(ev.who); floater(p.x, p.y - 110, `♥ +${ev.amount}`, '#86efac', 24); }
    else if (ev.kind === 'play') sfx.play();
    else if (ev.kind === 'turn') sfx.turn();
    else if (ev.kind === 'banner') { state.banner = ev.text; state.bannerT = 1.5; }
    else if (ev.kind === 'victory') { sfx.victory(); sfx.coin(); }
    else if (ev.kind === 'relic') { state.banner = `✦ ${ev.name}`; state.bannerT = 1.6; sfx.coin(); }
  }
  if (state.screen === 'over' && !state.overSounded) {
    state.overSounded = true;
    if (state.over === 'won') sfx.victory(); else sfx.defeat();
  }
  statusEl.textContent = describe();
}
function describe() {
  if (state.screen === 'battle' && state.battle) {
    const b = state.battle;
    return `Battle turn ${b.turn}. HP ${state.hp} of ${state.maxHp}, energy ${b.energy}, ` +
      `${b.hand.length} cards in hand, ${living(b).length} enemies standing.`;
  }
  return `Inkfall, ${state.screen} screen. HP ${state.hp} of ${state.maxHp}, ${state.gold} gold, deck of ${state.deck.length}.`;
}

function targeted(card) {
  const fx = cardFx(card);
  return !fx.aoe && (fx.dmg || fx.scorch || fx.chill || fx.exposed);
}
function tryPlay(idx, targetIdx = null) {
  const b = state.battle;
  if (!b || !b.hand[idx]) return;
  if (!canPlay(state, idx)) { sfx.denied(); floater(640, 452, 'Not enough Energy!', '#fb7185', 24); return; }
  const foes = living(b);
  if (targeted(b.hand[idx]) && foes.length > 1 && targetIdx === null && b.selected !== idx) {
    b.selected = idx; b.target = 0; sfx.select(); return;
  }
  const foe = targetIdx !== null ? b.enemies[targetIdx] : foes[b.target] || foes[0];
  playCard(state, idx, Math.max(0, b.enemies.indexOf(foe)));
  drainLog();
}

function dispatch(action, data) {
  ensureAudio();
  if (action === 'mute') { state.muted = toggleMute(); return; }
  if (action === 'deck') { state.showDeck = !state.showDeck; sfx.select(); return; }
  if (state.showDeck && action !== 'key') return;
  switch (action) {
    case 'start': state.screen = 'map'; state.banner = 'Choose your road'; state.bannerT = 1.4; sfx.turn(); break;
    case 'restart': {
      const seed = Math.floor(Math.random() * 1e9);
      state = freshRun(seed); window.__game = state; state.screen = 'map'; break;
    }
    case 'node': enterNode(state, state.map.byId[data]); drainLog(); break;
    case 'card': tryPlay(data); break;
    case 'enemy': {
      const b = state.battle;
      if (b && b.selected >= 0 && !b.enemies[data].dead) tryPlay(b.selected, data);
      else if (b) { b.target = Math.max(0, living(b).indexOf(b.enemies[data])); sfx.select(); }
      break;
    }
    case 'endTurn': endTurn(state); drainLog(); break;
    case 'rewardCard': takeRewardCard(state, data); sfx.coin(); break;
    case 'restHeal': restHeal(state); sfx.heal(); break;
    case 'restUpgrade': restUpgrade(state, data); sfx.coin(); break;
    case 'toMap': state.screen = 'map'; break;
    case 'eventChoice': applyEventChoice(state, data); drainLog(); break;
    case 'buyCard': {
      const item = state.shop.cards[data];
      if (item && !item.sold && state.gold >= item.price) {
        state.gold -= item.price; item.sold = true; state.deck.push(item.card); sfx.coin();
      } else sfx.denied();
      break;
    }
    case 'buyRelic':
      if (state.shop.relic && state.gold >= state.shop.relicPrice) {
        state.gold -= state.shop.relicPrice;
        gainRelic(state, state.shop.relic); state.shop.relic = null; drainLog();
      } else sfx.denied();
      break;
    case 'shopRemove': {
      const shop = state.shop;
      if (!shop.removed && state.gold >= shop.removePrice && state.deck.length > 5) {
        state.gold -= shop.removePrice; shop.removed = true;
        const idx = state.deck.findIndex((c) => c.id === 'ward') >= 0
          ? state.deck.findIndex((c) => c.id === 'ward') : 0;
        state.deck.splice(idx, 1); sfx.coin();
        floater(640, 560, 'A card sinks out of your deck', '#c4b5fd', 22);
      } else sfx.denied();
      break;
    }
    case 'background':
      if (state.battle) state.battle.selected = -1;
      break;
    case 'key': onKey(data); break;
  }
  drainLog();
}

function onKey(key) {
  if (key === 'm' || key === 'M') { dispatch('mute'); return; }
  if (key === 'Escape') { state.showDeck = false; if (state.battle) state.battle.selected = -1; return; }
  if (key === 'd' || key === 'D') { state.showDeck = !state.showDeck; return; }
  if (state.showDeck) return;
  const digit = /^[1-9]$/.test(key) ? Number(key) - 1 : -1;
  if (state.screen === 'title' && (key === 'Enter' || key === ' ')) dispatch('start');
  else if (state.screen === 'over' && key === 'Enter') dispatch('restart');
  else if (state.screen === 'battle') {
    const b = state.battle;
    if (digit >= 0) tryPlay(digit);
    else if (key === 'ArrowLeft' || key === 'ArrowRight') {
      const n = living(b).length;
      if (n) b.target = (b.target + (key === 'ArrowRight' ? 1 : n - 1)) % n;
      sfx.select();
    } else if (key === 'Enter' || key === ' ') {
      if (b.selected >= 0) tryPlay(b.selected, b.enemies.indexOf(living(b)[b.target]));
      else dispatch('endTurn');
    } else if (key === 'e' || key === 'E') dispatch('endTurn');
  }
  else if (state.screen === 'reward' && digit >= 0 && digit < 3) dispatch('rewardCard', digit);
  else if (state.screen === 'event' && digit >= 0 && digit < 3) dispatch('eventChoice', digit);
  else if (state.screen === 'map' && digit >= 0) {
    const nodes = state.at ? state.map.byId[state.at].next : state.map.rows[0].map((n) => n.id);
    if (nodes[digit]) dispatch('node', nodes[digit]);
  }
}

attachInput(canvas, () => state, dispatch);
window.__game = state;
window.__dispatch = dispatch;
window.__cost = cardCost;

let last = performance.now();
let frames = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.time += dt;
  for (const f of state.floaters) f.t += dt;
  state.floaters = state.floaters.filter((f) => f.t < f.life);
  if (state.bannerT > 0) state.bannerT -= dt;
  if (state.battle) for (const e of state.battle.enemies) e.flash = Math.max(0, e.flash - dt * 2.4);
  render(ctx, state);
  frames++;
  if (shot && frames > 24) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
drainLog();
export { RELICS };
