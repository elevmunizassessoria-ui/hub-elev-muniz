// Arquivos no Google Drive (dono, 11/12/2026): em vez do Supabase Storage, os documentos ficam numa pasta do
// Drive, com uma pasta por cliente e, dentro dela, uma por operação: "<pasta>/Acme Logística/Terminal Santos/Contrato.pdf".
//
// A ponte é um script do Google (scripts/drive/Codigo.gs) publicado como "App da Web" na conta dona da pasta:
// o Hub manda cada pedido com uma senha, e o script grava, lê, move e renomeia no Drive. Sem Google Cloud e sem
// verificação de app (o caminho OAuth pedia domínio verificado e política de privacidade pública).
// Só usa fetch: roda igual no computador (Node) e na função do Supabase (Deno).
//
// Mesma interface das outras guardas de server/arquivos.js: salvar, listar, listarTudo, temConteudo, existe,
// mover, apagar, ler, link; e criarPasta, removerPastaVazia, renomearPasta, que no Drive fazem sentido.
import { Buffer } from 'node:buffer';
import { criarToken } from './seguranca.js';

/** Um pedido à ponte do Google (scripts/drive/Codigo.gs). Também manda os e-mails (server/email.js). */
export async function chamarScript(url, senha, acao, dados = {}) {
  let r;
  try {
    // O script responde com um redirecionamento para o resultado; o fetch segue sozinho.
    r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ senha, acao, ...dados }) });
  } catch (erro) {
    throw new Error(`Google fora do ar: ${erro.message}`);
  }
  const texto = await r.text();
  let j;
  try {
    j = JSON.parse(texto);
  } catch {
    throw new Error(`Google: o script não respondeu como esperado (${r.status}). Confira se ele está publicado para "Qualquer pessoa".`);
  }
  if (!j.ok) {
    const erro = new Error(`Google: ${j.erro}`);
    if (/não encontrado/i.test(j.erro)) erro.status = 404;
    throw erro;
  }
  return j.r;
}

export function guardaDrive({ url, senha, enderecoApi = '/api' }) {
  if (!url || !senha) throw new Error('Google Drive: faltam o endereço do script e a senha.');

  const chamar = (acao, dados) => chamarScript(url, senha, acao, dados);

  return {
    // No Drive a chave é o próprio caminho, com acentos: "Acme Logística/Operação Santos/Contrato.pdf".
    mantemAcentos: true,

    async salvar(k, conteudo, tipo) {
      await chamar('salvar', { caminho: k, tipo, conteudo: Buffer.from(conteudo).toString('base64') });
    },
    listar: (prefixo) => chamar('listar', { caminho: prefixo || '' }),
    listarTudo: (prefixo) => chamar('listarTudo', { caminho: prefixo || '' }),
    temConteudo: (prefixo) => chamar('temConteudo', { caminho: prefixo || '' }),
    existe: (k) => chamar('existe', { caminho: k }),
    async mover(de, para) {
      await chamar('mover', { de, para });
    },
    // Para a lixeira do Drive: dá para recuperar por lá.
    async apagar(chaves) {
      await chamar('apagar', { caminhos: chaves });
    },
    async ler(k) {
      return new Uint8Array(Buffer.from(await chamar('ler', { caminho: k }), 'base64'));
    },
    // O arquivo do Drive é particular: o link passa pelo servidor, que busca no Drive e entrega (vale 5 minutos).
    async link(k, { baixar, nome }) {
      const t = criarToken({ k, b: baixar ? 1 : 0, n: nome }, 5 * 60 * 1000);
      return `${enderecoApi}/arquivo-local?t=${encodeURIComponent(t)}`;
    },
    // A pasta do cliente aparece no Drive assim que ele é cadastrado, mesmo vazia.
    async criarPasta(caminho) {
      await chamar('criarPasta', { caminho });
    },
    async removerPastaVazia(caminho) {
      await chamar('removerPastaVazia', { caminho });
    },
    // Renomear o cliente ou a operação renomeia a pasta no Drive (sem mover arquivo por arquivo).
    async renomearPasta(de, para) {
      await chamar('renomearPasta', { de, para });
    },
    /** Nome da pasta raiz: usado para conferir a ligação. */
    nomeDaRaiz: () => chamar('raiz'),
  };
}
