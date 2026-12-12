// shots.js — staging for the maker's screenshots (?shot=battle|map|reward|boss).
// Each scene is a real run driven through world.js rules to a representative
// moment, then dressed with the hand/relics that moment would plausibly hold.

import { makeCard, enterNode, playCard, gainRelic, reachableNodes } from './world.js';

function midRunDeck(state) {
  state.deck.push(makeCard('heavy'), makeCard('pyre'), makeCard('riposte', true),
    makeCard('crescendo'), makeCard('bulwark'), makeCard('venom'), makeCard('twin', true));
  gainRelic(state, 'brasskey'); gainRelic(state, 'emberlens'); gainRelic(state, 'quillcase');
  state.hp = 54; state.gold = 137; state.kills = 7; state.score = 640;
}
function walkToRow(state, row) {
  // follow the first reachable road until the given row, without fighting
  while (!state.at || state.map.byId[state.at].row < row) {
    const next = reachableNodes(state)[0];
    state.at = next.id; state.visited.push(next.id);
    if (next.row >= row) break;
  }
}

export function stageShot(state, name) {
  state.log = [];
  if (name === 'battle') {
    midRunDeck(state);
    walkToRow(state, 2);
    const node = reachableNodes(state).find((n) => n.type === 'battle') || reachableNodes(state)[0];
    node.type = 'battle';
    enterNode(state, node);
    const b = state.battle;
    b.hand = [makeCard('cinder', true), makeCard('heavy'), makeCard('ward'),
      makeCard('skim'), makeCard('pyre')];
    b.energy = 3; b.block = 11; b.might = 2; b.turn = 3; state.turn = 3;
    if (b.enemies[0]) { b.enemies[0].scorch = 4; b.enemies[0].hp = Math.ceil(b.enemies[0].maxHp * 0.62); }
    if (b.enemies[1]) {
      b.enemies[1].exposed = 2; b.enemies[1].block = 6;
      if (b.enemies[1].name === b.enemies[0].name) {
        Object.assign(b.enemies[1], { name: 'Salt Wraith', art: 'wraith', hue: 190 });
      }
    }
    playCard(state, 0, 0); // a real play: damage + scorch floaters land
    b.hand.push(makeCard('twin', true));
    b.energy = 2;
    state.floaters.push({ x: 880, y: 268, text: '-11', color: '#fda4af', size: 40, t: 0.12, life: 9 });
    state.banner = ''; state.bannerT = 0; state.log = [];
    state.mouse = { x: -99, y: -99 };
  } else if (name === 'map') {
    midRunDeck(state);
    walkToRow(state, 3);
    state.screen = 'map';
    state.log = [];
  } else if (name === 'reward') {
    midRunDeck(state);
    walkToRow(state, 4);
    state.reward = { gold: 34, relic: 'glassheart',
      cards: [makeCard('finale'), makeCard('tide'), makeCard('deluge')],
      node: state.map.byId[state.at] };
    gainRelic(state, 'glassheart');
    state.screen = 'reward';
    state.log = []; state.banner = ''; state.bannerT = 0;
  } else if (name === 'boss') {
    midRunDeck(state);
    gainRelic(state, 'glassheart'); gainRelic(state, 'waxseal');
    state.deck.push(makeCard('finale'), makeCard('tide'), makeCard('emberheart', true));
    state.hp = 41; state.gold = 58;
    walkToRow(state, 8);
    enterNode(state, state.map.boss);
    const b = state.battle;
    b.hand = [makeCard('finale'), makeCard('bulwark'), makeCard('riposte', true),
      makeCard('venom'), makeCard('footnote')];
    b.energy = 3; b.block = 14; b.might = 3; b.turn = 4; state.turn = 4;
    b.powers = ['emberheart', 'thornveil'];
    const boss = b.enemies[0];
    boss.hp = 96; boss.scorch = 6; boss.exposed = 1; boss.might = 3; boss.moveIdx = 4; // 22-damage intent
    state.floaters.push({ x: 880, y: 250, text: '🔥 -7', color: '#fb923c', size: 34, t: 0.1, life: 9 });
    state.banner = ''; state.bannerT = 0; state.log = [];
    state.mouse = { x: -99, y: -99 };
  } else {
    state.screen = 'title';
  }
  state.showDeck = false;
}
