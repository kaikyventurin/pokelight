'use strict';
// Testes do motor do jogo (sem Discord e sem banco). Rode com: npm test
const test = require('node:test');
const assert = require('node:assert');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const B = require('../src/engine/battle');
const { generateCreature, wildFor, randomTrainer } = require('../src/engine/generate');
const { tick, isSleeping, sleepDuration, canAct } = require('../src/engine/care');
const { xpForLevel, calcStats, defaultMoves, evolutionFor } = require('../src/engine/stats');
const { captureChance } = require('../src/engine/capture');
const { effectiveness } = require('../src/data/types');
const { ITEMS } = require('../src/data/items');
const { SPECIES } = require('../src/data/species');
const { ZONES } = require('../src/data/world');

function seeded(seed = 42) { return () => ((seed = (seed * 16807) % 2147483647) / 2147483647); }
function battle(kind = 'wild', a = 'fagulho', b = 'roedin') {
  return B.createBattle({
    id: 't', kind,
    sides: [
      { id: 'p', name: 'Jogador', team: [B.makeBattler(generateCreature(a, 30))] },
      { id: 'w', name: 'Selvagem', ai: kind !== 'pvp', team: [B.makeBattler(generateCreature(b, 10), { fullHeal: true })] }
    ]
  });
}

test('verificação estática do projeto passa', () => {
  execFileSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'check.js')], { stdio: 'pipe' });
});

test('tabela de tipos: vantagens e imunidades', () => {
  assert.strictEqual(effectiveness('chama', ['flora']), 2);
  assert.strictEqual(effectiveness('mare', ['chama', 'terra']), 4);
  assert.strictEqual(effectiveness('raio', ['terra']), 0);
  assert.strictEqual(effectiveness('neutro', ['neutro']), 1);
});

test('XP cresce com o nível e atributos são positivos', () => {
  for (const g of ['rapido', 'medio', 'medio_lento', 'lento']) {
    for (let l = 2; l < 100; l++) assert.ok(xpForLevel(g, l + 1) > xpForLevel(g, l), `${g} ${l}`);
  }
  for (const id of Object.keys(SPECIES)) {
    const s = calcStats(id, 50, {}, {}, 'equilibrado');
    for (const v of Object.values(s)) assert.ok(v > 0);
    assert.ok(defaultMoves(id, 50).length >= 1, id);
  }
});

test('evolução por nível, item e troca', () => {
  assert.strictEqual(evolutionFor('fagulho', { level: 16 }), 'labareon');
  assert.strictEqual(evolutionFor('fagulho', { level: 15 }), null);
  assert.strictEqual(evolutionFor('florinha', { item: 'cristal_solar' }), 'petalis');
  assert.strictEqual(evolutionFor('hipnoz', { trade: true }), 'oraculon');
});

test('batalha selvagem termina com vencedor e o selvagem nunca recebe XP', () => {
  const rng = seeded(7);
  const st = battle();
  for (let n = 0; n < 100 && !st.over; n++) {
    if (st.needSwitch[0]) { B.submit(st, 0, { type: 'switch', index: 0 }); continue; }
    const idx = st.sides[0].team[0].moves.findIndex(m => m.pp > 0);
    B.submit(st, 0, { type: 'move', index: idx });
    B.autoAI(st, rng);
    B.resolveTurn(st, rng);
  }
  assert.ok(st.over, 'a batalha deveria terminar');
  assert.ok([0, 1].includes(st.winner));
  assert.strictEqual(st.sides[1].team[0].xpGained, 0);
});

test('cápsula mestra sempre captura', () => {
  const st = battle();
  B.submit(st, 0, { type: 'capture', item: 'capsula_mestra' });
  B.autoAI(st);
  B.resolveTurn(st);
  assert.ok(st.over);
  assert.strictEqual(st.endReason, 'capture');
});

