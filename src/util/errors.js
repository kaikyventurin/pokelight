'use strict';
// Erro amigável exibido ao jogador (não é logado como falha)
class UserError extends Error {
  constructor(message, { title = 'Não foi possível continuar', icon = 'alerta' } = {}) {
    super(message);
    this.name = 'UserError';
    this.title = title;
    this.icon = icon;
  }
}
const fail = (msg, opts) => { throw new UserError(msg, opts); };
module.exports = { UserError, fail };
