// world.js — Inkfall's rules, DOM-free: the room map, battles, card effects,
// enemy intents, rewards, shops, rests and events. main.js drives it and
// render.js only draws the state it produces. Every mutation appends to
// state.log so the UI can float damage numbers and play sounds.

import { CARDS, ENEMIES, ELITES, BOSS, RELICS, EVENTS, HERO, MAP_ROWS, STARTER_DECK } from './config.js';
import { makeRng } from './random.js';

let uid = 1;
export const makeCard = (id, upgraded = false) => ({ uid: uid++, id, upgraded });
export const cardDef = (card) => CARDS[card.id];
export function cardFx(card) {
  const d = CARDS[card.id];
  return card.upgraded ? { ...d.fx, ...d.up } : d.fx;
}
export function cardCost(card) {
  const d = CARDS[card.id];
  return card.upgraded && d.up.cost !== undefined ? d.up.cost : d.cost;
}
export const cardName = (card) => CARDS[card.id].name + (card.upgraded ? '+' : '');

export function createRun(seed) {
  const rng = makeRng(seed);
  const state = {
    seed, rng, screen: 'title', log: [], time: 0,
    hp: HERO.maxHp, maxHp: HERO.maxHp, gold: HERO.gold,
    deck: STARTER_DECK.map((id) => makeCard(id)),
    relics: [], map: genMap(rng), at: null, visited: [],
    battle: null, reward: null, shop: null, event: null, restMsg: '',
    kills: 0, cardsPlayed: 0, turn: 0, nextMight: 0, score: 0, over: null,
  };
  return state;
}

// ---- the map of rooms -----------------------------------------------------
function nodeType(rng, row) {
  if (row === 0) return 'battle';
  if (row === MAP_ROWS - 1) return 'rest';
  if (row === 4) return rng.weighted([['treasure', 3], ['shop', 2], ['event', 2]]);
  return rng.weighted([['battle', 52], ['elite', 13], ['event', 13], ['shop', 9], ['rest', 8], ['treasure', 5]]);
}
export function genMap(rng) {
  const rows = [];
  for (let r = 0; r < MAP_ROWS; r++) {
    const cols = r === 0 ? [1, 2, 3] : [0, 1, 2, 3, 4].filter(() => rng.chance(0.72));
    if (!cols.includes(2)) cols.push(2);
    rows.push(cols.sort((a, b) => a - b).map((c) => ({
      row: r, col: c, type: nodeType(rng, r), next: [], id: `${r}-${c}`,
    })));
  }
  for (let r = 0; r < MAP_ROWS - 1; r++) {
    for (const node of rows[r]) {
      const near = rows[r + 1].filter((n) => Math.abs(n.col - node.col) <= 1);
      const targets = near.length ? near : rows[r + 1];
      node.next.push(rng.pick(targets).id);
      if (targets.length > 1 && rng.chance(0.45)) {
        const extra = rng.pick(targets).id;
        if (!node.next.includes(extra)) node.next.push(extra);
      }
    }
    // every room above must be reachable from somewhere below
    for (const up of rows[r + 1]) {
      if (!rows[r].some((n) => n.next.includes(up.id))) {
        const below = rows[r].slice().sort((a, b) =>
          Math.abs(a.col - up.col) - Math.abs(b.col - up.col))[0];
        below.next.push(up.id);
      }
    }
  }
  const boss = { row: MAP_ROWS, col: 2, type: 'boss', next: [], id: 'boss' };
  for (const node of rows[MAP_ROWS - 1]) node.next = ['boss'];
  return { rows, boss, byId: Object.fromEntries([...rows.flat(), boss].map((n) => [n.id, n])) };
}
export function reachableNodes(state) {
  if (!state.at) return state.map.rows[0];
  return state.map.byId[state.at].next.map((id) => state.map.byId[id]);
}

