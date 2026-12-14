// Copia os documentos que já estão no Supabase Storage (o Hub online) para o Google Drive, na estrutura
// "Cliente/Operação/Documento.pdf", e cria a pasta de cada cliente e de cada operação (mesmo vazias).
// Os dados de exemplo ficam de fora (com --exemplos, entram também). Não apaga nada do Supabase. Pode rodar de novo: o que já está no Drive é pulado.
//
//   node --env-file-if-exists=.env scripts/migrar-para-drive.mjs --simular   (só mostra o que faria)
//   node --env-file-if-exists=.env scripts/migrar-para-drive.mjs             (copia)
//
// Precisa: o login da CLI do Supabase (npx supabase login) e, no .env, GOOGLE_DRIVE_SCRIPT_URL e GOOGLE_DRIVE_SENHA
// (gravadas por scripts/ligar-drive.mjs).
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { chaveSemAcentos, criarGuarda, FORMATOS, juntar, opcoesDrive } from '../server/arquivos.js';

const PROJETO = 'puziargokgigjfphxgrl';
const URL_SUPABASE = `https://${PROJETO}.supabase.co`;
const simular = process.argv.includes('--simular');
const comExemplos = process.argv.includes('--exemplos');

const opcoes = opcoesDrive((n) => process.env[n]);
if (!opcoes) {
  console.log('\nFaltam GOOGLE_DRIVE_SCRIPT_URL e GOOGLE_DRIVE_SENHA no .env (scripts/ligar-drive.mjs).\n');
  process.exit(1);
}

// A chave de serviço vem da CLI (já logada) e fica só na memória deste script.
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const saida = execFileSync(npx, ['--yes', 'supabase@2.122.0', 'projects', 'api-keys', '--project-ref', PROJETO, '-o', 'json'], {
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'ignore'],
  shell: process.platform === 'win32',
});
const servico = JSON.parse(saida.slice(saida.indexOf('['))).find((k) => k.name === 'service_role' || k.id === 'service_role')?.api_key;
if (!servico) {
  console.log('\nNão consegui a chave do Supabase. Rode "npx supabase login" e tente de novo.\n');
  process.exit(1);
}

async function ler(consulta) {
  const r = await fetch(`${URL_SUPABASE}/rest/v1/${consulta}`, { headers: { apikey: servico, Authorization: `Bearer ${servico}` } });
  if (!r.ok) throw new Error(`${consulta}: ${r.status} ${await r.text()}`);
  return r.json();
}

const origem = criarGuarda({ tipo: 'supabase', url: URL_SUPABASE, chaveServico: servico });
const drive = criarGuarda(opcoes);

console.log(`\nPasta do Drive: "${await drive.nomeDaRaiz()}"${simular ? ' (simulação: nada é gravado)' : ''}\n`);

// 1. Uma pasta por cliente e, dentro, uma por operação. Sem os clientes de exemplo, salvo com --exemplos.
const clientes = (await ler('clientes?select=id,pasta,exemplo&order=pasta')).filter((c) => comExemplos || !c.exemplo);
const porId = new Map(clientes.map((c) => [c.id, c]));
const operacoes = (await ler('operacoes?select=id,cliente_id,pasta&order=pasta')).filter((o) => porId.has(o.cliente_id));
const opsValidas = new Set(operacoes.map((o) => o.id));
let pastas = 0;
for (const c of clientes) {
  if (!simular) await drive.criarPasta(juntar(c.pasta));
  pastas += 1;
}
for (const o of operacoes) {
  if (!simular) await drive.criarPasta(juntar(porId.get(o.cliente_id).pasta, o.pasta));
  pastas += 1;
}
console.log(`Clientes: ${clientes.length} · operações: ${operacoes.length} · pastas ${simular ? 'a criar' : 'criadas ou já existentes'}: ${pastas}`);

// 2. Os arquivos que o banco conhece (inclusive os que foram para "_Excluídos").
const docs = (await ler('documentos?select=caminho,operacao_id&order=caminho')).filter((d) => d.caminho && opsValidas.has(d.operacao_id));
const caminhos = [...new Set(docs.map((d) => d.caminho))];
let copiados = 0;
let jaEstavam = 0;
const faltam = [];
for (const caminho of caminhos) {
  const destino = juntar(caminho);
  if (await drive.existe(destino)) {
    jaEstavam += 1;
    continue;
  }
  const k = chaveSemAcentos(caminho);
  if (!(await origem.existe(k))) {
    faltam.push(caminho);
    continue;
  }
  if (!simular) await drive.salvar(destino, await origem.ler(k), FORMATOS[path.extname(caminho).toLowerCase()]);
  copiados += 1;
  console.log(`  ${simular ? 'copiaria' : 'copiado'}: ${destino}`);
}

console.log(`\nArquivos ${simular ? 'a copiar' : 'copiados'}: ${copiados}`);
console.log(`Já estavam no Drive: ${jaEstavam}`);
if (faltam.length) {
  console.log(`Não achados no Supabase (ficaram de fora): ${faltam.length}`);
  for (const f of faltam.slice(0, 20)) console.log(`  - ${f}`);
}
console.log(simular ? '\nSimulação pronta. Rode sem --simular para copiar.\n' : '\nPronto. O Supabase continua com os arquivos, como cópia.\n');
