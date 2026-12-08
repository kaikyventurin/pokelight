'use strict';
// Gera prévias de todos os cartões em ./preview (útil para ajustar o visual sem abrir o Discord).
const fs = require('node:fs');
const path = require('node:path');
const cards = require('../src/render/cards');
const g = require('../src/engine/generate');
const B = require('../src/engine/battle');
const { DEFAULT_CARE } = require('../src/engine/care');

const out = path.join(__dirname, '..', 'preview');
fs.mkdirSync(out, { recursive: true });
const save = (name, buf) => fs.writeFileSync(path.join(out, `${name}.png`), buf);

(async () => {
  const c = { ...g.generateCreature('labareon', 24, { shiny: false }), nickname: 'Brasinha', care: { ...DEFAULT_CARE(), hunger: 57, energy: 54, happiness: 82 }, caughtZone: 'campos', caughtLevel: 5, record: { wins: 12 }, pendingMoves: ['jato_chamas'] };
  c.hp = 51;
  save('ficha', await cards.creatureCard(c, { owner: 'Treinadora Lia' }));
  const wild = g.generateCreature('voltarde', 22, { shiny: true });
  save('aparicao', await cards.spawnCard(wild, 'vulcao', { expiresIn: '9 min' }));
  const st = B.createBattle({ id: 't', kind: 'wild', sides: [{ id: 'u', name: 'Lia', team: [B.makeBattler(c)] }, { id: 'w', name: 'Selvagem', ai: true, team: [B.makeBattler(wild)] }] });
  B.submit(st, 0, { type: 'move', index: 0 }); B.autoAI(st); B.resolveTurn(st);
  save('batalha', await cards.battleScene(st, { zone: 'vulcao' }));
  save('expedicao', await cards.expeditionCard({ zone: 'ruinas', creature: c, coins: 230, balance: 15400, xp: 410, levelUp: true, foods: [['pao_mel', 2], ['peixe_assado', 1]], items: [['cristal_lunar', 1]], ownerName: 'Lia' }));
  save('evolucao', await cards.evolutionCard('fagulho', 'labareon', { name: 'Brasinha' }));
  save('codex', await cards.codexCard('wyrmaro', { seen: true, caught: true }));
  const party = [c, g.generateCreature('pipiu', 8), { isEgg: true, hatchAt: new Date(Date.now() + 9e5) }, g.generateCreature('kitsunar', 40, { shiny: true })].map(x => ({ care: DEFAULT_CARE(), ...x }));
  save('equipe', await cards.teamCard(party, { trainerName: 'Lia' }));
  const t = { name: 'Lia', money: 15400, badges: ['a1', 'a2', 'a3'], leagueWins: 0, codex: { caught: new Array(21) }, stats: { captures: 34, battlesWon: 80, pvpWins: 3, pvpLosses: 1, explorations: 40, shinies: 1, eggsHatched: 2 }, bio: 'Rumo à Liga de Primalis!', look: { skin: 'morena', hair: 'rabo', hairColor: 'roxo', outfit: 'real', accessory: 'bone', theme: 'aurora', title: 'desafiante' } };
  save('treinador', await cards.trainerCard(t, { party }));
  save('mensagem', await cards.messageCard('OVO CHOCOU!', ['Nasceu um Kitsu!', 'Nível 5 • Temperamento Alegre'], { speciesId: 'kitsu' }));
  const scenes = require('../src/render/scenes');
  const { ARENAS, LEAGUE } = require('../src/data/world');
  const box = Array.from({ length: 23 }, (_, n) => ({ ...g.generateCreature(['pipiu', 'roedin', 'kitsu', 'lobisco', 'florinha', 'gelinho', 'escamito'][n % 7], 5 + n), favorite: n === 2 }));
  box.push({ isEgg: true });
  save('caixa', await scenes.boxCard(box, { page: 0, pages: 2, total: 41, title: 'Caixa de Lia' }));
  save('troca', await scenes.tradeCard({ name: 'Lia', creature: c, money: 500, confirmed: true }, { name: 'Caio', creature: g.generateCreature('hipnoz', 30) }));
  save('arena', await scenes.leaderCard(ARENAS[2], { heading: 'ARENA 3  •  VOLT', badgeWon: false }));
  save('liga', await scenes.leaderCard(LEAGUE[4], { heading: 'CAMPEÃO DE PRIMALIS', step: 4 }));
  save('mapa', await scenes.zonesCard(3, { title: 'EXPLORAR' }));
  save('criadouro', await scenes.daycareCard([g.generateCreature('lobisco', 20), { ...g.generateCreature('lobisco', 18), gender: 'F' }], { eggReady: true, compatible: true }));
  save('loja', await scenes.shopCard(['capsula', 'super_capsula', 'ultra_capsula', 'capsula_rapida', 'capsula_crepuscular', 'capsula_marinha'], { title: 'LOJA PRIMAL  •  CÁPSULAS', money: 15400 }));
  console.log('Prévias geradas em', out);
})().catch(e => { console.error(e); process.exit(1); });