// ---- battles --------------------------------------------------------------
function makeEnemy(state, def, scale) {
  const hp = Math.round(state.rng.int(def.hp[0], def.hp[1]) * scale);
  return { name: def.name, art: def.art, hue: def.hue, hp, maxHp: hp, block: 0,
    might: 0, scorch: 0, chill: 0, exposed: 0, moveIdx: state.rng.int(0, def.moves.length - 1),
    moves: def.moves, flash: 0, dead: false };
}
export function enemyIntent(enemy) {
  const move = enemy.moves[enemy.moveIdx % enemy.moves.length];
  if (move.kind === 'attack') {
    let val = move.val + enemy.might;
    if (enemy.chill > 0) val = Math.floor(val * 0.75);
    return { ...move, shown: Math.max(0, val) };
  }
  return { ...move, shown: move.val };
}
function encounterFor(state, node) {
  const scale = 1 + node.row * 0.05;
  if (node.type === 'boss') return [makeEnemy(state, BOSS, 1)];
  if (node.type === 'elite') return [makeEnemy(state, state.rng.pick(Object.values(ELITES)), scale)];
  // early rooms draw from the gentler shelves; knights and crabs wait deeper
  const tiers = node.row <= 1 ? ['mite', 'bat', 'wraith', 'eel']
    : node.row <= 4 ? ['mite', 'bat', 'wraith', 'eel', 'scribe', 'golem']
    : Object.keys(ENEMIES);
  const pool = tiers.map((id) => ENEMIES[id]);
  const count = node.row === 0 ? 2 : state.rng.weighted([[1, 3], [2, 5], [3, 1]]);
  const list = [];
  for (let i = 0; i < count; i++) list.push(makeEnemy(state, state.rng.pick(pool), scale));
  return list;
}
export function startBattle(state, node) {
  const innate = state.deck.filter((c) => cardFx(c).innate);
  const rest = state.rng.shuffle(state.deck.filter((c) => !cardFx(c).innate));
  state.battle = {
    node, enemies: encounterFor(state, node), drawPile: [...rest, ...innate.reverse()],
    hand: [], discard: [], exhaustPile: [], energy: 0, maxEnergy: HERO.energy,
    block: state.relics.includes('brasskey') ? 6 : 0,
    might: (state.relics.includes('glassheart') ? 1 : 0) + state.nextMight,
    chill: 0, exposed: 0, powers: [], turn: 0, selected: -1, target: 0, banner: '',
  };
  state.nextMight = 0;
  if (state.relics.includes('saltpouch')) for (const e of state.battle.enemies) e.chill += 1;
  state.screen = 'battle';
  beginTurn(state, true);
  state.log.push({ kind: 'banner', text: node.type === 'boss' ? 'THE FLOOD ITSELF' : 'Battle!' });
}
function drawCards(state, n) {
  const b = state.battle;
  for (let i = 0; i < n; i++) {
    if (!b.drawPile.length) {
      if (!b.discard.length) return;
      b.drawPile = state.rng.shuffle(b.discard);
      b.discard = [];
      state.log.push({ kind: 'shuffle' });
    }
    if (b.hand.length < 10) b.hand.push(b.drawPile.pop());
  }
}
function beginTurn(state, first = false) {
  const b = state.battle;
  b.turn++; state.turn = b.turn;
  if (!first) b.block = 0;
  b.energy = b.maxEnergy + (b.powers.includes('tide') ? 1 : 0);
  if (b.powers.includes('emberheart')) {
    for (const e of living(b)) applyScorch(state, e, 2);
  }
  drawCards(state, HERO.draw + (first && state.relics.includes('quillcase') ? 1 : 0));
  b.selected = -1;
  state.log.push({ kind: 'turn', text: `Turn ${b.turn}` });
}
export const living = (b) => b.enemies.filter((e) => !e.dead);