test('captura fica mais fácil com PV baixo e estado', () => {
  const target = B.makeBattler(generateCreature('roedin', 10), { fullHeal: true });
  const full = captureChance(target, ITEMS.capsula, { rng: () => 0.99 }).chance;
  target.hp = 1; target.status = 'sleep';
  const weak = captureChance(target, ITEMS.capsula, { rng: () => 0.99 }).chance;
  assert.ok(weak > full);
});

test('não pode fugir nem capturar contra treinador', () => {
  const st = battle('npc');
  assert.throws(() => B.submit(st, 0, { type: 'run' }));
  assert.throws(() => B.submit(st, 0, { type: 'capture', item: 'capsula' }));
});

test('PvP espera as duas ações antes de resolver', () => {
  const st = battle('pvp');
  B.submit(st, 0, { type: 'move', index: 0 });
  assert.strictEqual(B.ready(st), false);
  B.submit(st, 1, { type: 'move', index: 0 });
  assert.strictEqual(B.ready(st), true);
  B.resolveTurn(st);
  assert.strictEqual(st.turn, 2);
});

test('cuidados: fome cai, sono recupera energia', () => {
  const H = 3600_000; const now = Date.now();
  const base = { hunger: 80, energy: 20, happiness: 70, health: 100, updatedAt: new Date(now - 2 * H), sleepingUntil: null };
  const awake = tick(base, now);
  assert.ok(awake.hunger < 80);
  const slept = tick({ ...base, sleepingUntil: new Date(now + H) }, now);
  assert.ok(slept.energy > awake.energy);
  assert.ok(isSleeping({ sleepingUntil: new Date(now + 1000) }, now));
  assert.ok(sleepDuration({ energy: 0 }) <= 2 * H);
  assert.match(canAct({ ...awake, energy: 5 }, { energy: 20 }), /cansado/);
});

test('aparições e treinadores respeitam a zona', () => {
  for (const z of ZONES) {
    for (let n = 0; n < 20; n++) {
      const { zone, creature } = wildFor(z.id, { shinyRate: 512 });
      assert.strictEqual(zone, z.id);
      assert.ok(z.species.includes(creature.speciesId));
    }
    const npc = randomTrainer(z);
    assert.ok(npc.team.length >= 1 && npc.money > 0);
  }
});

test('comandos e IDs de componentes são válidos', () => {
  const { commandData, byNs } = require('../src/router');
  const data = commandData();
  const names = data.map(d => d.name);
  assert.strictEqual(new Set(names).size, names.length);
  assert.deepStrictEqual(names.sort(), ['index', 'jogar', 'painel', 'perfil', 'ping']);
  for (const d of data) { assert.match(d.name, /^[a-z]{2,32}$/); assert.ok(d.description.length <= 100); }
  for (const ns of byNs.keys()) assert.ok(ns.length <= 4 && !ns.includes(':'));
});

test('p!jogar é reconhecido pelo prefixo e por menção', () => {
  const play = require('../src/modules/play');
  const client = { user: { id: '42' } };
  const parse = content => play.parse({ content }, client);
  assert.strictEqual(parse('p!jogar'), 'jogar');
  assert.strictEqual(parse('P!JOGAR'), 'jogar');
  assert.strictEqual(parse('p! jogar agora'), 'jogar');
  assert.strictEqual(parse('p!j'), 'jogar');
  assert.strictEqual(parse('<@42> jogar'), 'jogar');
  assert.strictEqual(parse('<@!42>jogar'), 'jogar');
  assert.strictEqual(parse('<@7> jogar'), null);
  assert.strictEqual(parse('p!perfil <@5>'), 'perfil');
  assert.strictEqual(parse('p!ping'), 'ping');
  assert.strictEqual(parse('p!menu'), null);
  assert.strictEqual(parse('jogar'), null);
  assert.strictEqual(parse(''), null);
});

