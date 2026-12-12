// config.js — every card, enemy, relic and event in Inkfall, as plain data.
// The rules in world.js read these tables; nothing here touches the DOM.

export const VIEW = { w: 1280, h: 720 };
export const HERO = { maxHp: 80, energy: 3, draw: 5, gold: 99 };
export const MAP_ROWS = 9; // rows 0..8 of rooms, then the boss row

// Card fields: cost, type, rarity, art (a glyph key render.js draws), text,
// fx = the effect bag world.js applies, up = how the upgraded copy changes.
export const CARDS = {
  nib:      { name: 'Quill Nib', cost: 1, type: 'attack', rarity: 'starter', art: 'nib',
              text: 'Deal 6 damage.', fx: { dmg: 6 }, up: { dmg: 9 } },
  ward:     { name: 'Paper Ward', cost: 1, type: 'skill', rarity: 'starter', art: 'shield',
              text: 'Gain 5 Block.', fx: { block: 5 }, up: { block: 8 } },
  inkjet:   { name: 'Ink Jet', cost: 0, type: 'attack', rarity: 'common', art: 'drop',
              text: 'Deal 4 damage. Apply 1 Exposed.', fx: { dmg: 4, exposed: 1 }, up: { dmg: 6, exposed: 2 } },
  slash:    { name: 'Margin Slash', cost: 1, type: 'attack', rarity: 'common', art: 'slash',
              text: 'Deal 9 damage.', fx: { dmg: 9 }, up: { dmg: 13 } },
  twin:     { name: 'Twin Strokes', cost: 1, type: 'attack', rarity: 'common', art: 'twin',
              text: 'Deal 4 damage twice.', fx: { dmg: 4, hits: 2 }, up: { dmg: 5, hits: 2 } },
  cinder:   { name: 'Cinder Verse', cost: 1, type: 'attack', rarity: 'common', art: 'flame',
              text: 'Deal 5 damage. Apply 3 Scorch.', fx: { dmg: 5, scorch: 3 }, up: { dmg: 7, scorch: 4 } },
  frost:    { name: 'Frost Marginalia', cost: 1, type: 'skill', rarity: 'common', art: 'snow',
              text: 'Apply 2 Chill. Gain 4 Block.', fx: { chill: 2, block: 4 }, up: { chill: 3, block: 6 } },
  brace:    { name: 'Brace the Shelf', cost: 1, type: 'skill', rarity: 'common', art: 'shelf',
              text: 'Gain 8 Block.', fx: { block: 8 }, up: { block: 11 } },
  skim:     { name: 'Skim Ahead', cost: 0, type: 'skill', rarity: 'common', art: 'eye',
              text: 'Draw 2 cards. Exhaust.', fx: { draw: 2, exhaust: 1 }, up: { draw: 3, exhaust: 1 } },
  footnote: { name: 'Footnote', cost: 0, type: 'skill', rarity: 'common', art: 'note',
              text: 'Gain 1 Energy. Exhaust.', fx: { energy: 1, exhaust: 1 }, up: { energy: 2, exhaust: 1 } },
  siphon:   { name: 'Siphon Script', cost: 1, type: 'attack', rarity: 'common', art: 'siphon',
              text: 'Deal 7 damage. Heal 2.', fx: { dmg: 7, heal: 2 }, up: { dmg: 9, heal: 3 } },
  sweep:    { name: 'Dust Sweep', cost: 1, type: 'attack', rarity: 'common', art: 'wave',
              text: 'Deal 5 damage to ALL enemies.', fx: { dmg: 5, aoe: 1 }, up: { dmg: 7, aoe: 1 } },
  heavy:    { name: 'Ironbound Tome', cost: 2, type: 'attack', rarity: 'uncommon', art: 'book',
              text: 'Deal 16 damage.', fx: { dmg: 16 }, up: { dmg: 21 } },
  pyre:     { name: 'Pyre of Drafts', cost: 2, type: 'attack', rarity: 'uncommon', art: 'pyre',
              text: 'Deal 8 damage to ALL. Apply 2 Scorch to ALL.', fx: { dmg: 8, aoe: 1, scorch: 2 }, up: { dmg: 10, aoe: 1, scorch: 3 } },
  riposte:  { name: 'Riposte', cost: 1, type: 'skill', rarity: 'uncommon', art: 'riposte',
              text: 'Gain 6 Block. Deal 6 damage.', fx: { block: 6, dmg: 6 }, up: { block: 8, dmg: 8 } },
  muse:     { name: 'Borrowed Muse', cost: 1, type: 'skill', rarity: 'uncommon', art: 'muse',
              text: 'Draw 3 cards. Exhaust.', fx: { draw: 3, exhaust: 1 }, up: { cost: 0, draw: 3, exhaust: 1 } },
  bulwark:  { name: 'Vellum Bulwark', cost: 2, type: 'skill', rarity: 'uncommon', art: 'wall',
              text: 'Gain 14 Block. Retain.', fx: { block: 14, retain: 1 }, up: { block: 18, retain: 1 } },
  venom:    { name: 'Galled Ink', cost: 1, type: 'attack', rarity: 'uncommon', art: 'venom',
              text: 'Deal 3 damage. Apply 5 Scorch.', fx: { dmg: 3, scorch: 5 }, up: { dmg: 4, scorch: 7 } },
  crescendo:{ name: 'Crescendo', cost: 1, type: 'skill', rarity: 'uncommon', art: 'note2',
              text: 'Gain 2 Might. Exhaust.', fx: { might: 2, exhaust: 1 }, up: { might: 3, exhaust: 1 } },
  mirror:   { name: 'Mirror Margin', cost: 1, type: 'skill', rarity: 'uncommon', art: 'mirror',
              text: 'Gain Block equal to hand size x2. Draw 1.', fx: { blockPerHand: 2, draw: 1 }, up: { blockPerHand: 3, draw: 1 } },
  emberheart:{ name: 'Ember Heart', cost: 1, type: 'power', rarity: 'rare', art: 'heart',
              text: 'Power: at turn start, apply 2 Scorch to ALL enemies.', fx: { power: 'emberheart' }, up: { power: 'emberheart', innate: 1 } },
  tide:     { name: 'Tide Engine', cost: 2, type: 'power', rarity: 'rare', art: 'tide',
              text: 'Power: gain 1 extra Energy each turn.', fx: { power: 'tide' }, up: { cost: 1, power: 'tide' } },
  thornveil:{ name: 'Thornveil', cost: 1, type: 'power', rarity: 'rare', art: 'thorn',
              text: 'Power: whenever you are attacked, deal 3 back.', fx: { power: 'thornveil' }, up: { power: 'thornveil', innate: 1 } },
  finale:   { name: 'The Last Sentence', cost: 3, type: 'attack', rarity: 'rare', art: 'finale',
              text: 'Deal 28 damage. Exhaust.', fx: { dmg: 28, exhaust: 1 }, up: { dmg: 36, exhaust: 1 } },
  deluge:   { name: 'Deluge', cost: 2, type: 'attack', rarity: 'rare', art: 'deluge',
              text: 'Deal 12 damage to ALL. Apply 2 Chill to ALL.', fx: { dmg: 12, aoe: 1, chill: 2 }, up: { dmg: 15, aoe: 1, chill: 3 } },
  apotheosis:{ name: 'Apotheosis', cost: 1, type: 'skill', rarity: 'rare', art: 'star',
              text: 'Upgrade every card in your hand. Draw 1. Exhaust.', fx: { upgradeHand: 1, draw: 1, exhaust: 1 }, up: { cost: 0, upgradeHand: 1, draw: 1, exhaust: 1 } },
};
export const STARTER_DECK = ['nib','nib','nib','nib','ward','ward','ward','ward','cinder','skim'];

