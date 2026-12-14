// O Hub rodando no computador (teste e desenvolvimento). Online ele roda como função do Supabase
// (supabase/functions/hub), com o mesmo app.js.
//
// Banco: DATABASE_URL (ex.: o Postgres do Supabase); sem ela, um Postgres local de teste (PGlite)
// gravado em dados/pg. Arquivos: pasta dados/Clientes, ou o Storage do Supabase se SUPABASE_URL e
// SUPABASE_SERVICE_ROLE_KEY estiverem definidas.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { criarApp } from './app.js';
import { configurarEmail } from './email.js';
import { configurarArmazenamento, opcoesDrive } from './arquivos.js';
import { conectarBanco } from './banco.js';
import { definirSegredo } from './seguranca.js';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pastaDados = process.env.HUB_DADOS || path.join(raiz, 'dados');
const pastaWeb = path.join(raiz, 'web', 'dist');
const porta = Number(process.env.PORT) || 3180;
fs.mkdirSync(pastaDados, { recursive: true });

async function bancoLocal() {
  const { PGlite } = await import('@electric-sql/pglite');
  const { PGLiteSocketServer } = await import('@electric-sql/pglite-socket');
  const pasta = path.join(pastaDados, 'pg');
  const novo = !fs.existsSync(pasta);
  const db = await PGlite.create(pasta);
  // O que o Supabase já tem: o esquema "storage" com a tabela de buckets. As tabelas o app cria (garantirEsquema).
  if (novo) await db.exec('create schema if not exists storage; create table if not exists storage.buckets (id text primary key, name text, public boolean);');
  const portaBanco = Number(process.env.HUB_PORTA_BANCO) || porta + 1000;
  const servidor = new PGLiteSocketServer({ db, port: portaBanco, host: '127.0.0.1' });
  await servidor.start();
  return `postgres://postgres:postgres@127.0.0.1:${portaBanco}/postgres`;
}

const url = process.env.DATABASE_URL || (await bancoLocal());
// O PGlite atende uma conexão por vez.
conectarBanco(url, process.env.DATABASE_URL ? {} : { max: 1, ssl: false });

// O Drive de verdade só no computador se pedir (HUB_ARQUIVOS=drive): o teste local não enche a pasta dos clientes.
const drive = process.env.HUB_ARQUIVOS === 'drive' ? opcoesDrive((n) => process.env[n], '/api') : null;
if (process.env.HUB_ARQUIVOS === 'drive' && !drive) throw new Error('HUB_ARQUIVOS=drive, mas faltam as variáveis GOOGLE_DRIVE_* no .env.');
// E-mail do pedido de documentos: pela mesma ponte do Google, também no computador.
configurarEmail((n) => process.env[n]);

if (drive) {
  configurarArmazenamento(drive);
} else if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
  configurarArmazenamento({ tipo: 'supabase', url: process.env.SUPABASE_URL, chaveServico: process.env.SUPABASE_SERVICE_ROLE_KEY });
} else {
  configurarArmazenamento({ tipo: 'local', pasta: path.join(pastaDados, 'Clientes') });
}

// Sem HUB_SEGREDO: um segredo guardado na pasta de dados (dados/ fica fora do git), para o login não cair a cada
// reinício do servidor local.
if (!process.env.HUB_SEGREDO) {
  const arquivo = path.join(pastaDados, 'segredo-sessao.txt');
  try {
    if (!fs.existsSync(arquivo)) fs.writeFileSync(arquivo, crypto.randomBytes(48).toString('hex'), { mode: 0o600 });
    definirSegredo(fs.readFileSync(arquivo, 'utf8').trim());
  } catch {
    // Sem como gravar: fica o segredo sorteado (o login cai a cada reinício, como antes).
  }
}

const app = express();
const pastaMigracoes = path.join(raiz, 'supabase', 'migrations');
const migracoes = fs.readdirSync(pastaMigracoes).filter((f) => f.endsWith('.sql')).sort().map((f) => ({ nome: f.replace(/\.sql$/, ''), sql: fs.readFileSync(path.join(pastaMigracoes, f), 'utf8') }));
app.use(criarApp({ origens: [`http://localhost:${porta}`, 'http://localhost:5180'], esquema: migracoes }));

// A tela (depois do "npm run build").
if (fs.existsSync(pastaWeb)) {
  app.use(express.static(pastaWeb, { index: false, maxAge: '1h' }));
  app.get('/{*resto}', (_req, res) => res.sendFile(path.join(pastaWeb, 'index.html')));
}

const host = process.env.HUB_HOST || '127.0.0.1';
app.listen(porta, host, () => {
  console.log(`\nHub Elev Muniz rodando em http://localhost:${porta}`);
  console.log(`  Banco:    ${process.env.DATABASE_URL ? 'Postgres (DATABASE_URL)' : `Postgres local de teste em ${path.join(pastaDados, 'pg')}`}`);
  console.log(`  Arquivos: ${process.env.SUPABASE_URL ? 'Supabase Storage' : path.join(pastaDados, 'Clientes')}\n`);
});