test('nível de treinador, conquistas e missões', () => {
  const journey = require('../src/services/journey');
  const t = { userId: '9', money: 0, items: new Map(), badges: [], codex: { caught: [] }, achievements: [], bonusXp: 0, missions: {},
    stats: { captures: 0, battlesWon: 0, moneyEarned: 0, expeditions: 0, explorations: 0, cares: 0, evolutions: 0, eggsHatched: 0 } };
  assert.strictEqual(journey.level(t).level, 1);
  t.bonusXp = journey.xpToReach(10); assert.strictEqual(journey.level(t).level, 10);
  t.bonusXp = 1e9; assert.strictEqual(journey.level(t).level, journey.MAX_LEVEL);
  t.bonusXp = 0;
  // conquistas: 10 capturas libera Colecionador I
  t.stats.captures = 10;
  const r = journey.claimAchievements(t);
  assert.ok(r.count >= 1 && t.achievements.includes('cap_1') && t.money > 0 && t.bonusXp > 0);
  assert.strictEqual(journey.claimAchievements(t).count, 0);
  // missões: mesmas para o mesmo jogador no mesmo dia, progresso conta a partir da virada
  const now = Date.UTC(2026, 11, 7, 15);
  assert.ok(journey.roll(t, null, now));
  assert.strictEqual(t.missions.daily.length, 3);
  assert.strictEqual(new Set(t.missions.daily).size, 3);
  assert.ok(!journey.roll(t, null, now + 3600_000));
  const first = [...t.missions.daily];
  const def = journey.DAILY.find(d => d.id === first[0]);
  t.stats[def.stat] += def.goal;
  const st = journey.missions(t, now);
  assert.ok(st.daily[0].done && st.claimable >= 1);
  const money = t.money;
  assert.ok(journey.claimMissions(t).count >= 1 && t.money >= money);
  assert.strictEqual(journey.claimMissions(t).count, 0);
  // dia seguinte (após meia-noite de Brasília) sorteia novas missões
  assert.ok(journey.roll(t, null, Date.UTC(2026, 11, 8, 4)));
  assert.strictEqual(t.missions.dailyClaimed.length, 0);
  // módulos desligados ficam fora do sorteio
  const t2 = { userId: '10', stats: {}, missions: {} };
  journey.roll(t2, { modules: { explore: false, expedition: false, care: false, breeding: false } }, now);
  for (const id of t2.missions.daily) assert.ok(!['exp', 'expd', 'care', 'egg'].includes(id));
});

test('limite de nível por cidade', () => {
  const { CITIES, levelCap, cityOf, MAX_LEVEL } = require('../src/data/world');
  const { fitToCap, MIN_LEVEL } = require('../src/engine/generate');
  const { MAX_LEVEL: STAT_MAX } = require('../src/engine/stats');
  assert.strictEqual(MAX_LEVEL, 120);
  assert.strictEqual(STAT_MAX, 120);
  assert.strictEqual(cityOf({ badges: [] }).id, 'c1');
  assert.strictEqual(levelCap({ badges: [] }), 15);
  assert.strictEqual(levelCap({ badges: ['a1', 'a2'] }), 29);
  // ginásio de cada cidade fica de 3 a 5 níveis acima do limite dela (1º: Nv. 18 a 20)
  const { ARENAS } = require('../src/data/world');
  ARENAS.forEach((a, n) => assert.ok(a.team.every(([, lv]) => lv >= CITIES[n].cap + 3 && lv <= CITIES[n].cap + 5), a.leader));
  assert.strictEqual(cityOf({ badges: Array(8).fill('x') }).id, 'c9');
  for (let n = 1; n < CITIES.length; n++) assert.ok(CITIES[n].cap > CITIES[n - 1].cap);
  // selvagens respeitam o limite em todas as zonas
  for (const z of ZONES) {
    for (const cap of [5, 13, 20, 39]) {
      for (let k = 0; k < 40; k++) {
        const { creature } = wildFor(z.id, { cap, legendaries: true });
        assert.ok(creature.level <= cap, `${z.id}: ${creature.speciesId} Nv. ${creature.level} > ${cap}`);
      }
    }
  }
  // ajuste ao limite preserva espécie, genes e brilho
  const big = generateCreature('fagulho', 40, { shiny: true });
  const fit = fitToCap(big, 5);
  assert.strictEqual(fit.level, 5);
  assert.strictEqual(fit.speciesId, 'fagulho');
  assert.deepStrictEqual(fit.genes, big.genes);
  assert.ok(fit.shiny && fit.hp < big.hp && fit.moves.length >= 1);
  assert.strictEqual(fitToCap(big, 60), big);
  assert.ok(Object.values(MIN_LEVEL).every(v => v >= 1 && v <= 120));
});

