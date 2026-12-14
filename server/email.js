// E-mails para o cliente (dono, 11/12/2026): ao pedir documentos, o Hub manda o link por e-mail sozinho.
// Quem envia é a ponte do Google (scripts/drive/Codigo.gs), pela conta Google dona da pasta do Drive:
// sem servidor de e-mail nem senha a mais. Limite do Google: 100 e-mails por dia (conta comum).
import { lerConfiguracoes } from './banco.js';
import { chamarScript } from './drive.js';

let ponte = null;

/** Liga o envio de e-mails, se o endereço do script e a senha existirem (lê de process.env ou Deno.env). */
export function configurarEmail(ler) {
  const url = ler('GOOGLE_DRIVE_SCRIPT_URL');
  const senha = ler('GOOGLE_DRIVE_SENHA');
  ponte = url && senha ? { url, senha } : null;
}

export const emailLigado = () => !!ponte;

const escapar = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const dataBR = (iso) => new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });

/** O e-mail do pedido de documentos: saudação, recado, a lista do que falta e o botão do link. */
export function emailDoPedido(s, { remetente } = {}) {
  const empresa = lerConfiguracoes().empresa_nome || 'Elev Muniz';
  const primeiro = (s.cliente_contato || '').trim().split(/\s+/)[0];
  const ola = primeiro ? `Olá, ${primeiro}!` : 'Olá!';
  const itens = s.itens.filter((i) => i.estado !== 'aprovado');
  const prazo = dataBR(s.expira_em);
  const assunto = `${empresa} | Envio de documentos: ${s.operacao_nome}`;

  const texto = [
    ola,
    '',
    `Aqui é da ${empresa}. Para a operação "${s.operacao_nome}", precisamos destes documentos:`,
    ...itens.map((i) => `- ${i.nome}${i.frente_verso ? ' (frente e verso)' : ''}`),
    ...(s.mensagem ? ['', s.mensagem] : []),
    '',
    `Envie por este link (vale até ${prazo}):`,
    s.link,
    '',
    remetente ? `${remetente}, ${empresa}` : empresa,
  ].join('\n');

  const amarelo = '#F0B411';
  const html = `<!doctype html><html><body style="margin:0;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif;color:#18181b">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:10px;overflow:hidden;border:1px solid #e4e4e7">
<tr><td style="background:${amarelo};height:6px;font-size:0;line-height:0">&nbsp;</td></tr>
<tr><td style="padding:28px 28px 8px">
<div style="font-size:13px;font-weight:bold;letter-spacing:.04em;text-transform:uppercase;color:#71717a">${escapar(empresa)}</div>
<h1 style="margin:10px 0 0;font-size:20px;line-height:1.3">${escapar(ola)}</h1>
<p style="margin:12px 0 0;font-size:15px;line-height:1.55">Para a operação <b>${escapar(s.operacao_nome)}</b>, precisamos ${itens.length === 1 ? 'deste documento' : 'destes documentos'}:</p>
</td></tr>
<tr><td style="padding:8px 28px 0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e4e4e7;border-radius:8px">
${itens.map((i, n) => `<tr><td style="padding:10px 14px;font-size:14px;${n ? 'border-top:1px solid #e4e4e7;' : ''}">&#9675;&nbsp; ${escapar(i.nome)}${i.frente_verso ? ' <span style="color:#71717a">(frente e verso)</span>' : ''}</td></tr>`).join('')}
</table>
</td></tr>
${s.mensagem ? `<tr><td style="padding:16px 28px 0"><div style="border-left:3px solid ${amarelo};padding:8px 12px;background:#fafafa;font-size:14px;line-height:1.5;white-space:pre-line">${escapar(s.mensagem)}</div></td></tr>` : ''}
<tr><td align="center" style="padding:24px 28px 8px">
<a href="${escapar(s.link)}" style="display:inline-block;background:${amarelo};color:#18181b;text-decoration:none;font-weight:bold;font-size:15px;padding:13px 26px;border-radius:8px">Enviar documentos</a>
<div style="margin-top:10px;font-size:13px;color:#71717a">O link vale até ${prazo}.</div>
</td></tr>
<tr><td style="padding:16px 28px 26px;font-size:12px;line-height:1.5;color:#a1a1aa">Se o botão não abrir, copie este endereço no navegador:<br><a href="${escapar(s.link)}" style="color:#71717a;word-break:break-all">${escapar(s.link)}</a></td></tr>
</table>
<div style="margin-top:14px;font-size:12px;color:#a1a1aa">${escapar(remetente ? `${remetente}, ${empresa}` : empresa)}</div>
</td></tr></table></body></html>`;

  return { assunto, texto, html, nome: empresa };
}

/**
 * Manda o e-mail do pedido. Nunca derruba o pedido: devolve { enviado, para, erro }.
 * responderPara: o e-mail de quem pediu, para a resposta do cliente ir para ele.
 */
export async function enviarEmailDoPedido(s, { remetente, responderPara } = {}) {
  const para = (s.cliente_email || '').trim();
  if (!para) return { enviado: false, para: '', erro: 'O cliente não tem e-mail cadastrado.' };
  if (!ponte) return { enviado: false, para, erro: 'O envio de e-mails não está ligado neste servidor.' };
  const { assunto, texto, html, nome } = emailDoPedido(s, { remetente });
  try {
    await chamarScript(ponte.url, ponte.senha, 'email', { para, assunto, texto, html, nome, responderPara: responderPara || '' });
    return { enviado: true, para };
  } catch (erro) {
    const motivo = /send_mail|MailApp/i.test(erro.message)
      ? 'o script do Google ainda não tem permissão para enviar e-mail. Abra o script, escolha a função autorizar, clique em Executar e permita.'
      : erro.message.replace(/^Google( Drive)?: /, '');
    return { enviado: false, para, erro: motivo };
  }
}

// --- Senha: convite de usuário novo e "esqueci a senha" (dono, 14/12/2026) -------------------------

/** O e-mail com o link de criar a senha (convite) ou de trocar (recuperar). */
export function emailDeSenha({ nome, link, tipo, validade }) {
  const empresa = lerConfiguracoes().empresa_nome || 'Elev Muniz';
  const primeiro = (nome || '').trim().split(/\s+/)[0];
  const ola = primeiro ? `Olá, ${primeiro}!` : 'Olá!';
  const convite = tipo === 'convite';
  const assunto = convite ? `${empresa} | Crie a sua senha de acesso` : `${empresa} | Troque a sua senha`;
  const frase = convite
    ? `Você recebeu acesso ao sistema da ${empresa}. Clique no botão para criar a sua senha e entrar.`
    : 'Recebemos um pedido para trocar a sua senha. Clique no botão para criar uma senha nova.';
  const botao = convite ? 'Criar minha senha' : 'Trocar minha senha';
  const rodape = convite ? '' : 'Se não foi você que pediu, ignore este e-mail: a sua senha continua a mesma.';

  const texto = [ola, '', frase, '', `${botao} (o link vale ${validade}):`, link, ...(rodape ? ['', rodape] : []), '', empresa].join('\n');

  const amarelo = '#F0B411';
  const html = `<!doctype html><html><body style="margin:0;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif;color:#18181b">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:10px;overflow:hidden;border:1px solid #e4e4e7">
<tr><td style="background:${amarelo};height:6px;font-size:0;line-height:0">&nbsp;</td></tr>
<tr><td style="padding:28px 28px 8px">
<div style="font-size:13px;font-weight:bold;letter-spacing:.04em;text-transform:uppercase;color:#71717a">${escapar(empresa)}</div>
<h1 style="margin:10px 0 0;font-size:20px;line-height:1.3">${escapar(ola)}</h1>
<p style="margin:12px 0 0;font-size:15px;line-height:1.55">${escapar(frase)}</p>
</td></tr>
<tr><td align="center" style="padding:24px 28px 8px">
<a href="${escapar(link)}" style="display:inline-block;background:${amarelo};color:#18181b;text-decoration:none;font-weight:bold;font-size:15px;padding:13px 26px;border-radius:8px">${botao}</a>
<div style="margin-top:10px;font-size:13px;color:#71717a">O link vale ${escapar(validade)} e funciona uma vez só.</div>
</td></tr>
${rodape ? `<tr><td style="padding:12px 28px 0;font-size:13px;line-height:1.5;color:#52525b">${escapar(rodape)}</td></tr>` : ''}
<tr><td style="padding:16px 28px 26px;font-size:12px;line-height:1.5;color:#a1a1aa">Se o botão não abrir, copie este endereço no navegador:<br><a href="${escapar(link)}" style="color:#71717a;word-break:break-all">${escapar(link)}</a></td></tr>
</table>
<div style="margin-top:14px;font-size:12px;color:#a1a1aa">${escapar(empresa)}</div>
</td></tr></table></body></html>`;

  return { assunto, texto, html, nome: empresa };
}

/** Manda o e-mail de senha. Nunca derruba quem chamou: devolve { enviado, para, erro }. */
export async function enviarEmailDeSenha({ para, nome, link, tipo, validade, responderPara }) {
  para = (para || '').trim();
  if (!ponte) return { enviado: false, para, erro: 'O envio de e-mails não está ligado neste servidor.' };
  const { assunto, texto, html, nome: remetente } = emailDeSenha({ nome, link, tipo, validade });
  try {
    await chamarScript(ponte.url, ponte.senha, 'email', { para, assunto, texto, html, nome: remetente, responderPara: responderPara || '' });
    return { enviado: true, para };
  } catch (erro) {
    const motivo = /send_mail|MailApp/i.test(erro.message)
      ? 'o script do Google ainda não tem permissão para enviar e-mail.'
      : erro.message.replace(/^Google( Drive)?: /, '');
    return { enviado: false, para, erro: motivo };
  }
}