function damageEnemy(state, enemy, raw) {
  let dmg = raw;
  if (enemy.exposed > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked; dmg -= blocked;
  enemy.hp -= dmg; enemy.flash = 1;
  state.log.push({ kind: 'hit', who: enemy, amount: dmg, blocked });
  if (enemy.hp <= 0 && !enemy.dead) {
    enemy.dead = true; enemy.hp = 0; state.kills++;
    state.log.push({ kind: 'kill', who: enemy });
  }
}
function damageHero(state, raw, from) {
  const b = state.battle;
  let dmg = raw;
  if (b.exposed > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(b.block, dmg);
  b.block -= blocked; dmg -= blocked;
  state.hp -= dmg;
  state.log.push({ kind: 'heroHit', amount: dmg, blocked, from });
  if (from && b.powers.includes('thornveil') && !from.dead) damageEnemy(state, from, 3);
  if (state.hp <= 0) { state.hp = 0; endRun(state, false); }
}
function applyScorch(state, enemy, n) {
  enemy.scorch += n;
  state.log.push({ kind: 'status', who: enemy, text: `Scorch ${enemy.scorch}` });
}

export function canPlay(state, idx) {
  const b = state.battle;
  return b && state.screen === 'battle' && b.hand[idx] && cardCost(b.hand[idx]) <= b.energy;
}
export function needsTarget(card) {
  const fx = cardFx(card);
  return Boolean(!fx.aoe && (fx.dmg || fx.scorch || fx.chill || fx.exposed));
}
export function playCard(state, idx, targetIdx = 0) {
  const b = state.battle;
  if (!canPlay(state, idx)) return false;
  const card = b.hand[idx];
  const fx = cardFx(card);
  b.energy -= cardCost(card);
  b.hand.splice(idx, 1);
  state.cardsPlayed++;
  const foes = living(b);
  const target = foes[Math.min(targetIdx, foes.length - 1)] || b.enemies[targetIdx];
  const targets = fx.aoe ? foes : (target ? [target] : []);
  state.log.push({ kind: 'play', card, name: cardName(card) });
  if (fx.block) { b.block += fx.block; state.log.push({ kind: 'block', amount: fx.block }); }
  if (fx.blockPerHand) { const g = fx.blockPerHand * b.hand.length; b.block += g; state.log.push({ kind: 'block', amount: g }); }
  if (fx.might) b.might += fx.might;
  if (fx.energy) b.energy += fx.energy;
  if (fx.heal) { state.hp = Math.min(state.maxHp, state.hp + fx.heal); state.log.push({ kind: 'heal', amount: fx.heal }); }
  if (fx.power && !b.powers.includes(fx.power)) b.powers.push(fx.power);
  if (fx.upgradeHand) for (const c of b.hand) c.upgraded = true;
  for (const e of targets) {
    if (fx.scorch) applyScorch(state, e, fx.scorch);
    if (fx.chill) { e.chill += fx.chill; state.log.push({ kind: 'status', who: e, text: `Chill ${e.chill}` }); }
    if (fx.exposed) { e.exposed += fx.exposed; state.log.push({ kind: 'status', who: e, text: `Exposed ${e.exposed}` }); }
    if (fx.dmg) for (let h = 0; h < (fx.hits || 1); h++) {
      if (!e.dead) damageEnemy(state, e, fx.dmg + b.might);
    }
  }
  if (fx.draw) drawCards(state, fx.draw);
  (fx.exhaust || CARDS[card.id].type === 'power' ? b.exhaustPile : b.discard).push(card);
  b.selected = -1;
  checkBattleEnd(state);
  return true;
}

export function endTurn(state) {
  const b = state.battle;
  if (!b || state.screen !== 'battle') return;
  // retained cards stay; the rest of the hand is discarded
  b.hand = b.hand.filter((c) => {
    if (cardFx(c).retain) return true;
    b.discard.push(c); return false;
  });
  for (const e of living(b)) {
    if (e.scorch > 0) {
      const tick = e.scorch + (state.relics.includes('emberlens') ? 1 : 0);
      e.scorch = Math.max(0, e.scorch - 1);
      state.log.push({ kind: 'scorchTick', who: e, amount: tick });
      const keepBlock = e.block; e.block = 0;
      damageEnemy(state, e, tick);
      if (!e.dead) e.block = keepBlock;
    }
  }
  if (checkBattleEnd(state)) return;
  for (const e of living(b)) {
    const move = enemyIntent(e);
    e.moveIdx++;
    if (move.kind === 'attack') {
      for (let h = 0; h < (move.hits || 1); h++) {
        if (state.screen === 'battle') damageHero(state, move.shown, e);
      }
    } else if (move.kind === 'block') { e.block += move.val; state.log.push({ kind: 'enemyBlock', who: e, amount: move.val }); }
    else if (move.kind === 'buff') { e.might += move.val; state.log.push({ kind: 'status', who: e, text: `Might ${e.might}` }); }
    else if (move.kind === 'heal') { e.hp = Math.min(e.maxHp, e.hp + move.val); state.log.push({ kind: 'enemyHeal', who: e, amount: move.val }); }
    else if (move.kind === 'debuff') {
      b.chill += move.val; b.exposed += move.val;
      state.log.push({ kind: 'heroStatus', text: `Chilled + Exposed ${move.val}` });
    }
    if (e.chill > 0) e.chill--;
    if (e.exposed > 0) e.exposed--;
    if (state.screen !== 'battle') return;
  }
  if (b.chill > 0) b.chill--;
  if (b.exposed > 0) b.exposed--;
  beginTurn(state);
}

function checkBattleEnd(state) {
  const b = state.battle;
  if (!b || living(b).length) return false;
  const node = b.node;
  if (state.relics.includes('waxseal')) state.hp = Math.min(state.maxHp, state.hp + 4);
  state.score += 100 + node.row * 25;
  if (node.type === 'boss') { endRun(state, true); return true; }
  const goldGain = Math.round(state.rng.int(12, 22) * (node.type === 'elite' ? 2.2 : 1) *
    (state.relics.includes('tidecoin') ? 1.25 : 1));
  state.gold += goldGain;
  state.reward = { gold: goldGain, cards: rollCardChoices(state, node.type === 'elite'),
    relic: node.type === 'elite' ? rollRelic(state) : null, node };
  if (state.reward.relic) gainRelic(state, state.reward.relic);
  state.screen = 'reward';
  state.log.push({ kind: 'victory', gold: goldGain });
  return true;
}

export function rollCardChoices(state, elite = false) {
  const byRarity = (r) => Object.keys(CARDS).filter((id) => CARDS[id].rarity === r);
  const out = [];
  while (out.length < 3) {
    const rarity = state.rng.weighted(elite ? [['rare', 3], ['uncommon', 5], ['common', 2]]
                                             : [['rare', 1], ['uncommon', 4], ['common', 6]]);
    const id = state.rng.pick(byRarity(rarity));
    if (!out.includes(id)) out.push(id);
  }
  return out.map((id) => makeCard(id));
}
export function rollRelic(state) {
  const left = Object.keys(RELICS).filter((id) => !state.relics.includes(id));
  return left.length ? state.rng.pick(left) : null;
}
export function gainRelic(state, id) {
  if (!id || state.relics.includes(id)) return;
  state.relics.push(id);
  if (id === 'ironbookmark') { state.maxHp += 10; state.hp += 10; }
  state.log.push({ kind: 'relic', id, name: RELICS[id].name });
}
export function takeRewardCard(state, idx) {
  if (idx >= 0 && state.reward.cards[idx]) state.deck.push(state.reward.cards[idx]);
  state.reward = null;
  state.screen = 'map';
}

// ---- rooms ----------------------------------------------------------------
export function enterNode(state, node) {
  state.at = node.id;
  state.visited.push(node.id);
  state.score += 10;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') startBattle(state, node);
  else if (node.type === 'rest') { state.screen = 'rest'; state.restMsg = ''; }
  else if (node.type === 'shop') {
    state.shop = { cards: rollCardChoices(state).map((c) => ({ card: c, price: priceOf(c), sold: false })),
      relic: rollRelic(state), relicPrice: 150, removePrice: 75, removed: false };
    state.screen = 'shop';
  } else if (node.type === 'treasure') {
    const id = rollRelic(state);
    if (id) gainRelic(state, id); else state.gold += 75;
    state.reward = { gold: id ? 0 : 75, cards: [], relic: id, node, treasure: true };
    state.screen = 'reward';
  } else if (node.type === 'event') {
    state.event = state.rng.pick(EVENTS);
    state.screen = 'event';
  }
}
const priceOf = (card) => ({ common: 50, uncommon: 75, rare: 150, starter: 40 })[CARDS[card.id].rarity];
export function restHeal(state) {
  const healed = Math.floor(state.maxHp * 0.3);
  state.hp = Math.min(state.maxHp, state.hp + healed);
  state.restMsg = `You dry your pages by the fire. Healed ${healed} HP.`;
  state.screen = 'map';
}
export function restUpgrade(state, deckIdx) {
  const card = state.deck[deckIdx];
  if (card && !card.upgraded) card.upgraded = true;
  state.screen = 'map';
}
export function applyEventChoice(state, idx) {
  const fx = state.event.choices[idx].fx;
  if (fx.hp) state.hp += fx.hp;
  if (fx.heal) state.hp = Math.min(state.maxHp, state.hp + fx.heal);
  if (fx.gold) state.gold = Math.max(0, state.gold + fx.gold);
  if (fx.nextMight) state.nextMight += fx.nextMight;
  if (fx.relic) gainRelic(state, rollRelic(state));
  if (fx.rareCard) {
    const rares = Object.keys(CARDS).filter((id) => CARDS[id].rarity === 'rare');
    state.deck.push(makeCard(state.rng.pick(rares)));
  }
  if (fx.upgradeRandom) {
    const plain = state.deck.filter((c) => !c.upgraded);
    if (plain.length) state.rng.pick(plain).upgraded = true;
  }
  state.event = null;
  if (state.hp <= 0) { state.hp = 0; endRun(state, false); return; }
  state.screen = 'map';
}
export function endRun(state, won) {
  state.over = won ? 'won' : 'lost';
  state.screen = 'over';
  state.score += won ? 1000 + state.hp * 5 : state.visited.length * 20;
}
export function deckSummary(state) {
  const counts = {};
  for (const c of state.deck) counts[cardName(c)] = (counts[cardName(c)] || 0) + 1;
  return Object.entries(counts).sort((a, b) => a[0].localeCompare(b[0]));
}