// Enemy moves cycle in order; intent shows the next move before it lands.
// kind: attack | block | buff (Might) | debuff (hero Chill/Exposed) | heal
export const ENEMIES = {
  mite:   { name: 'Paper Mite', hp: [14, 18], art: 'mite', hue: 42,
            moves: [ { kind: 'attack', val: 5 }, { kind: 'attack', val: 4, hits: 2 }, { kind: 'buff', val: 1 } ] },
  wraith: { name: 'Salt Wraith', hp: [22, 28], art: 'wraith', hue: 190,
            moves: [ { kind: 'attack', val: 8 }, { kind: 'debuff', val: 1 }, { kind: 'attack', val: 6, hits: 2 } ] },
  golem:  { name: 'Binding Golem', hp: [34, 42], art: 'golem', hue: 24,
            moves: [ { kind: 'block', val: 10 }, { kind: 'attack', val: 11 }, { kind: 'attack', val: 7 }, { kind: 'buff', val: 2 } ] },
  eel:    { name: 'Ink Eel', hp: [18, 24], art: 'eel', hue: 265,
            moves: [ { kind: 'attack', val: 6, hits: 3 }, { kind: 'attack', val: 9 }, { kind: 'debuff', val: 1 } ] },
  scribe: { name: 'Hollow Scribe', hp: [26, 32], art: 'scribe', hue: 140,
            moves: [ { kind: 'buff', val: 2 }, { kind: 'attack', val: 10 }, { kind: 'heal', val: 8 }, { kind: 'attack', val: 5, hits: 2 } ] },
  crab:   { name: 'Archive Crab', hp: [40, 48], art: 'crab', hue: 8,
            moves: [ { kind: 'attack', val: 12 }, { kind: 'block', val: 14 }, { kind: 'attack', val: 8, hits: 2 } ] },
  bat:    { name: 'Dust Bat', hp: [12, 16], art: 'bat', hue: 300,
            moves: [ { kind: 'attack', val: 4, hits: 2 }, { kind: 'attack', val: 7 } ] },
  knight: { name: 'Drowned Knight', hp: [44, 54], art: 'knight', hue: 210,
            moves: [ { kind: 'attack', val: 13 }, { kind: 'block', val: 12 }, { kind: 'attack', val: 9, hits: 2 }, { kind: 'buff', val: 2 } ] },
};
export const ELITES = {
  warden: { name: 'ELITE - Warden of Stacks', hp: [68, 76], art: 'warden', hue: 36,
            moves: [ { kind: 'attack', val: 14 }, { kind: 'block', val: 16 }, { kind: 'attack', val: 8, hits: 3 }, { kind: 'buff', val: 2 } ] },
  leviathan:{ name: 'ELITE - Marginal Leviathan', hp: [80, 90], art: 'leviathan', hue: 175,
            moves: [ { kind: 'debuff', val: 2 }, { kind: 'attack', val: 16 }, { kind: 'attack', val: 7, hits: 3 }, { kind: 'heal', val: 12 } ] },
};
export const BOSS = { name: 'THE FLOOD ITSELF', hp: [132, 132], art: 'flood', hue: 205,
  moves: [ { kind: 'attack', val: 15 }, { kind: 'attack', val: 9, hits: 3 }, { kind: 'buff', val: 3 },
           { kind: 'block', val: 20 }, { kind: 'attack', val: 22 }, { kind: 'debuff', val: 2 } ] };