test('Códex com 50 famílias no continente e 27 no arquipélago, todas com linha evolutiva', () => {
  const { SPECIES: ALL, STARTERS, baseForm } = require('../src/data/species');
  const { REMOVED } = require('../src/data/removed');
  const { learnset } = require('../src/engine/stats');
  const list = Object.values(ALL);
  const families = new Set(list.filter(s => !['lendario', 'mitico', 'ultramitico', 'celestial'].includes(s.rarity)).map(s => baseForm(s.id)));
  const byRegion = r => [...families].filter(b => ALL[b].region === r).length;
  assert.strictEqual(byRegion('r1'), 50);
  assert.strictEqual(byRegion('r2'), 27);
  for (const b of families) assert.ok(ALL[b].evo, `${b} sem linha evolutiva`);
  assert.strictEqual(new Set(list.map(s => s.name.toLowerCase())).size, list.length, 'nomes únicos');
  // toda espécie retirada tem substituta válida para os dados salvos
  for (const [old, to] of Object.entries(REMOVED)) { assert.ok(!ALL[old], old); assert.ok(ALL[to], `${old} → ${to}`); }
  assert.strictEqual(STARTERS.length, 3);
  for (const sp of list) {
    assert.ok(sp.types.length >= 1 && (sp.types.length <= 2 || (sp.rarity === 'celestial' && sp.types.length === 16)), sp.id);
    assert.ok(Object.values(sp.base).every(v => v >= 5 && v <= 160), `${sp.id} atributos`);
    if (sp.evo) assert.ok(ALL[sp.evo.to], `${sp.id} → ${sp.evo.to}`);
    assert.ok(learnset(sp.id).length >= 6, `${sp.id} golpes`);
    assert.ok(sp.desc.length > 10, `${sp.id} descrição`);
  }
  // toda espécie não lendária pode ser encontrada na natureza ou obtida por evolução
  const placed = new Set(ZONES.flatMap(z => z.species));
  const evolved = new Set(list.filter(s => s.evo).map(s => s.evo.to));
  for (const sp of list) if (!['mitico', 'ultramitico', 'celestial'].includes(sp.rarity) && !sp.starter) assert.ok(placed.has(sp.id) || evolved.has(sp.id), `${sp.id} inalcançável`);
});

test('arte vetorial própria para cada espécie e evolução', () => {
  const { createCanvas } = require('@napi-rs/canvas');
  const { renderSpecies, design, draw } = require('../src/render/art');
  const { SPECIES: ALL } = require('../src/data/species');
  const looks = new Set();
  for (const id of Object.keys(ALL)) {
    const png = renderSpecies(id);
    assert.ok(png && png.length > 8000, `${id} sem arte`);
    const c = createCanvas(512, 512); const x = c.getContext('2d'); draw(x, ALL[id]);
    const px = x.getImageData(0, 0, 512, 512).data; let filled = 0;
    for (let i = 3; i < px.length; i += 16) if (px[i] > 40) filled++;
    assert.ok(filled > 2500, `${id} arte vazia (${filled})`);
    const d = design(ALL[id]);
    looks.add(`${d.arch}|${JSON.stringify(d.f)}|${d.skin}|${d.st}`);
  }
  // nenhuma evolução repete exatamente o desenho de outra espécie
  assert.strictEqual(looks.size, Object.keys(ALL).length);
});

