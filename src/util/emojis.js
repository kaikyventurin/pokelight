'use strict';
// Emojis personalizados (roxo + branco) gerados pelo bot e cadastrados como "emojis do aplicativo".
// Nenhum emoji Unicode é usado em textos, botões ou menus — apenas estes.
const { renderEmoji, hasIcon } = require('../render/icons');

const PREFIX = 'pr_';
// chave -> ícone Lucide
const ICONS = {
  home: 'house', perfil: 'user', grupo: 'users', mochila: 'backpack', caixa: 'archive', codex: 'book-open', loja: 'shopping-bag',
  mapa: 'map', explorar: 'compass', batalha: 'swords', trofeu: 'trophy', coroa: 'crown', insignia: 'medal', escudo: 'shield',
  coracao: 'heart', cura: 'heart-pulse', comer: 'utensils', dormir: 'bed', carinho: 'hand-heart', treinar: 'dumbbell',
  brilho: 'sparkles', xp: 'star', moedas: 'coins', diario: 'gift', ovo: 'egg', troca: 'repeat', config: 'settings',
  ajustes: 'sliders-horizontal', canal: 'hash', logs: 'scroll-text', imagem: 'image', ferramentas: 'wrench', lixo: 'trash-2',
  editar: 'pencil', paleta: 'palette', roupa: 'shirt', ok: 'check', nao: 'x', voltar: 'arrow-left', avancar: 'arrow-right',
  ant: 'chevron-left', prox: 'chevron-right', atualizar: 'refresh-cw', info: 'info', alerta: 'triangle-alert', cadeado: 'lock',
  relogio: 'clock', tempo: 'timer', ampulheta: 'hourglass', estetoscopio: 'stethoscope', curativo: 'bandage',
  // elementos
  t_neutro: 'circle', t_chama: 'flame', t_mare: 'droplet', t_flora: 'leaf', t_raio: 'zap', t_gelo: 'snowflake', t_terra: 'mountain',
  t_vento: 'wind', t_toxina: 'biohazard', t_mente: 'brain', t_sombra: 'moon', t_luz: 'sun', t_metal: 'cog', t_bruto: 'hand-fist',
  t_espectro: 'ghost', t_draco: 'paw-print',
  // estados e batalha
  st_burn: 'flame', st_poison: 'skull', st_paralysis: 'zap', st_sleep: 'bed', st_freeze: 'snowflake', confuso: 'orbit',
  critico: 'target', eficaz: 'arrow-up', resistido: 'shield-half', imune: 'circle-slash', sobe: 'arrow-up', desce: 'arrow-down',
  dreno: 'droplets', desmaio: 'heart-crack', vitoria: 'party-popper', bandeira: 'flag', fugir: 'footprints', capsula: 'circle-dot',
  espada: 'sword', golpe: 'zap',
  // itens
  pacote: 'package', remedio: 'pill', seringa: 'syringe', pocao: 'flask-conical', pena: 'feather', sino: 'bell', doce: 'candy',
  fruta: 'apple', carne: 'beef', peixe: 'fish', sopa: 'soup', bolo: 'cake', cafe: 'coffee', biscoito: 'cookie', cristal: 'gem',
  pergaminho: 'scroll', dna: 'dna', trevo: 'clover',
  // diversos
  ajuda: 'circle-help', lista: 'list', busca: 'search', proibido: 'ban', power: 'power', ligado: 'toggle-right', desligado: 'toggle-left',
  grafico: 'chart-bar', premio: 'award', broto: 'sprout', arena: 'castle', liga: 'landmark', acampamento: 'tent', mundo: 'globe',
  enviar: 'send', add_user: 'user-plus', del_user: 'user-x', mais: 'plus', menos: 'minus', reset: 'rotate-ccw', olho: 'eye',
  magia: 'wand-sparkles', femea: 'venus', macho: 'mars', sem_genero: 'circle-dashed', ave: 'bird', inseto: 'bug', pata: 'paw-print',
  brilhinho: 'sparkle', verificado: 'badge-check', sim: 'circle-check', xis: 'circle-x', camadas: 'layers', grade: 'grid-3x3',
  etiqueta: 'tag', foguete: 'rocket', neve: 'mountain-snow', arvores: 'trees', ondas: 'waves', amanhecer: 'sunrise',
  banho: 'droplets', favorito: 'star', ingresso: 'ticket', som: 'volume-2', machado: 'axe', esquilo: 'squirrel', caixa_item: 'box', globo: 'globe',
  ping: 'activity', sinal: 'wifi', servidor: 'server', banco: 'database', cpu: 'cpu', velocidade: 'gauge', missao: 'list-checks',
  semana: 'calendar-days', castelo: 'castle', mercador: 'store', escada: 'chevrons-up', dia: 'calendar-check', nivel: 'trending-up', alvo: 'target',
  r_comum: 'circle', r_incomum: 'sparkle', r_raro: 'gem', r_epico: 'sparkles', r_lendario: 'crown', r_mitico: 'wand-sparkles', r_ultramitico: 'orbit', r_celestial: 'sun'
};

