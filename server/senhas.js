// Links de senha por e-mail (dono, 14/12/2026): o convite do usuário novo (criar a senha) e o "esqueci a senha".
// O link é um token assinado com o fim do hash da senha atual: depois que a senha muda, o link para de valer
// (vale uma vez só). Os campos não são os da sessão (uid): o link nunca serve de sessão, nem a sessão de link.
import { um } from './banco.js';
import { enviarEmailDeSenha } from './email.js';
import { falha } from './http.js';
import { enderecoBase } from './rede.js';
import { criarToken, lerToken } from './seguranca.js';

const PRAZOS = {
  convite: { ms: 7 * 24 * 60 * 60 * 1000, texto: 'por 7 dias' },
  recuperar: { ms: 60 * 60 * 1000, texto: 'por 1 hora' },
};

export function linkDeSenha(usuario, tipo) {
  const token = criarToken({ p: 'senha', u: usuario.id, v: usuario.senha_hash.slice(-12), t: tipo }, PRAZOS[tipo].ms);
  return `${enderecoBase()}/#/senha/${token}`;
}

/** O usuário do link, ou erro 410 quando o link venceu, já foi usado ou a pessoa foi bloqueada. */
export async function usuarioDoLink(token) {
  const dados = lerToken(token);
  if (!dados || dados.p !== 'senha' || !dados.u) falha(410, 'Este link não vale mais. Peça um novo.');
  const u = await um('select * from usuarios where id = ?', dados.u);
  if (!u || u.senha_hash.slice(-12) !== dados.v) falha(410, 'Este link já foi usado ou não vale mais. Peça um novo.');
  if (!u.ativo) falha(403, 'Seu acesso está bloqueado. Fale com o administrador.');
  return { usuario: u, tipo: dados.t === 'convite' ? 'convite' : 'recuperar' };
}

/** Gera o link e manda por e-mail. Devolve { enviado, para, erro, link }. */
export async function mandarLinkDeSenha(usuario, tipo, { responderPara } = {}) {
  const link = linkDeSenha(usuario, tipo);
  const email = await enviarEmailDeSenha({ para: usuario.email, nome: usuario.nome, link, tipo, validade: PRAZOS[tipo].texto, responderPara });
  return { ...email, link };
}
