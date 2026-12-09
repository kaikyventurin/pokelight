'use strict';
// Construtores de Components V2 (JSON puro) + respostas padronizadas.
const { MessageFlags, AttachmentBuilder } = require('discord.js');
const { ACCENT } = require('../render/theme');
const { e, eo, emojiUrl } = require('./emojis');

const V2 = MessageFlags.IsComponentsV2;
const EPHEMERAL = MessageFlags.Ephemeral;
const STYLE = { primary: 1, secondary: 2, success: 3, danger: 4, link: 5 };

const text = content => ({ type: 10, content: String(content).slice(0, 4000) });
const sep = (divider = true, large = false) => ({ type: 14, divider, spacing: large ? 2 : 1 });
const thumb = url => ({ type: 11, media: { url } });
const section = (texts, accessory) => ({ type: 9, components: [].concat(texts).slice(0, 3).map(t => (typeof t === 'string' ? text(t) : t)), accessory });
const gallery = (...names) => ({ type: 12, items: names.filter(Boolean).map(n => ({ media: { url: n.startsWith('http') ? n : `attachment://${n}` } })) });
const container = (...children) => ({ type: 17, accent_color: ACCENT, components: children.flat(Infinity).filter(Boolean) });

function btn(custom_id, label, { style = 'secondary', icon, disabled = false } = {}) {
  const b = { type: 2, style: STYLE[style] || style, custom_id, disabled: !!disabled };
  if (label) b.label = String(label).slice(0, 80);
  const emoji = icon && eo(icon);
  if (emoji) b.emoji = emoji;
  if (!b.label && !b.emoji) b.label = '•';
  return b;
}
const link = (url, label, icon) => { const b = { type: 2, style: 5, url, label }; const em = icon && eo(icon); if (em) b.emoji = em; return b; };
const row = (...components) => { const c = components.flat().filter(Boolean); return c.length ? { type: 1, components: c.slice(0, 5) } : null; };
// divide uma lista de botões em linhas de até 5
const rows = buttons => { const out = []; const list = buttons.filter(Boolean); for (let i = 0; i < list.length; i += 5) out.push(row(...list.slice(i, i + 5))); return out; };

function select(custom_id, placeholder, options, { min = 1, max = 1, disabled = false } = {}) {
  const opts = options.slice(0, 25).map(o => {
    const opt = { label: String(o.label).slice(0, 100), value: String(o.value).slice(0, 100) };
    if (o.description) opt.description = String(o.description).slice(0, 100);
    const em = o.icon && eo(o.icon);
    if (em) opt.emoji = em;
    if (o.default) opt.default = true;
    return opt;
  });
  if (!opts.length) opts.push({ label: 'Nada disponível', value: 'none' });
  return row({ type: 3, custom_id, placeholder: String(placeholder).slice(0, 150), min_values: Math.min(min, opts.length), max_values: Math.min(max, opts.length), options: opts, disabled: disabled || !options.length });
}
const channelSelect = (custom_id, placeholder, { min = 0, max = 1, types = [0, 5], defaults = [] } = {}) =>
  row({ type: 8, custom_id, placeholder, min_values: min, max_values: max, channel_types: types, default_values: defaults.map(id => ({ id, type: 'channel' })) });
const roleSelect = (custom_id, placeholder, { min = 0, max = 1, defaults = [] } = {}) =>
  row({ type: 6, custom_id, placeholder, min_values: min, max_values: max, default_values: defaults.map(id => ({ id, type: 'role' })) });

const userSelect = (custom_id, placeholder, { min = 1, max = 1 } = {}) => row({ type: 5, custom_id, placeholder, min_values: min, max_values: max });