// ícones de itens, zonas e arenas
const ITEM_ICON = {
  capsula: 'capsula', super_capsula: 'capsula', ultra_capsula: 'capsula', capsula_rapida: 'capsula', capsula_crepuscular: 'capsula',
  capsula_marinha: 'capsula', capsula_tropical: 'capsula', capsula_mestra: 'capsula', pocao: 'pocao', super_pocao: 'pocao', hiper_pocao: 'seringa', pocao_maxima: 'pocao',
  reviver: 'pena', reviver_max: 'pena', antidoto: 'remedio', pomada: 'curativo', relaxante: 'remedio', sino: 'sino', aquecedor: 'remedio',
  cura_total: 'cura', elixir: 'pocao', remedio: 'estetoscopio', baga_doce: 'fruta', pao_mel: 'biscoito', peixe_assado: 'peixe',
  ensopado: 'sopa', banquete: 'carne', doce_estelar: 'doce', cafe_forte: 'cafe', cristal_igneo: 'cristal', cristal_marinho: 'cristal',
  cristal_trovao: 'cristal', cristal_solar: 'cristal', cristal_lunar: 'cristal', cristal_glacial: 'cristal', cristal_prismatico: 'cristal', fruto_ancestral: 'fruta',
  essencia_genetica: 'dna', pergaminho_temperamento: 'pergaminho', amuleto_sorte: 'trevo', ovo_misterioso: 'ovo'
};
const ZONE_ICON = { campos: 'broto', floresta: 'arvores', cavernas: 'cristal', costa: 'ondas', vulcao: 't_chama', pico: 'neve', ruinas: 'liga', ceu: 't_raio', santuario: 'magia',
  aurora: 'ondas', manguezal: 'arvores', dunas: 't_terra', selva: 'broto', pantano: 't_toxina', abismo: 't_mare', cidadela: 't_metal', prismas: 'cristal', ninho: 'magia' };
const CAT_ICON = { capsula: 'capsula', cura: 'pocao', comida: 'comer', evolucao: 'cristal', especial: 'diario' };

const ids = new Map(); // nome -> id
let ready = false;

function e(key) {
  const id = ids.get(key);
  return id ? `<:${PREFIX}${key}:${id}>` : '';
}
// objeto de emoji para botões e menus
function eo(key) {
  const id = ids.get(key);
  return id ? { id, name: `${PREFIX}${key}` } : undefined;
}
// substitui {chave} por emoji nos textos gerados pelo motor
const fx = text => String(text).replace(/\{([a-z_0-9]+)\}/g, (m, k) => (ICONS[k] ? e(k) : m));
// remove tokens (para textos dentro de imagens)
const strip = text => String(text).replace(/\{([a-z_0-9]+)\}\s?/g, '').replace(/\*\*/g, '');

// imagem do emoji no CDN (para miniaturas de seções Components V2)
function emojiUrl(key) {
  const id = ids.get(key);
  return id ? `https://cdn.discordapp.com/emojis/${id}.png?size=128&quality=lossless` : null;
}
// usado pelos testes para simular emojis já sincronizados
const setIds = map => { for (const [k, v] of Object.entries(map)) ids.set(k, v); };

const typeE = t => e(`t_${t}`);
// emojis dos elementos; quem tem todos (mais de 2) aparece como "Todos os elementos"
const typesE = (types, names = false) => (types.length > 2 ? `${e('r_celestial')} Todos os elementos`
  : types.map(t => (names ? `${typeE(t)} ${require('../data/types').TYPES[t].name}` : typeE(t))).join(names ? '  ' : ''));
const itemE = id => e(ITEM_ICON[id] || 'pacote');
const zoneE = id => e(ZONE_ICON[id] || 'mapa');

// Sincroniza os emojis do aplicativo (cria os que faltam)
async function sync(client, log = console) {
  try {
    const existing = await client.application.emojis.fetch();
    for (const em of existing.values()) if (em.name.startsWith(PREFIX)) ids.set(em.name.slice(PREFIX.length), em.id);
    const missing = Object.entries(ICONS).filter(([k, icon]) => !ids.has(k) && hasIcon(icon));
    if (missing.length) log.info?.(`[Emojis] Criando ${missing.length} emojis personalizados...`) ?? log.log(`[Emojis] Criando ${missing.length}...`);
    for (const [key, icon] of missing) {
      try {
        const attachment = await renderEmoji(icon);
        const created = await client.application.emojis.create({ attachment, name: `${PREFIX}${key}` });
        ids.set(key, created.id);
      } catch (err) {
        console.error('[Emojis] Falha ao criar', key, err.message);
      }
    }
    ready = true;
    console.log(`[Emojis] ${ids.size} emojis personalizados prontos.`);
  } catch (err) {
    console.error('[Emojis] Não foi possível sincronizar:', err.message);
  }
}

module.exports = { ICONS, ITEM_ICON, ZONE_ICON, CAT_ICON, e, eo, emojiUrl, setIds, fx, strip, typeE, typesE, itemE, zoneE, sync, isReady: () => ready, PREFIX };