export const RELICS = {
  brasskey: { name: 'Brass Key', art: 'key', text: 'Start each battle with 6 Block.' },
  waxseal:  { name: 'Wax Seal', art: 'seal', text: 'Heal 4 HP after each battle.' },
  quillcase:{ name: 'Quill Case', art: 'case', text: 'Draw 1 extra card on turn 1.' },
  tidecoin: { name: 'Tide Coin', art: 'coin', text: 'Gain 25% more gold.' },
  emberlens:{ name: 'Ember Lens', art: 'lens', text: 'Scorch ticks for +1 damage.' },
  ironbookmark:{ name: 'Iron Bookmark', art: 'mark', text: '+10 Max HP (healed now).' },
  glassheart:{ name: 'Glass Heart', art: 'gheart', text: 'Start each battle with 1 Might.' },
  saltpouch:{ name: 'Salt Pouch', art: 'pouch', text: 'Enemies start with 1 Chill.' },
};

export const EVENTS = [
  { id: 'shrine', title: 'A Shrine of Dry Pages',
    body: 'One dry page floats on black water, humming. It offers a trade.',
    choices: [ { label: 'Offer 8 HP - gain a random relic', fx: { hp: -8, relic: 1 } },
               { label: 'Read it - upgrade a random card', fx: { upgradeRandom: 1 } },
               { label: 'Leave it be', fx: {} } ] },
  { id: 'ferry', title: 'The Ferryman of Footnotes',
    body: '"Coin or a story," the ferryman says. "The crossing is short. The water is not."',
    choices: [ { label: 'Pay 40 gold - heal 18 HP', fx: { gold: -40, heal: 18 } },
               { label: 'Tell a story - gain a rare card, lose 6 HP', fx: { rareCard: 1, hp: -6 } },
               { label: 'Swim - lose 10 HP, gain 60 gold', fx: { hp: -10, gold: 60 } } ] },
  { id: 'well', title: 'The Inkwell',
    body: 'The well is full of ink so dark it reflects a stronger you.',
    choices: [ { label: 'Drink - 2 Might next battle, lose 5 HP', fx: { nextMight: 2, hp: -5 } },
               { label: 'Bottle it - gain 50 gold', fx: { gold: 50 } },
               { label: 'Walk away', fx: {} } ] },
];

export const NODE_LABEL = { battle: 'Battle', elite: 'ELITE', rest: 'Rest', shop: 'Shop',
  event: 'Mystery', boss: 'THE FLOOD', treasure: 'Relic' };
export const RARITY_COLOR = { starter: '#9db4c8', common: '#cfe3ef', uncommon: '#7fd4c1', rare: '#ffd166' };