// Cabeçalho padrão: ícone + título + subtítulo
const header = (icon, title, sub) => text(`## ${e(icon)} ${title}${sub ? `\n-# ${sub}` : ''}`);

// ── Blocos de layout ──
// Título com o ícone grande à direita (seção com miniatura). Sem emojis sincronizados, vira um cabeçalho comum.
function hero(icon, title, sub, { thumb, lines } = {}) {
  const url = thumb || emojiUrl(icon);
  const head = text(`## ${title}${sub ? `\n-# ${sub}` : ''}`);
  const extra = [].concat(lines || []).filter(Boolean).map(l => (typeof l === 'string' ? text(l) : l));
  if (!url) return [header(icon, title, sub), ...extra];
  return section([head, ...extra.slice(0, 2)], thumb_(url));
}
const thumb_ = url => ({ type: 11, media: { url } });
// Linha de lista com um botão ao lado
const item = (content, button) => {
  const parts = [].concat(content).filter(Boolean);
  if (!button) return text(parts.join('\n'));
  return section(parts.map(t => (typeof t === 'string' ? text(t) : t)), button);
};
// Título de bloco
const title = (icon, label, sub) => text(`### ${e(icon)} ${label}${sub ? `\n-# ${sub}` : ''}`);
// Campos: [ícone, rótulo, valor] por linha
const fields = list => text(list.filter(Boolean).map(f => (Array.isArray(f) ? `${e(f[0])} **${f[1]}** ${f[2]}` : f)).join('\n'));
// Espaço sem linha (separa grupos)
const gap = () => sep(false, true);
// Rodapé de navegação: linha divisória + botões
const footer = (...buttons) => [sep(), row(...buttons)];
// Barra de progresso em texto (para campos)
const meter = (pct, size = 10) => { const n = Math.round(Math.max(0, Math.min(1, pct || 0)) * size); return `\`${'█'.repeat(n)}${'░'.repeat(size - n)}\``; };

// Rede de segurança: o Discord recusa a mensagem inteira se dois componentes tiverem o mesmo custom_id.
// Mantém o primeiro, descarta as repetições (e linhas que ficarem vazias) e avisa no console.
function dedupe(list, seen = new Set()) {
  const out = [];
  for (const c of list) {
    if (!c || typeof c !== 'object') { out.push(c); continue; }
    if (c.custom_id) {
      if (seen.has(c.custom_id)) { console.warn('[UI] custom_id repetido descartado:', c.custom_id); continue; }
      seen.add(c.custom_id);
    }
    if (c.accessory?.custom_id) {
      if (seen.has(c.accessory.custom_id)) console.warn('[UI] custom_id repetido em acessório:', c.accessory.custom_id);
      seen.add(c.accessory.custom_id);
    }
    if (Array.isArray(c.components)) {
      const inner = dedupe(c.components, seen);
      if (c.type === 1 && !inner.length) continue;
      const same = inner.length === c.components.length && inner.every((x, k) => x === c.components[k]);
      out.push(same ? c : { ...c, components: inner });
    } else out.push(c);
  }
  return out;
}

// Rede de segurança de tamanho: o Discord recusa a mensagem se o texto somado passar de 4000 caracteres.
// Corta o fim dos textos mais longos (mantendo as linhas inteiras) até caber.
const TEXT_LIMIT = 3900;
function fitText(list) {
  const texts = [];
  const walk = arr => { for (const c of arr || []) { if (!c || typeof c !== 'object') continue; if (c.type === 10) texts.push(c); walk(c.components); } };
  walk(list);
  let total = texts.reduce((a, c) => a + String(c.content).length, 0);
  while (total > TEXT_LIMIT) {
    const big = texts.reduce((a, c) => (String(c.content).length > String(a.content).length ? c : a));
    const cur = String(big.content);
    const over = total - TEXT_LIMIT + 2;
    if (cur.length <= 40) break;
    let cut = cur.slice(0, Math.max(20, cur.length - over));
    const nl = cut.lastIndexOf('\n');
    if (nl > cut.length * 0.5) cut = cut.slice(0, nl);
    big.content = `${cut}\n…`;
    total -= cur.length - big.content.length;
  }
  return list;
}

// Monta o payload final
function view(components, { files = [], ephemeral = false } = {}) {
  const payload = { components: fitText(dedupe([].concat(components).filter(Boolean))), flags: V2 | (ephemeral ? EPHEMERAL : 0), allowedMentions: { parse: [] } };
  if (files.length) payload.files = files.map(f => (f instanceof AttachmentBuilder ? f : new AttachmentBuilder(f.data, { name: f.name })));
  return payload;
}
const file = (data, name) => ({ data, name });

// Edita a resposta/mensagem atual (deferindo se necessário)
async function send(i, payload) {
  const edit = { components: payload.components, files: payload.files || [], attachments: [], flags: V2, allowedMentions: { parse: [] } };
  if (!i.deferred && !i.replied) {
    if (i.isMessageComponent?.() || (i.isModalSubmit?.() && i.isFromMessage?.())) await i.deferUpdate();
    else await i.deferReply({ flags: payload.flags & EPHEMERAL ? EPHEMERAL : undefined });
  }
  return i.editReply(edit);
}

// Nova mensagem (não substitui a atual)
async function sendNew(i, payload) {
  if (i.deferred || i.replied) return i.followUp(payload);
  return i.reply(payload);
}

function errorView(title, message, icon = 'alerta') {
  return view(container(text(`### ${e(icon)} ${title}\n${message}`)), { ephemeral: true });
}

async function sendError(i, title, message, icon) {
  const payload = errorView(title, message, icon);
  try {
    if (i.deferred || i.replied) return await i.followUp(payload);
    return await i.reply(payload);
  } catch { /* interação expirada */ }
}

// Modal com componentes "label"
const input = (custom_id, label, { value = '', paragraph = false, required = true, min = 0, max = 100, placeholder } = {}) => ({
  type: 18, label: String(label).slice(0, 45),
  component: { type: 4, custom_id, style: paragraph ? 2 : 1, required, min_length: min, max_length: max, ...(value !== '' && value != null ? { value: String(value).slice(0, max) } : {}), ...(placeholder ? { placeholder } : {}) }
});
const labelSelect = (label, sel, description) => ({ type: 18, label: String(label).slice(0, 45), ...(description ? { description } : {}), component: sel.components[0] });
const modal = (custom_id, title, ...components) => ({ custom_id, title: String(title).slice(0, 45), components: components.flat().filter(Boolean) });

// Lê um valor de modal (texto ou seleção)
function field(i, id) {
  try { return i.fields.getTextInputValue(id); } catch { /* não é texto */ }
  const f = i.fields?.fields?.get?.(id);
  if (f) return f.values ?? f.value;
  return null;
}

module.exports = { V2, EPHEMERAL, text, sep, thumb, section, hero, item, title, fields, gap, footer, meter, gallery, container, btn, link, row, rows, select, channelSelect, roleSelect, userSelect, header, view, file, send, sendNew, errorView, sendError, input, labelSelect, modal, field };