test('turno em partes: um quadro entre a ação do primeiro e a do segundo', () => {
  const st = battle('pvp');
  B.submit(st, 0, { type: 'move', index: 0 });
  B.submit(st, 1, { type: 'move', index: 0 });
  const frames = B.resolveTurn(st, seeded(3));
  assert.ok(Array.isArray(frames));
  assert.ok(frames.length <= 1);
  if (frames.length) {
    assert.ok(frames[0].logLen <= st.log.length);
    assert.strictEqual(frames[0].sides.length, 2);
  }
});

test('XP: rende mais contra adversário de nível maior e capturar também dá XP', () => {
  assert.ok(B.levelFactor(40, 20) > B.levelFactor(20, 20));
  assert.ok(B.levelFactor(10, 40) < 1);
  const st = battle();
  B.submit(st, 0, { type: 'capture', item: 'capsula_mestra' });
  B.autoAI(st);
  B.resolveTurn(st);
  assert.ok(st.sides[0].team[0].xpGained > 0);
});

test('treinador aleatório respeita o limite de nível', () => {
  for (const z of ZONES) {
    const npc = randomTrainer(z, Math.random, 8);
    assert.ok(npc.team.every(c => c.level <= 8), `${z.id}: ${npc.team.map(c => c.level)}`);
  }
});

test('XP de uma vez nunca passa de 2 níveis', () => {
  const { xpForLevel } = require('../src/engine/stats');
  const g = SPECIES.fagulho.growth;
  const xp = xpForLevel(g, 6);
  const capped = B.xpCap('fagulho', 6, xp, 1e9);
  assert.strictEqual(xp + capped, xpForLevel(g, 8));
  assert.strictEqual(B.xpCap('fagulho', 6, xp, 10), 10);
});

test('Regiões: zonas, ginásios, Liga e iniciais próprios, e progresso somado', () => {
  const { REGIONS, REGION_LIST, ZONES, ALL_ARENAS, cityOf, levelCap } = require('../src/data/world');
  const { SPECIES: ALL, ORDER, startersOf } = require('../src/data/species');
  const regions = require('../src/services/regions');
  assert.strictEqual(new Set(ZONES.map(z => z.id)).size, ZONES.length, 'ids de zona únicos');
  assert.strictEqual(new Set(ALL_ARENAS.map(a => a.id)).size, ALL_ARENAS.length, 'ids de ginásio únicos');
  for (const r of REGION_LIST) {
    assert.strictEqual(r.zones.length, 9, r.id);
    assert.strictEqual(r.arenas.length, 8, r.id);
    assert.strictEqual(r.league.length, 5, r.id);
    assert.strictEqual(r.cities.length, 9, r.id);
    assert.strictEqual(startersOf(r.id).length, 3, r.id);
    for (const z of r.zones) for (const id of z.species) assert.strictEqual(ALL[id].region, r.id, `${id} fora da região em ${z.id}`);
  }
  // as espécies novas ficam no fim do Códex (a numeração antiga não muda)
  const firstR2 = ORDER.findIndex(id => ALL[id].region === 'r2');
  assert.strictEqual(ALL.seraphyx.num, firstR2);
  assert.ok(ORDER.slice(firstR2).every(id => ALL[id].region === 'r2'));
  // treinador no arquipélago com o continente guardado
  const t = { region: 'r2', badges: ['b1', 'b2'], leagueWins: 0, money: 10, regionSaves: { r1: { badges: ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8'], leagueWins: 2, money: 999 } } };
  assert.strictEqual(regions.totalBadges(t), 10);
  assert.strictEqual(regions.totalLeagueWins(t), 2);
  assert.ok(regions.unlocked(t, 'r2'));
  assert.strictEqual(cityOf(t).name, REGIONS.r2.cities[2].name);
  assert.strictEqual(levelCap(t), REGIONS.r2.cities[2].cap);
  assert.ok(!regions.unlocked({ region: 'r1', badges: [], leagueWins: 0 }, 'r2'));
});
